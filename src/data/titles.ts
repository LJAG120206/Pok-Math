import type { Gender, TrainerProfile } from '../types/game';
import { GENERATIONS } from './generations';

export type TitleCategory = 'general' | 'exploits' | 'tables' | 'regions';

export interface TitleDefinition {
  id: string;
  maleLabel: string;
  femaleLabel: string;
  category: TitleCategory;
  conditionText: string;
  emoji: string;
  color: string;
  getProgress: (profile: TrainerProfile) => { current: number; target: number };
}

function countCaughtPokemon(profile: TrainerProfile): number {
  return Object.values(profile.pokedex).filter((e) => e.caught).length;
}

function countShinyPokemon(profile: TrainerProfile): number {
  return Object.values(profile.pokedex).filter((e) => e.caughtShiny).length;
}

function countCaughtInRange(profile: TrainerProfile, start: number, end: number): number {
  let count = 0;
  for (let id = start; id <= end; id++) {
    if (profile.pokedex[id]?.caught) count++;
  }
  return count;
}

const TABLE_TITLES: TitleDefinition[] = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((table) => ({
  id: `maitre_table_${table}`,
  maleLabel: `Maître de la Table de ${table}`,
  femaleLabel: `Maîtresse de la Table de ${table}`,
  category: 'tables',
  conditionText: `Réussis 15 multiplications de la table de ${table}`,
  emoji: '🎯',
  color: '#0ea5e9',
  getProgress: (profile) => ({
    current: Math.min(15, profile.stats.tableCorrect[table] || 0),
    target: 15,
  }),
}));

function deRegion(region: string): string {
  return /^[AEIOUYaeiouyÀÂÉÈÊËÎÏÔÙÛÜ]/.test(region)
    ? `d’${region}`
    : `de ${region}`;
}

const REGION_TITLES: TitleDefinition[] = GENERATIONS.map((gen) => ({
  id: `champion_gen_${gen.id}`,
  maleLabel: `Champion ${deRegion(gen.region)}`,
  femaleLabel: `Championne ${deRegion(gen.region)}`,
  category: 'regions',
  conditionText: `Capture 10 Pokémon ${deRegion(gen.region)} (${gen.name})`,
  emoji: '🏅',
  color: gen.color,
  getProgress: (profile) => ({
    current: Math.min(10, countCaughtInRange(profile, gen.start, gen.end)),
    target: 10,
  }),
}));

export const TITLES: TitleDefinition[] = [
  {
    id: 'debutant',
    maleLabel: 'Débutant',
    femaleLabel: 'Débutante',
    category: 'general',
    conditionText: 'Débloqué dès le début de ton aventure',
    emoji: '🌱',
    color: '#22c55e',
    getProgress: () => ({ current: 1, target: 1 }),
  },
  {
    id: 'apprenti',
    maleLabel: 'Apprenti Dresseur',
    femaleLabel: 'Apprentie Dresseuse',
    category: 'general',
    conditionText: 'Capture 5 Pokémon différents',
    emoji: '🎒',
    color: '#ef4444',
    getProgress: (profile) => ({
      current: Math.min(5, countCaughtPokemon(profile)),
      target: 5,
    }),
  },
  {
    id: 'collectionneur',
    maleLabel: 'Collectionneur',
    femaleLabel: 'Collectionneuse',
    category: 'general',
    conditionText: 'Capture 25 Pokémon différents',
    emoji: '📘',
    color: '#3b82f6',
    getProgress: (profile) => ({
      current: Math.min(25, countCaughtPokemon(profile)),
      target: 25,
    }),
  },
  {
    id: 'as_des_tables',
    maleLabel: 'As des Tables',
    femaleLabel: 'As des Tables',
    category: 'exploits',
    conditionText: 'Réussis 50 bonnes réponses',
    emoji: '⭐',
    color: '#eab308',
    getProgress: (profile) => ({
      current: Math.min(50, profile.stats.totalCorrect),
      target: 50,
    }),
  },
  {
    id: 'genie_maths',
    maleLabel: 'Génie des Maths',
    femaleLabel: 'Génie des Maths',
    category: 'exploits',
    conditionText: 'Réussis 200 bonnes réponses',
    emoji: '🧠',
    color: '#8b5cf6',
    getProgress: (profile) => ({
      current: Math.min(200, profile.stats.totalCorrect),
      target: 200,
    }),
  },
  {
    id: 'chasseur_shiny',
    maleLabel: 'Chasseur de Shiny',
    femaleLabel: 'Chasseuse de Shiny',
    category: 'exploits',
    conditionText: 'Capture 1 Pokémon chromatique (Shiny)',
    emoji: '✨',
    color: '#f59e0b',
    getProgress: (profile) => ({
      current: Math.min(1, countShinyPokemon(profile)),
      target: 1,
    }),
  },
  {
    id: 'eclair_de_genie',
    maleLabel: 'Éclair de Génie',
    femaleLabel: 'Éclair de Génie',
    category: 'exploits',
    conditionText: 'Réussis 10 coups critiques rapides (< 5s) d’affilée',
    emoji: '⚡',
    color: '#f97316',
    getProgress: (profile) => ({
      current: Math.min(10, profile.stats.bestCritStreak),
      target: 10,
    }),
  },
  {
    id: 'legende_vivante',
    maleLabel: 'Légende Vivante',
    femaleLabel: 'Légende Vivante',
    category: 'exploits',
    conditionText: 'Capture 100 Pokémon ou réussis 7 défis quotidiens d’affilée',
    emoji: '👑',
    color: '#d97706',
    getProgress: (profile) => {
      const caught = countCaughtPokemon(profile);
      const streak = profile.stats.dailyStreak;
      if (streak >= 7) return { current: 7, target: 7 };
      return { current: Math.min(100, caught), target: 100 };
    },
  },
  ...TABLE_TITLES,
  ...REGION_TITLES,
];

export function getTitleById(id: string): TitleDefinition {
  return TITLES.find((t) => t.id === id) || TITLES[0];
}

export function getGenderedTitleLabel(title: TitleDefinition, gender: Gender): string {
  return gender === 'girl' ? title.femaleLabel : title.maleLabel;
}

export function getEquippedTitleLabel(profile: TrainerProfile): string {
  const title = getTitleById(profile.equippedTitleId);
  return getGenderedTitleLabel(title, profile.gender);
}

/**
 * Evaluates all titles against the current profile and returns any newly unlocked title definitions.
 */
export function evaluateNewTitles(profile: TrainerProfile): TitleDefinition[] {
  const newlyUnlocked: TitleDefinition[] = [];
  const existing = new Set(profile.unlockedTitleIds);

  for (const title of TITLES) {
    if (existing.has(title.id)) continue;
    const { current, target } = title.getProgress(profile);
    if (current >= target) {
      newlyUnlocked.push(title);
    }
  }

  return newlyUnlocked;
}
