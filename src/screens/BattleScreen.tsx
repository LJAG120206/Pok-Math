import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Delete,
  Swords,
  Zap,
  Sparkles,
  Crown,
  Heart,
  RotateCcw,
  Home,
} from 'lucide-react';
import type {
  BattleConfig,
  EvolutionEvent,
  OwnedPokemon,
  PokemonCacheEntry,
  TrainerProfile,
} from '../types/game';
import {
  addXpToPokemon,
  getActivePokemon,
  getTodayString,
  pickWildEncounter,
  xpForNextLevel,
} from '../services/storage';
import { buildFallbackPokemon, getPokemonData } from '../services/pokeapi';
import { sound } from '../services/sound';
import { PokeballIcon } from '../components/PokeballIcon';

interface BattleScreenProps {
  profile: TrainerProfile;
  config: BattleConfig;
  onFinishBattle: (
    updater: (p: TrainerProfile) => TrainerProfile,
    evolutionEvent?: EvolutionEvent | null
  ) => void;
  onExit: () => void;
  onPlayAgain: (config: BattleConfig) => void;
}

interface MathQuestion {
  a: number;
  b: number;
  answer: number;
}

type BattlePhase =
  | 'fighting'
  | 'player-attack'
  | 'wrong-feedback'
  | 'ko'
  | 'catching'
  | 'caught'
  | 'victory-summary'
  | 'defeat-center';

const CRIT_WINDOW_MS = 5000;
const ENEMY_MAX_HP = 100;
const PLAYER_MAX_HP = 100;

const CONFETTI_PIECES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 70 + (i % 3) * 38;
  const colors = ['#facc15', '#ef4444', '#38bdf8', '#22c55e', '#f472b6', '#a855f7'];
  return {
    id: i,
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - 15,
    color: colors[i % colors.length],
    rotate: (i * 47) % 360,
  };
});

function generateQuestion(tables: number[], prev?: MathQuestion): MathQuestion {
  const safeTables = tables.length > 0 ? tables : [2, 3, 4, 5];
  for (let tries = 0; tries < 6; tries++) {
    const a = safeTables[Math.floor(Math.random() * safeTables.length)];
    const b = Math.floor(Math.random() * 9) + 2; // 2..10
    const swap = Math.random() < 0.35;
    const left = swap ? b : a;
    const right = swap ? a : b;
    if (!prev || prev.a !== left || prev.b !== right) {
      return { a: left, b: right, answer: left * right };
    }
  }
  const a = safeTables[0];
  const b = 5;
  return { a, b, answer: a * b };
}

export const BattleScreen: React.FC<BattleScreenProps> = ({
  profile,
  config,
  onFinishBattle,
  onExit,
  onPlayAgain,
}) => {
  const activeCompanion = getActivePokemon(profile);
  const [encounter] = useState(() =>
    pickWildEncounter(profile, config.specialReward)
  );

  const [playerData, setPlayerData] = useState<PokemonCacheEntry>(() =>
    buildFallbackPokemon(activeCompanion.pokemonId)
  );
  const [enemyData, setEnemyData] = useState<PokemonCacheEntry>(() =>
    buildFallbackPokemon(encounter.pokemonId)
  );

  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [enemyHp, setEnemyHp] = useState(ENEMY_MAX_HP);
  const [question, setQuestion] = useState<MathQuestion>(() =>
    generateQuestion(config.tables)
  );
  const [inputValue, setInputValue] = useState('');
  const [phase, setPhase] = useState<BattlePhase>('fighting');

  // Combat feedback states
  const [attackBanner, setAttackBanner] = useState<{
    text: string;
    isCrit: boolean;
  } | null>(null);
  const [wrongText, setWrongText] = useState<string | null>(null);
  const [screenShake, setScreenShake] = useState(false);
  const [catchWiggleCount, setCatchWiggleCount] = useState(0);

  // Speed timer (5s bonus window)
  const questionStartRef = useRef<number>(Date.now());
  const [speedPercent, setSpeedPercent] = useState(100);

  // Battle session accumulators (committed cleanly to profile at victory/defeat)
  const battleStatsRef = useRef({
    correct: 0,
    wrong: 0,
    crits: 0,
    xpEarned: 0,
    tableCorrect: {} as Record<number, number>,
    hadWrong: false,
    maxCritStreakAdded: 0,
    runningCritStreak: profile.stats.currentCritStreak,
    runningCorrectStreak: profile.stats.currentCorrectStreak,
    bestCorrectStreakReached: profile.stats.bestCorrectStreak,
    bestCritStreakReached: profile.stats.bestCritStreak,
    fastCritsThisBattle: 0,
  });

  const [victoryInfo, setVictoryInfo] = useState<{
    xpEarned: number;
    leveledUp: boolean;
    newLevel: number;
    isNewPokedex: boolean;
    pendingEvolution: EvolutionEvent | null;
  } | null>(null);

  const [enemyLevel] = useState(() =>
    Math.max(
      3,
      Math.min(
        99,
        activeCompanion.level +
          (encounter.isRareSpecial ? 3 : Math.floor(Math.random() * 4) - 1)
      )
    )
  );

  // Load French names, official artwork, and evolution chains
  useEffect(() => {
    let mounted = true;
    Promise.all([
      getPokemonData(activeCompanion.pokemonId, { includeEvolution: true }),
      getPokemonData(encounter.pokemonId, { includeEvolution: false }),
    ]).then(([pData, eData]) => {
      if (!mounted) return;
      setPlayerData(pData);
      setEnemyData(eData);
    });

    if (encounter.isShiny) {
      const t = window.setTimeout(() => sound.playShinySparkle(), 350);
      return () => {
        mounted = false;
        clearTimeout(t);
      };
    }

    return () => {
      mounted = false;
    };
  }, [activeCompanion.pokemonId, encounter.pokemonId, encounter.isShiny]);

  // Smooth speed bonus timer bar
  useEffect(() => {
    if (phase !== 'fighting') return;
    questionStartRef.current = Date.now();
    setSpeedPercent(100);

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - questionStartRef.current;
      const pct = Math.max(0, 100 - (elapsed / CRIT_WINDOW_MS) * 100);
      setSpeedPercent(pct);
    }, 60);

    return () => clearInterval(interval);
  }, [question, phase]);

  const triggerShake = () => {
    setScreenShake(true);
    window.setTimeout(() => setScreenShake(false), 380);
  };

  const commitVictoryToProfile = useCallback(
    (pData: PokemonCacheEntry) => {
      const s = battleStatsRef.current;
      const victoryBonusXp =
        config.preset === 'master' || encounter.isRareSpecial ? 110 : 65;
      const totalXp = s.xpEarned + victoryBonusXp;

      const xpRes = addXpToPokemon(activeCompanion, totalXp);
      const isNewPokedex = !profile.pokedex[encounter.pokemonId]?.caught;

      // Check real PokéAPI evolution level!
      let evoEvent: EvolutionEvent | null = null;
      if (pData.evolutions && pData.evolutions.length > 0) {
        const eligible = pData.evolutions.filter(
          (ev) => xpRes.updated.level >= ev.minLevel
        );
        if (eligible.length > 0) {
          // Pick deterministic or random branching evolution (e.g. Eevee!)
          const chosen = eligible[Math.floor(Math.random() * eligible.length)];
          evoEvent = {
            pokemonUid: activeCompanion.uid,
            fromId: activeCompanion.pokemonId,
            toId: chosen.toId,
            isShiny: activeCompanion.isShiny,
          };
        }
      }

      setVictoryInfo({
        xpEarned: totalXp,
        leveledUp: xpRes.leveledUp,
        newLevel: xpRes.updated.level,
        isNewPokedex,
        pendingEvolution: evoEvent,
      });

      const caughtMon: OwnedPokemon = {
        uid: `pk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        pokemonId: encounter.pokemonId,
        level: enemyLevel,
        xp: 0,
        isShiny: encounter.isShiny,
        caughtAt: new Date().toISOString(),
      };

      onFinishBattle(
        (prev) => {
          // Update active companion XP & level
          const nextTeam = prev.team.map((m, idx) =>
            idx === prev.activeTeamIndex ? xpRes.updated : m
          );
          const nextBox = [...prev.box];

          // Add caught Pokémon to team if < 6, else into PC Box
          if (nextTeam.length < 6) {
            nextTeam.push(caughtMon);
          } else {
            nextBox.unshift(caughtMon);
          }

          // Register in Pokédex (preserving shiny flag)
          const prevDex = prev.pokedex[encounter.pokemonId];
          const nextPokedex = {
            ...prev.pokedex,
            [encounter.pokemonId]: {
              caught: true,
              caughtShiny: Boolean(prevDex?.caughtShiny || encounter.isShiny),
              preferShiny: encounter.isShiny
                ? true
                : prevDex?.preferShiny || false,
              seenCount: (prevDex?.seenCount || 0) + 1,
            },
          };

          // Merge table stats
          const nextTableCorrect = { ...prev.stats.tableCorrect };
          for (const [tblStr, count] of Object.entries(s.tableCorrect)) {
            const tbl = Number(tblStr);
            nextTableCorrect[tbl] = (nextTableCorrect[tbl] || 0) + count;
          }

          // Update Daily Challenge progress!
          let daily = { ...prev.dailyChallenge };
          let dailyStreak = prev.stats.dailyStreak;
          let lastDailyCompletedDate = prev.stats.lastDailyCompletedDate;
          let dailyChallengesCompleted = prev.stats.dailyChallengesCompleted;

          if (config.specialReward) {
            daily.rewardClaimed = true;
          } else if (!daily.completed) {
            if (daily.type === 'streak_correct') {
              daily.progress = Math.min(
                daily.targetCount,
                Math.max(daily.progress, s.runningCorrectStreak)
              );
            } else if (
              daily.type === 'defeat_table' &&
              daily.targetTable &&
              config.tables.includes(daily.targetTable)
            ) {
              daily.progress = Math.min(daily.targetCount, daily.progress + 1);
            } else if (
              daily.type === 'win_master' &&
              config.preset === 'master'
            ) {
              daily.progress = Math.min(daily.targetCount, daily.progress + 1);
            } else if (daily.type === 'fast_crits') {
              daily.progress = Math.min(
                daily.targetCount,
                daily.progress + s.fastCritsThisBattle
              );
            }

            if (daily.progress >= daily.targetCount) {
              daily.completed = true;
              const today = getTodayString();
              if (lastDailyCompletedDate !== today) {
                dailyStreak += 1;
                lastDailyCompletedDate = today;
                dailyChallengesCompleted += 1;
              }
            }
          }

          return {
            ...prev,
            team: nextTeam,
            box: nextBox,
            pokedex: nextPokedex,
            dailyChallenge: daily,
            stats: {
              ...prev.stats,
              totalCorrect: prev.stats.totalCorrect + s.correct,
              totalWrong: prev.stats.totalWrong + s.wrong,
              currentCorrectStreak: s.runningCorrectStreak,
              bestCorrectStreak: s.bestCorrectStreakReached,
              currentCritStreak: s.runningCritStreak,
              bestCritStreak: s.bestCritStreakReached,
              battlesWon: prev.stats.battlesWon + 1,
              masterBattlesWon:
                prev.stats.masterBattlesWon +
                (config.preset === 'master' ? 1 : 0),
              tableCorrect: nextTableCorrect,
              dailyStreak,
              lastDailyCompletedDate,
              dailyChallengesCompleted,
            },
          };
        },
        null // We trigger the evolution modal cleanly when user clicks "Continuer" or after short celebration
      );
    },
    [
      activeCompanion,
      config.preset,
      config.specialReward,
      config.tables,
      encounter.isRareSpecial,
      encounter.isShiny,
      encounter.pokemonId,
      enemyLevel,
      onFinishBattle,
      profile.pokedex,
    ]
  );

  const runKoAndCaptureSequence = useCallback(
    (pData: PokemonCacheEntry) => {
      setPhase('ko');
      sound.playKO();
      triggerShake();

      // After KO manga burst (1.25s) -> launch Pokéball!
      window.setTimeout(() => {
        setPhase('catching');
        setCatchWiggleCount(0);
        sound.playPokeballThrow();

        // 3 rhythmic wiggles
        window.setTimeout(() => {
          setCatchWiggleCount(1);
          sound.playPokeballWiggle();
        }, 550);

        window.setTimeout(() => {
          setCatchWiggleCount(2);
          sound.playPokeballWiggle();
        }, 1050);

        window.setTimeout(() => {
          setCatchWiggleCount(3);
          sound.playPokeballWiggle();
        }, 1550);

        // ATTRAPÉ ! burst
        window.setTimeout(() => {
          setPhase('caught');
          sound.playCatchSuccess();
          if (encounter.isShiny) {
            window.setTimeout(() => sound.playShinySparkle(), 300);
          }
          commitVictoryToProfile(pData);

          window.setTimeout(() => {
            setPhase('victory-summary');
          }, 1550);
        }, 2150);
      }, 1250);
    },
    [commitVictoryToProfile, encounter.isShiny]
  );

  const handleSubmitAnswer = useCallback(() => {
    if (phase !== 'fighting' || inputValue.length === 0) return;

    const numericAnswer = Number(inputValue);
    const elapsedMs = Date.now() - questionStartRef.current;
    const isFastCrit = elapsedMs <= CRIT_WINDOW_MS;
    const s = battleStatsRef.current;

    if (numericAnswer === question.answer) {
      // RIGHT ANSWER!
      const damage = isFastCrit ? 38 : 26;
      const nextEnemyHp = Math.max(0, enemyHp - damage);

      s.correct += 1;
      s.xpEarned += isFastCrit ? 30 : 20;
      s.runningCorrectStreak += 1;
      s.bestCorrectStreakReached = Math.max(
        s.bestCorrectStreakReached,
        s.runningCorrectStreak
      );

      if (isFastCrit) {
        s.crits += 1;
        s.fastCritsThisBattle += 1;
        s.runningCritStreak += 1;
        s.bestCritStreakReached = Math.max(
          s.bestCritStreakReached,
          s.runningCritStreak
        );
      } else {
        s.runningCritStreak = 0;
      }

      // Attribute progress to both factor tables (if in 2..10)
      const matchedTables = new Set<number>();
      if (config.tables.includes(question.a)) matchedTables.add(question.a);
      if (config.tables.includes(question.b)) matchedTables.add(question.b);
      if (matchedTables.size === 0) matchedTables.add(question.a);
      matchedTables.forEach((t) => {
        s.tableCorrect[t] = (s.tableCorrect[t] || 0) + 1;
      });

      setPhase('player-attack');
      setAttackBanner({
        text: isFastCrit ? 'COUP CRITIQUE ! ⚡' : 'SUPER EFFICACE ! 💥',
        isCrit: isFastCrit,
      });

      if (isFastCrit) {
        sound.playCrit();
      } else {
        sound.playAttack();
      }

      triggerShake();
      setEnemyHp(nextEnemyHp);
      setInputValue('');

      window.setTimeout(() => {
        setAttackBanner(null);
        if (nextEnemyHp <= 0) {
          runKoAndCaptureSequence(playerData);
        } else {
          setQuestion((prev) => generateQuestion(config.tables, prev));
          setPhase('fighting');
        }
      }, 780);
    } else {
      // WRONG ANSWER — Gentle 2-second correction + enemy counter-attack
      s.wrong += 1;
      s.hadWrong = true;
      s.runningCorrectStreak = 0;
      s.runningCritStreak = 0;

      const damageToPlayer = 25;
      const nextPlayerHp = Math.max(0, playerHp - damageToPlayer);

      setPhase('wrong-feedback');
      setWrongText(`Oups ! ${question.a} × ${question.b} = ${question.answer}`);
      sound.playWrong();
      setInputValue('');

      window.setTimeout(() => {
        sound.playEnemyHit();
        triggerShake();
        setPlayerHp(nextPlayerHp);
      }, 420);

      window.setTimeout(() => {
        setWrongText(null);
        if (nextPlayerHp <= 0) {
          // Commit partial answer stats cleanly without punishing team
          onFinishBattle((prev) => ({
            ...prev,
            stats: {
              ...prev.stats,
              totalCorrect: prev.stats.totalCorrect + s.correct,
              totalWrong: prev.stats.totalWrong + s.wrong,
              currentCorrectStreak: 0,
              currentCritStreak: 0,
            },
          }));
          setPhase('defeat-center');
          sound.playHeal();
        } else {
          setQuestion((prev) => generateQuestion(config.tables, prev));
          setPhase('fighting');
        }
      }, 2000);
    }
  }, [
    config.tables,
    enemyHp,
    inputValue,
    onFinishBattle,
    phase,
    playerData,
    playerHp,
    question.a,
    question.answer,
    question.b,
    runKoAndCaptureSequence,
  ]);

  const handleDigit = useCallback(
    (digit: string) => {
      if (phase !== 'fighting') return;
      sound.playKeyPress();
      setInputValue((prev) => (prev.length >= 3 ? prev : prev + digit));
    },
    [phase]
  );

  const handleBackspace = useCallback(() => {
    if (phase !== 'fighting') return;
    sound.playDelete();
    setInputValue((prev) => prev.slice(0, -1));
  }, [phase]);

  // Allow desktop keyboard play too while NEVER opening mobile native keyboard
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'fighting') return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmitAnswer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleDigit, handleBackspace, handleSubmitAnswer]);

  const hpBarColor = (hp: number) => {
    if (hp > 50) return 'bg-emerald-400';
    if (hp > 25) return 'bg-amber-400';
    return 'bg-red-500';
  };

  const isSpecialArena = encounter.isRareSpecial || encounter.isShiny;
  const playerSprite = activeCompanion.isShiny
    ? playerData.spriteShiny
    : playerData.spriteDefault;
  const enemySprite = encounter.isShiny
    ? enemyData.spriteShiny
    : enemyData.spriteDefault;

  const handleContinueAfterVictory = (playAgain: boolean) => {
    sound.playClick();
    if (victoryInfo?.pendingEvolution) {
      // Trigger evolution sequence via App before returning
      onFinishBattle((p) => p, victoryInfo.pendingEvolution);
      return;
    }
    if (playAgain) {
      onPlayAgain({ ...config, specialReward: null });
    } else {
      onExit();
    }
  };

  return (
    <motion.div
      animate={screenShake ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
      transition={{ duration: 0.35 }}
      className="relative flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-slate-900 select-none"
    >
      {/* ==================== TOP: ARENA ZONE (~40% height) ==================== */}
      <div
        className={`relative flex-[4.1] overflow-hidden border-b-[3px] border-slate-800 px-3 pt-2.5 ${
          isSpecialArena
            ? 'bg-gradient-to-b from-indigo-900 via-purple-800 to-amber-500/40'
            : 'bg-gradient-to-b from-sky-400 via-sky-200 to-emerald-300'
        }`}
      >
        {/* Decorative meadow hills or cosmic stars */}
        {isSpecialArena ? (
          <div className="pointer-events-none absolute inset-0 opacity-50">
            <div className="absolute left-8 top-10 text-lg">✨</div>
            <div className="absolute right-12 top-6 text-xl">⭐</div>
            <div className="absolute left-1/2 top-16 text-sm">✨</div>
            <div className="absolute bottom-6 left-0 right-0 h-20 rounded-t-[100%] bg-indigo-950/60" />
          </div>
        ) : (
          <div className="pointer-events-none absolute inset-0">
            {/* Soft clouds */}
            <div className="absolute left-10 top-6 h-6 w-16 rounded-full bg-white/60 blur-[1px]" />
            <div className="absolute right-14 top-4 h-5 w-14 rounded-full bg-white/50 blur-[1px]" />
            {/* Grassy meadow hills */}
            <div className="absolute -bottom-6 -left-10 h-28 w-[65%] rounded-t-[100%] bg-emerald-400/90" />
            <div className="absolute -bottom-8 -right-10 h-32 w-[70%] rounded-t-[100%] bg-green-500/80" />
          </div>
        )}

        {/* Top Bar: Exit + Special Badge */}
        <div className="relative z-20 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onExit();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-slate-800 bg-white/90 text-slate-800 shadow-xs"
            aria-label="Quitter le combat"
          >
            <ArrowLeft className="h-4 w-4 stroke-[3]" />
          </button>

          <div className="flex items-center gap-1.5">
            {encounter.isShiny && (
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-slate-900 bg-amber-300 px-2.5 py-0.5 text-[11px] font-black text-slate-900 shadow-xs">
                <Sparkles className="h-3 w-3" /> SHINY !
              </span>
            )}
            {(enemyData.isLegendary || enemyData.isMythical || config.specialReward === 'legendary') && (
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-slate-900 bg-purple-400 px-2.5 py-0.5 text-[11px] font-black text-white shadow-xs">
                <Crown className="h-3 w-3" /> LÉGENDAIRE
              </span>
            )}
          </div>
        </div>

        {/* ENEMY HUD (Top-Left) & ENEMY SPRITE (Top-Right) */}
        <div className="relative z-10 mt-1 flex items-start justify-between">
          {/* Enemy Info Box */}
          <div className="w-[52%] rounded-2xl border-2 border-slate-800 bg-white/95 px-2.5 py-1.5 shadow-md">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate font-display text-sm font-bold text-slate-900">
                {encounter.isShiny ? '✨ ' : ''}
                {enemyData.nameFr}
              </span>
              <span className="shrink-0 text-[11px] font-black text-slate-600">
                Nv.{enemyLevel}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[10px] font-black text-red-500">PV</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-slate-800 bg-slate-200">
                <motion.div
                  animate={{ width: `${enemyHp}%` }}
                  transition={{ duration: 0.35 }}
                  className={`h-full rounded-full ${hpBarColor(enemyHp)}`}
                />
              </div>
            </div>
          </div>

          {/* Enemy Platform & Sprite */}
          <div className="relative mr-2 flex h-28 w-32 items-center justify-center">
            {/* Arena shadow ellipse */}
            <div className="absolute bottom-1 h-6 w-26 rounded-full bg-black/20 blur-[1px]" />

            {/* Enemy Sprite (hidden once inside Pokéball) */}
            {phase !== 'catching' && phase !== 'caught' && phase !== 'victory-summary' && (
              <motion.img
                src={enemySprite}
                alt={enemyData.nameFr}
                initial={{ x: 48, opacity: 0, scale: 0.85 }}
                animate={
                  phase === 'ko'
                    ? {
                        x: 0,
                        y: [0, -8, 110],
                        opacity: [1, 0.2, 1, 0.2, 0],
                        rotate: [0, -8, -18],
                        scale: [1, 0.9, 0.7],
                      }
                    : phase === 'player-attack'
                      ? {
                          x: [0, -10, 12, -8, 8, 0],
                          y: 0,
                          opacity: 1,
                          scale: 1,
                          filter: [
                            'brightness(1)',
                            'brightness(2.4)',
                            'brightness(1)',
                          ],
                        }
                      : phase === 'wrong-feedback'
                        ? { x: [0, -34, 0], y: [0, 12, 0], opacity: 1, scale: 1 }
                        : { x: 0, y: 0, opacity: 1, scale: 1 }
                }
                transition={
                  phase === 'ko' ? { duration: 0.9 } : { duration: 0.42 }
                }
                className={`relative z-10 h-26 w-26 object-contain drop-shadow-md ${
                  phase === 'fighting' ? 'animate-float' : ''
                }`}
              />
            )}

            {/* Impact Flash Starburst */}
            <AnimatePresence>
              {phase === 'player-attack' && (
                <motion.div
                  initial={{ scale: 0.2, opacity: 1, rotate: 0 }}
                  animate={{ scale: 1.5, opacity: 0, rotate: 45 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45 }}
                  className="pointer-events-none absolute z-20 flex h-20 w-20 items-center justify-center rounded-full bg-radial from-yellow-200 via-orange-400/70 to-transparent"
                >
                  <Zap className="h-10 w-10 fill-yellow-300 text-white" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Pokéball Capture Animation */}
            <AnimatePresence>
              {(phase === 'catching' || phase === 'caught') && (
                <motion.div
                  initial={{ x: -160, y: 95, scale: 0.5, rotate: -360 }}
                  animate={
                    phase === 'caught'
                      ? { x: 0, y: 6, scale: [1.15, 1], rotate: 0 }
                      : {
                          x: 0,
                          y: [6, -18, 6],
                          scale: 1,
                          rotate:
                            catchWiggleCount > 0
                              ? [0, -24, 24, -14, 0]
                              : 0,
                        }
                  }
                  transition={{ duration: 0.45 }}
                  className="relative z-20 flex items-center justify-center"
                >
                  <PokeballIcon size={54} golden={encounter.isShiny} />

                  {/* Sparks during wiggles */}
                  {phase === 'catching' && catchWiggleCount > 0 && (
                    <motion.span
                      key={catchWiggleCount}
                      initial={{ scale: 0, y: 0, opacity: 1 }}
                      animate={{ scale: 1.3, y: -24, opacity: 0 }}
                      className="pointer-events-none absolute -top-2 text-lg"
                    >
                      ✨
                    </motion.span>
                  )}

                  {/* Confetti Explosion on ATTRAPÉ ! */}
                  {phase === 'caught' &&
                    CONFETTI_PIECES.map((c) => (
                      <motion.div
                        key={c.id}
                        initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                        animate={{
                          x: c.x,
                          y: c.y,
                          scale: [0, 1.2, 0.8],
                          rotate: c.rotate,
                          opacity: [1, 1, 0],
                        }}
                        transition={{ duration: 1.1, ease: 'easeOut' }}
                        style={{
                          backgroundColor: encounter.isShiny ? '#facc15' : c.color,
                        }}
                        className="pointer-events-none absolute h-3 w-3 rounded-xs shadow-xs"
                      />
                    ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* PLAYER SPRITE (Bottom-Left) & PLAYER HUD (Bottom-Right) */}
        <div className="relative z-10 -mt-3 flex items-end justify-between pb-1">
          {/* Player Platform & Sprite */}
          <div className="relative ml-2 flex h-28 w-32 items-center justify-center">
            <div className="absolute bottom-1 h-6 w-28 rounded-full bg-black/20 blur-[1px]" />
            <motion.img
              src={playerSprite}
              alt={playerData.nameFr}
              animate={
                phase === 'player-attack'
                  ? { x: [0, 58, 0], y: [0, -24, 0], scale: [1, 1.12, 1] }
                  : phase === 'wrong-feedback'
                    ? { x: [0, -10, 10, -6, 6, 0], y: 0 }
                    : { x: 0, y: 0, scale: 1 }
              }
              transition={{ duration: 0.42 }}
              className={`relative z-10 h-26 w-26 object-contain drop-shadow-md ${
                phase === 'fighting' ? 'animate-float' : ''
              }`}
            />
          </div>

          {/* Player Info Box */}
          <div className="mb-1 w-[52%] rounded-2xl border-2 border-slate-800 bg-white/95 px-2.5 py-1.5 shadow-md">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate font-display text-sm font-bold text-slate-900">
                {activeCompanion.isShiny ? '✨ ' : ''}
                {playerData.nameFr}
              </span>
              <span className="shrink-0 text-[11px] font-black text-slate-600">
                Nv.{activeCompanion.level}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[10px] font-black text-emerald-600">PV</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-slate-800 bg-slate-200">
                <motion.div
                  animate={{ width: `${playerHp}%` }}
                  transition={{ duration: 0.35 }}
                  className={`h-full rounded-full ${hpBarColor(playerHp)}`}
                />
              </div>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      (activeCompanion.xp / xpForNextLevel(activeCompanion.level)) * 100
                    )
                  )}%`,
                }}
                className="h-full bg-sky-400"
              />
            </div>
          </div>
        </div>

        {/* COMIC / MANGA OVERLAYS: Attack message, KO !, ATTRAPÉ ! */}
        <AnimatePresence>
          {attackBanner && (
            <motion.div
              initial={{ scale: 0.4, opacity: 0, y: 12 }}
              animate={{ scale: 1.05, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: -16 }}
              className="pointer-events-none absolute inset-x-0 top-1/2 z-30 flex -translate-y-1/2 justify-center"
            >
              <span
                className={`comic-text-sm rounded-2xl px-4 py-1 text-2xl tracking-wide ${
                  attackBanner.isCrit ? 'text-yellow-300' : 'text-emerald-300'
                }`}
              >
                {attackBanner.text}
              </span>
            </motion.div>
          )}

          {phase === 'ko' && (
            <motion.div
              initial={{ scale: 0.2, rotate: -14, opacity: 0 }}
              animate={{ scale: [0.2, 1.35, 1.1], rotate: [-14, 6, -4], opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            >
              <div className="relative flex items-center justify-center">
                <div className="absolute h-36 w-56 rotate-6 rounded-full bg-red-500/85 blur-md" />
                <span className="comic-text relative text-7xl text-yellow-300">
                  KO !
                </span>
              </div>
            </motion.div>
          )}

          {phase === 'caught' && (
            <motion.div
              initial={{ scale: 0.3, y: 20, opacity: 0 }}
              animate={{ scale: [0.3, 1.25, 1.05], y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center"
            >
              <span className="comic-text text-5xl text-yellow-300">
                ATTRAPÉ !
              </span>
              {encounter.isShiny && (
                <span className="comic-text-sm mt-1 text-xl text-amber-200">
                  ✨ POKÉMON SHINY ! ✨
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ==================== MIDDLE: QUESTION ZONE (~20% height) ==================== */}
      <div className="relative flex flex-[1.9] flex-col justify-center bg-white px-4 py-2">
        {/* Discreet Speed Bonus Timer Bar (< 5s = Coup Critique) */}
        <div className="mb-1.5 flex items-center gap-2">
          <Zap
            className={`h-3.5 w-3.5 shrink-0 ${
              speedPercent > 0 ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
            }`}
          />
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div
              style={{ width: `${speedPercent}%` }}
              className={`h-full rounded-full transition-[width] duration-75 ${
                speedPercent > 40
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                  : 'bg-orange-400'
              }`}
            />
          </div>
          <span className="text-[10px] font-black uppercase text-slate-400">
            {speedPercent > 0 ? 'Critique !' : 'Normal'}
          </span>
        </div>

        {/* Question Display or Gentle Wrong Correction Banner */}
        <AnimatePresence mode="wait">
          {wrongText ? (
            <motion.div
              key="wrong"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="flex items-center justify-center rounded-2xl border-2 border-amber-400 bg-amber-50 px-3 py-2.5 text-center"
            >
              <span className="font-display text-2xl font-bold text-amber-900">
                {wrongText}
              </span>
            </motion.div>
          ) : (
            <motion.div
              key={`${question.a}x${question.b}`}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex items-center justify-center gap-3"
            >
              <span className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                {question.a} × {question.b} =
              </span>
              <div
                className={`flex h-14 min-w-[92px] items-center justify-center rounded-2xl border-[3px] px-3 font-display text-4xl font-bold transition-colors ${
                  inputValue.length > 0
                    ? 'border-sky-500 bg-sky-50 text-sky-900'
                    : 'border-slate-300 bg-slate-50 text-slate-400'
                }`}
              >
                {inputValue || '?'}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ==================== BOTTOM: CUSTOM TOUCH NUMPAD (~39% height) ==================== */}
      <div className="flex flex-[4] flex-col justify-center bg-slate-100 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2">
        <div className="grid h-full max-h-[270px] grid-cols-3 grid-rows-4 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={phase !== 'fighting'}
              onClick={() => handleDigit(digit)}
              className="btn-tactile flex items-center justify-center rounded-2xl border-2 border-slate-800 border-b-[4px] bg-white font-display text-2xl font-bold text-slate-900 shadow-xs active:bg-sky-100 disabled:opacity-50"
            >
              {digit}
            </button>
          ))}

          {/* Delete */}
          <button
            type="button"
            disabled={phase !== 'fighting' || inputValue.length === 0}
            onClick={handleBackspace}
            className="btn-tactile flex items-center justify-center gap-1 rounded-2xl border-2 border-slate-800 border-b-[4px] bg-amber-200 font-display text-base font-bold text-slate-900 shadow-xs active:bg-amber-300 disabled:opacity-45"
            aria-label="Effacer"
          >
            <Delete className="h-5 w-5 stroke-[2.5]" />
            <span className="text-sm">Effacer</span>
          </button>

          {/* 0 */}
          <button
            type="button"
            disabled={phase !== 'fighting'}
            onClick={() => handleDigit('0')}
            className="btn-tactile flex items-center justify-center rounded-2xl border-2 border-slate-800 border-b-[4px] bg-white font-display text-2xl font-bold text-slate-900 shadow-xs active:bg-sky-100 disabled:opacity-50"
          >
            0
          </button>

          {/* ATTAQUER */}
          <button
            type="button"
            disabled={phase !== 'fighting' || inputValue.length === 0}
            onClick={handleSubmitAnswer}
            className="btn-tactile flex items-center justify-center gap-1 rounded-2xl border-2 border-slate-900 border-b-[4px] bg-red-500 px-1.5 font-display text-sm font-bold text-white shadow-xs hover:bg-red-400 active:bg-red-600 disabled:opacity-45"
          >
            <Swords className="h-4 w-4 shrink-0 stroke-[2.5]" />
            <span>ATTAQUER</span>
          </button>
        </div>
      </div>

      {/* ==================== VICTORY SUMMARY MODAL ==================== */}
      <AnimatePresence>
        {phase === 'victory-summary' && victoryInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 px-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ scale: 0.85, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-[380px] rounded-3xl border-[3px] border-slate-900 bg-white p-5 text-center shadow-2xl"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full bg-yellow-300 px-3 py-1 text-xs font-black uppercase text-slate-900">
                <PokeballIcon size={16} golden={encounter.isShiny} />
                {victoryInfo.isNewPokedex ? 'Nouveau dans le Pokédex !' : 'Victoire !'}
              </div>

              <div className="my-3 flex flex-col items-center">
                <img
                  src={enemySprite}
                  alt={enemyData.nameFr}
                  className="h-28 w-28 object-contain drop-shadow-md"
                />
                <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  {encounter.isShiny ? '✨ ' : ''}
                  {enemyData.nameFr} attrapé !
                </h2>
              </div>

              <div className="rounded-2xl bg-sky-50 p-3 text-sm font-bold text-slate-700">
                <div className="flex items-center justify-between">
                  <span>{playerData.nameFr} gagne :</span>
                  <span className="font-display text-base font-bold text-sky-600">
                    +{victoryInfo.xpEarned} XP
                  </span>
                </div>
                {victoryInfo.leveledUp && (
                  <p className="mt-1 rounded-xl bg-amber-100 py-1 font-display text-sm font-bold text-amber-800">
                    🎉 Niveau supérieur ! Niv. {victoryInfo.newLevel} !
                  </p>
                )}
                {victoryInfo.pendingEvolution && (
                  <p className="mt-1.5 animate-pulse font-display text-sm font-bold text-purple-700">
                    ✨ Oh ! {playerData.nameFr} est prêt à évoluer !
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-col gap-2">
                {victoryInfo.pendingEvolution ? (
                  <button
                    type="button"
                    onClick={() => handleContinueAfterVictory(false)}
                    className="btn-tactile w-full rounded-2xl border-2 border-slate-900 border-b-[4px] bg-gradient-to-r from-yellow-400 to-amber-400 py-3.5 font-display text-lg font-bold text-slate-900"
                  >
                    ✨ Voir l’Évolution !
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleContinueAfterVictory(true)}
                      className="btn-tactile flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-900 border-b-[4px] bg-red-500 py-3 font-display text-lg font-bold text-white"
                    >
                      <Swords className="h-5 w-5" />
                      Nouveau Combat !
                    </button>
                    <button
                      type="button"
                      onClick={() => handleContinueAfterVictory(false)}
                      className="btn-tactile flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-300 bg-slate-100 py-2.5 font-display text-base font-bold text-slate-700"
                    >
                      <Home className="h-4 w-4" />
                      Retour à l’Arène
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== DEFEAT: POKÉMON CENTER MODAL ==================== */}
      <AnimatePresence>
        {phase === 'defeat-center' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 px-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ scale: 0.85, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-[370px] rounded-3xl border-[3px] border-slate-900 bg-white p-5 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-500">
                <Heart className="h-9 w-9 fill-rose-500" />
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-slate-900">
                Centre Pokémon
              </h2>
              <p className="mt-1.5 text-sm font-bold text-slate-600">
                Ton {playerData.nameFr} s’est bien battu ! Il vient d’être
                soigné et est déjà en pleine forme pour la revanche !
              </p>

              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onPlayAgain(config);
                  }}
                  className="btn-tactile flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-900 border-b-[4px] bg-emerald-400 py-3 font-display text-lg font-bold text-slate-900"
                >
                  <RotateCcw className="h-5 w-5 stroke-[2.5]" />
                  Prendre ma revanche !
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onExit();
                  }}
                  className="btn-tactile flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-300 bg-slate-100 py-2.5 font-display text-base font-bold text-slate-700"
                >
                  <Home className="h-4 w-4" />
                  Retour à l’Arène
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
