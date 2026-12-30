import type {
  DailyChallenge,
  Gender,
  OwnedPokemon,
  TrainerProfile,
  TrainingPreset,
} from '../types/game';
import { LEGENDARY_AND_MYTHICAL_IDS, TOTAL_POKEMON } from '../data/generations';
import { evaluateNewTitles, type TitleDefinition } from '../data/titles';

const PROFILES_KEY = 'pokemath_profiles_v1';
const ACTIVE_PROFILE_KEY = 'pokemath_active_profile_v1';

export function getTodayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayString(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function simpleHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function generateDailyChallenge(profileId: string, dateStr = getTodayString()): DailyChallenge {
  const seed = simpleHash(`${profileId}:${dateStr}`);
  const rewardType: 'legendary' | 'shiny' = seed % 2 === 0 ? 'shiny' : 'legendary';
  const variant = seed % 4;

  if (variant === 0) {
    return {
      date: dateStr,
      type: 'streak_correct',
      targetCount: 10,
      progress: 0,
      completed: false,
      rewardClaimed: false,
      description: 'Réussis 10 multiplications sans erreur',
      rewardType,
    };
  }

  if (variant === 1) {
    const hardTables = [6, 7, 8, 9];
    const targetTable = hardTables[seed % hardTables.length];
    return {
      date: dateStr,
      type: 'defeat_table',
      targetTable,
      targetCount: 3,
      progress: 0,
      completed: false,
      rewardClaimed: false,
      description: `Bats 3 Pokémon avec la table de ${targetTable}`,
      rewardType,
    };
  }

  if (variant === 2) {
    return {
      date: dateStr,
      type: 'win_master',
      targetCount: 2,
      progress: 0,
      completed: false,
      rewardClaimed: false,
      description: 'Gagne 2 combats en mode Maître',
      rewardType,
    };
  }

  return {
    date: dateStr,
    type: 'fast_crits',
    targetCount: 5,
    progress: 0,
    completed: false,
    rewardClaimed: false,
    description: 'Réussis 5 coups critiques rapides (< 5s)',
    rewardType,
  };
}

export function refreshDailyChallengeIfNeeded(profile: TrainerProfile): TrainerProfile {
  const today = getTodayString();
  if (profile.dailyChallenge?.date === today) {
    return profile;
  }

  const yesterday = getYesterdayString();
  const keepStreak =
    profile.stats.lastDailyCompletedDate === yesterday ||
    profile.stats.lastDailyCompletedDate === today;

  return {
    ...profile,
    stats: {
      ...profile.stats,
      dailyStreak: keepStreak ? profile.stats.dailyStreak : 0,
    },
    dailyChallenge: generateDailyChallenge(profile.id, today),
  };
}

export function xpForNextLevel(level: number): number {
  return 40 + level * 12;
}

export function addXpToPokemon(
  pokemon: OwnedPokemon,
  gainedXp: number
): { updated: OwnedPokemon; leveledUp: boolean; levelsGained: number } {
  let level = pokemon.level;
  let xp = pokemon.xp + gainedXp;
  let levelsGained = 0;

  while (level < 100 && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    levelsGained += 1;
  }

  if (level >= 100) {
    xp = 0;
  }

  return {
    updated: { ...pokemon, level, xp },
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

export function createProfile(
  name: string,
  gender: Gender,
  starterId: number
): TrainerProfile {
  const id = `trainer_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();

  const starter: OwnedPokemon = {
    uid: `pk_${Date.now()}_starter`,
    pokemonId: starterId,
    level: 5,
    xp: 0,
    isShiny: false,
    caughtAt: now,
  };

  return {
    id,
    name: name.trim() || (gender === 'girl' ? 'Sacha' : 'Léo'),
    gender,
    createdAt: now,
    team: [starter],
    box: [],
    activeTeamIndex: 0,
    pokedex: {
      [starterId]: {
        caught: true,
        caughtShiny: false,
        preferShiny: false,
        seenCount: 1,
      },
    },
    unlockedTitleIds: ['debutant'],
    equippedTitleId: 'debutant',
    stats: {
      totalCorrect: 0,
      totalWrong: 0,
      currentCorrectStreak: 0,
      bestCorrectStreak: 0,
      currentCritStreak: 0,
      bestCritStreak: 0,
      battlesWon: 0,
      masterBattlesWon: 0,
      tableCorrect: {},
      dailyStreak: 0,
      lastDailyCompletedDate: null,
      dailyChallengesCompleted: 0,
    },
    dailyChallenge: generateDailyChallenge(id),
    soundEnabled: true,
    selectedTables: [2, 5, 10],
    selectedPreset: 'easy',
  };
}

export function loadProfiles(): TrainerProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [];
    const parsed: TrainerProfile[] = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(refreshDailyChallengeIfNeeded);
  } catch {
    return [];
  }
}

export function saveProfiles(profiles: TrainerProfile[]): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore quota errors
  }
}

export function getActiveProfileId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROFILE_KEY);
  } catch {
    return null;
  }
}

export function setActiveProfileId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_PROFILE_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_PROFILE_KEY);
    }
  } catch {
    // Ignore
  }
}

export function applyTitlesAndPersist(
  profile: TrainerProfile
): { profile: TrainerProfile; newlyUnlocked: TitleDefinition[] } {
  const newlyUnlocked = evaluateNewTitles(profile);
  if (newlyUnlocked.length === 0) {
    return { profile, newlyUnlocked: [] };
  }
  const updated: TrainerProfile = {
    ...profile,
    unlockedTitleIds: [
      ...profile.unlockedTitleIds,
      ...newlyUnlocked.map((t) => t.id),
    ],
  };
  return { profile: updated, newlyUnlocked };
}

export function getPresetTables(preset: TrainingPreset): number[] {
  switch (preset) {
    case 'easy':
      return [2, 5, 10];
    case 'medium':
      return [3, 4, 6];
    case 'hard':
      return [7, 8, 9];
    case 'master':
      return [2, 3, 4, 5, 6, 7, 8, 9, 10];
    default:
      return [2, 5, 10];
  }
}

/**
 * Picks a wild Pokémon ID from all 9 generations (1..1025), favoring uncaught Pokémon
 * or guaranteed Legendary/Mythical for Daily Challenge special encounters!
 */
export function pickWildEncounter(
  profile: TrainerProfile,
  specialReward?: 'legendary' | 'shiny' | null
): { pokemonId: number; isShiny: boolean; isRareSpecial: boolean } {
  if (specialReward === 'legendary') {
    const uncaughtLegendaries = LEGENDARY_AND_MYTHICAL_IDS.filter(
      (id) => !profile.pokedex[id]?.caught
    );
    const pool =
      uncaughtLegendaries.length > 0
        ? uncaughtLegendaries
        : LEGENDARY_AND_MYTHICAL_IDS;
    const pokemonId = pool[Math.floor(Math.random() * pool.length)];
    // 25% bonus chance for a special legendary to also be shiny!
    const isShiny = Math.random() < 0.25;
    return { pokemonId, isShiny, isRareSpecial: true };
  }

  if (specialReward === 'shiny') {
    const pokemonId = Math.floor(Math.random() * TOTAL_POKEMON) + 1;
    return { pokemonId, isShiny: true, isRareSpecial: true };
  }

  // Normal wild encounter across all 9 generations (#1 to #1025)
  // Slightly prefer uncaught Pokémon so kids steadily fill their 1025 Pokédex
  let pokemonId = Math.floor(Math.random() * TOTAL_POKEMON) + 1;
  for (let tries = 0; tries < 3; tries++) {
    if (!profile.pokedex[pokemonId]?.caught) break;
    pokemonId = Math.floor(Math.random() * TOTAL_POKEMON) + 1;
  }

  // Fun kid-friendly shiny odds (~1/18 = ~5.5%)
  const isShiny = Math.random() < 0.055;
  return { pokemonId, isShiny, isRareSpecial: false };
}

export function getActivePokemon(profile: TrainerProfile): OwnedPokemon {
  return profile.team[profile.activeTeamIndex] || profile.team[0];
}
