export type Gender = 'boy' | 'girl';

export type GenerationId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type TrainingPreset = 'custom' | 'easy' | 'medium' | 'hard' | 'master';

export type AppScreen =
  | 'profile-select'
  | 'hub'
  | 'battle'
  | 'team'
  | 'pokedex'
  | 'titles';

export interface EvolutionTarget {
  toId: number;
  minLevel: number;
  trigger: string;
}

export interface PokemonCacheEntry {
  id: number;
  nameFr: string;
  nameEn: string;
  types: string[];
  spriteDefault: string;
  spriteShiny: string;
  isLegendary: boolean;
  isMythical: boolean;
  evolutions: EvolutionTarget[];
  fetchedAt: number;
}

export interface OwnedPokemon {
  uid: string;
  pokemonId: number;
  level: number;
  xp: number;
  isShiny: boolean;
  caughtAt: string;
}

export interface PokedexEntry {
  caught: boolean;
  caughtShiny: boolean;
  preferShiny?: boolean;
  seenCount: number;
}

export type DailyChallengeType =
  | 'streak_correct'
  | 'defeat_table'
  | 'win_master'
  | 'fast_crits';

export interface DailyChallenge {
  date: string; // YYYY-MM-DD
  type: DailyChallengeType;
  targetTable?: number;
  targetCount: number;
  progress: number;
  completed: boolean;
  rewardClaimed: boolean;
  description: string;
  rewardType: 'legendary' | 'shiny';
}

export interface ProfileStats {
  totalCorrect: number;
  totalWrong: number;
  currentCorrectStreak: number;
  bestCorrectStreak: number;
  currentCritStreak: number;
  bestCritStreak: number;
  battlesWon: number;
  masterBattlesWon: number;
  tableCorrect: Record<number, number>;
  dailyStreak: number;
  lastDailyCompletedDate: string | null;
  dailyChallengesCompleted: number;
}

export interface TrainerProfile {
  id: string;
  name: string;
  gender: Gender;
  createdAt: string;
  team: OwnedPokemon[];
  box: OwnedPokemon[];
  activeTeamIndex: number;
  pokedex: Record<number, PokedexEntry>;
  unlockedTitleIds: string[];
  equippedTitleId: string;
  stats: ProfileStats;
  dailyChallenge: DailyChallenge;
  soundEnabled: boolean;
  selectedTables: number[];
  selectedPreset: TrainingPreset;
}

export interface BattleConfig {
  tables: number[];
  preset: TrainingPreset;
  specialReward?: 'legendary' | 'shiny' | null;
}

export interface EvolutionEvent {
  pokemonUid: string;
  fromId: number;
  toId: number;
  isShiny: boolean;
}
