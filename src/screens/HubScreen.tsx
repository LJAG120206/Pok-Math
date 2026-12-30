import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Flame,
  Sparkles,
  Volume2,
  VolumeX,
  UserRoundCog,
  Swords,
  Crown,
  CheckCircle2,
  Star,
} from 'lucide-react';
import type {
  BattleConfig,
  PokemonCacheEntry,
  TrainerProfile,
  TrainingPreset,
} from '../types/game';
import {
  getActivePokemon,
  getPresetTables,
  xpForNextLevel,
} from '../services/storage';
import { buildFallbackPokemon, getPokemonData } from '../services/pokeapi';
import { getEquippedTitleLabel } from '../data/titles';
import { TYPE_FR } from '../data/generations';
import { TrainerAvatar } from '../components/TrainerAvatar';
import { PokeballIcon } from '../components/PokeballIcon';
import { sound } from '../services/sound';

interface HubScreenProps {
  profile: TrainerProfile;
  onUpdateProfile: (updater: (p: TrainerProfile) => TrainerProfile) => void;
  onSwitchProfile: () => void;
  onStartBattle: (config: BattleConfig) => void;
}

const PRESETS: {
  id: Exclude<TrainingPreset, 'custom'>;
  label: string;
  sub: string;
  color: string;
}[] = [
  { id: 'easy', label: 'Facile', sub: '×2, ×5, ×10', color: 'bg-emerald-400 text-slate-900' },
  { id: 'medium', label: 'Moyen', sub: '×3, ×4, ×6', color: 'bg-sky-400 text-slate-900' },
  { id: 'hard', label: 'Difficile', sub: '×7, ×8, ×9', color: 'bg-orange-400 text-slate-900' },
  { id: 'master', label: 'Maître', sub: 'Toutes', color: 'bg-purple-500 text-white' },
];

const ALL_TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10];

export const HubScreen: React.FC<HubScreenProps> = ({
  profile,
  onUpdateProfile,
  onSwitchProfile,
  onStartBattle,
}) => {
  const companion = getActivePokemon(profile);
  const [companionData, setCompanionData] = useState<PokemonCacheEntry>(() =>
    buildFallbackPokemon(companion.pokemonId)
  );

  useEffect(() => {
    let active = true;
    getPokemonData(companion.pokemonId, { includeEvolution: true }).then((d) => {
      if (active) setCompanionData(d);
    });
    return () => {
      active = false;
    };
  }, [companion.pokemonId]);

  const nextLevelXp = xpForNextLevel(companion.level);
  const xpPercent = Math.min(100, Math.round((companion.xp / nextLevelXp) * 100));
  const nextEvo = companionData.evolutions[0];
  const daily = profile.dailyChallenge;
  const dailyPercent = Math.min(
    100,
    Math.round((daily.progress / daily.targetCount) * 100)
  );

  const handleSelectPreset = (preset: Exclude<TrainingPreset, 'custom'>) => {
    sound.playClick();
    const tables = getPresetTables(preset);
    onUpdateProfile((p) => ({
      ...p,
      selectedPreset: preset,
      selectedTables: tables,
    }));
  };

  const handleToggleTable = (table: number) => {
    sound.playClick();
    onUpdateProfile((p) => {
      const has = p.selectedTables.includes(table);
      let next: number[];
      if (has) {
        if (p.selectedTables.length <= 1) return p; // Keep at least 1 table
        next = p.selectedTables.filter((t) => t !== table);
      } else {
        next = [...p.selectedTables, table].sort((a, b) => a - b);
      }
      return {
        ...p,
        selectedPreset: next.length === 9 ? 'master' : 'custom',
        selectedTables: next,
      };
    });
  };

  const handleToggleSound = () => {
    const next = !profile.soundEnabled;
    sound.setEnabled(next);
    if (next) sound.playClick();
    onUpdateProfile((p) => ({ ...p, soundEnabled: next }));
  };

  const handleStartNormalBattle = () => {
    sound.playClick();
    onStartBattle({
      tables: profile.selectedTables.length > 0 ? profile.selectedTables : [2, 5, 10],
      preset: profile.selectedPreset,
      specialReward: null,
    });
  };

  const handleStartSpecialBattle = () => {
    sound.playShinySparkle();
    onStartBattle({
      tables: profile.selectedTables.length > 0 ? profile.selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10],
      preset: profile.selectedPreset,
      specialReward: daily.rewardType,
    });
  };

  return (
    <div className="flex flex-col gap-2.5 px-3.5 pb-4 pt-2.5">
      {/* Top Profile Header */}
      <header className="flex items-center justify-between gap-2 rounded-3xl border-[3px] border-slate-800 bg-white px-3 py-2 shadow-[0_4px_0_#1e293b]">
        <div className="flex min-w-0 items-center gap-2.5">
          <TrainerAvatar gender={profile.gender} size={44} />
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold leading-tight text-slate-900">
              {profile.name}
            </h1>
            <p className="truncate text-xs font-extrabold text-amber-600">
              {getEquippedTitleLabel(profile)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleSound}
            className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            aria-label={profile.soundEnabled ? 'Couper le son' : 'Activer le son'}
          >
            {profile.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-sky-600" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onSwitchProfile();
            }}
            className="flex h-9 items-center gap-1 rounded-xl border-2 border-slate-200 bg-slate-50 px-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
          >
            <UserRoundCog className="h-4 w-4 text-red-500" />
            <span>Profils</span>
          </button>
        </div>
      </header>

      {/* Companion Showcase Card */}
      <section className="relative overflow-hidden rounded-3xl border-[3px] border-slate-800 bg-gradient-to-br from-sky-400 via-sky-300 to-emerald-200 p-3.5 shadow-[0_4px_0_#1e293b]">
        {/* Decorative pokeball watermark */}
        <div className="pointer-events-none absolute -right-8 -top-8 opacity-15">
          <PokeballIcon size={140} />
        </div>

        <div className="relative flex items-center gap-3">
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut' }}
            className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-white/70 bg-white/50 shadow-inner backdrop-blur-xs"
          >
            {companion.isShiny && (
              <span className="absolute -right-1.5 -top-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-900 shadow-xs">
                ✨
              </span>
            )}
            <img
              src={
                companion.isShiny
                  ? companionData.spriteShiny
                  : companionData.spriteDefault
              }
              alt={companionData.nameFr}
              className="h-18 w-18 object-contain drop-shadow-md"
            />
          </motion.div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="truncate font-display text-xl font-bold text-slate-900">
                {companionData.nameFr}
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-xl border-2 border-slate-800 bg-yellow-300 px-2 py-0.5 font-display text-xs font-bold text-slate-900">
                Niv. {companion.level}
              </span>
            </div>

            <div className="mt-1 flex flex-wrap gap-1">
              {companionData.types.map((t) => {
                const info = TYPE_FR[t] || { label: t, bg: '#64748b', text: '#fff' };
                return (
                  <span
                    key={t}
                    style={{ backgroundColor: info.bg, color: info.text }}
                    className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide shadow-2xs"
                  >
                    {info.label}
                  </span>
                );
              })}
            </div>

            {/* XP Bar */}
            <div className="mt-2">
              <div className="mb-0.5 flex items-center justify-between text-[11px] font-black text-slate-800">
                <span>XP</span>
                <span>
                  {companion.xp} / {nextLevelXp}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full border-2 border-slate-800 bg-white/80">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${xpPercent}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300"
                />
              </div>
              {nextEvo && (
                <p className="mt-1 whitespace-nowrap text-[11px] font-extrabold text-sky-950/85">
                  ✨ Évolution au Niv. {nextEvo.minLevel}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Daily Challenge Banner */}
      <section
        className={`relative overflow-hidden rounded-3xl border-[3px] border-slate-800 p-3.5 shadow-[0_4px_0_#1e293b] ${
          daily.completed && !daily.rewardClaimed
            ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300'
            : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                daily.completed && !daily.rewardClaimed
                  ? 'bg-slate-900 text-yellow-300'
                  : 'bg-white/20 text-yellow-200'
              }`}
            >
              Défi Quotidien
            </span>
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-black ${
                daily.completed && !daily.rewardClaimed
                  ? 'bg-orange-500 text-white'
                  : 'bg-orange-400/90 text-slate-900'
              }`}
            >
              <Flame className="h-3 w-3 fill-current" />
              Série : {profile.stats.dailyStreak}j
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black ${
              daily.completed && !daily.rewardClaimed
                ? 'bg-white text-amber-700'
                : 'bg-yellow-300 text-slate-900'
            }`}
          >
            {daily.rewardType === 'legendary' ? (
              <>
                <Crown className="h-3 w-3" /> Légendaire !
              </>
            ) : (
              <>
                <Sparkles className="h-3 w-3" /> Shiny !
              </>
            )}
          </span>
        </div>

        <p
          className={`mt-2 font-display text-base font-bold leading-snug ${
            daily.completed && !daily.rewardClaimed
              ? 'text-slate-900'
              : 'text-white'
          }`}
        >
          {daily.description}
        </p>

        {daily.completed && !daily.rewardClaimed ? (
          <motion.button
            type="button"
            animate={{ scale: [1, 1.03, 1] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            onClick={handleStartSpecialBattle}
            className="btn-tactile mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-900 border-b-4 bg-red-500 py-2.5 font-display text-base font-bold text-white shadow-md"
          >
            <Star className="h-5 w-5 fill-yellow-300 text-yellow-300" />
            Réclamer le Combat {daily.rewardType === 'legendary' ? 'Légendaire' : 'Shiny'} !
          </motion.button>
        ) : daily.rewardClaimed ? (
          <div className="mt-2 flex items-center gap-1.5 text-xs font-extrabold text-emerald-200">
            <CheckCircle2 className="h-4 w-4" />
            Défi du jour accompli ! Reviens demain pour continuer ta série !
          </div>
        ) : (
          <div className="mt-2.5">
            <div className="mb-1 flex justify-between text-[11px] font-extrabold text-white/90">
              <span>Progression</span>
              <span>
                {daily.progress} / {daily.targetCount}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-black/25">
              <div
                style={{ width: `${dailyPercent}%` }}
                className="h-full rounded-full bg-yellow-300 transition-all duration-300"
              />
            </div>
          </div>
        )}
      </section>

      {/* Training Mode Selector */}
      <section className="rounded-3xl border-[3px] border-slate-800 bg-white p-3.5 shadow-[0_4px_0_#1e293b]">
        <h2 className="font-display text-base font-bold text-slate-900">
          Parcours rapide
        </h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PRESETS.map((preset) => {
            const active = profile.selectedPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`btn-tactile flex flex-col items-start rounded-2xl border-2 px-3 py-2 text-left transition-all ${
                  active
                    ? `${preset.color} border-slate-900 border-b-4 shadow-xs`
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="font-display text-sm font-bold leading-tight">
                  {preset.label}
                </span>
                <span
                  className={`text-[11px] font-bold ${
                    active ? 'opacity-90' : 'text-slate-500'
                  }`}
                >
                  {preset.sub}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-800">
              Entraînement ciblé
            </h3>
            <span className="text-[11px] font-bold text-slate-500">
              {profile.selectedTables.length} table
              {profile.selectedTables.length > 1 ? 's' : ''}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {ALL_TABLES.map((t) => {
              const selected = profile.selectedTables.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleToggleTable(t)}
                  className={`btn-tactile rounded-xl border-2 py-2 font-display text-sm font-bold transition-all ${
                    selected
                      ? 'border-slate-800 border-b-[3px] bg-yellow-300 text-slate-900'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  ×{t}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Big Primary Fight Button */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={handleStartNormalBattle}
        className="btn-tactile flex w-full items-center justify-center gap-3 rounded-3xl border-[3px] border-slate-900 border-b-[6px] bg-gradient-to-r from-red-500 via-rose-500 to-red-500 py-4 font-display text-2xl font-bold tracking-wide text-white shadow-lg hover:brightness-105"
      >
        <Swords className="h-7 w-7 stroke-[2.5]" />
        COMBATTRE !
      </motion.button>
    </div>
  );
};
