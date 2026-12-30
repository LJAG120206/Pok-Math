import type { GenerationId } from '../types/game';

export interface GenerationInfo {
  id: GenerationId;
  name: string;
  region: string;
  start: number;
  end: number;
  color: string;
}

export const TOTAL_POKEMON = 1025;

export const GENERATIONS: GenerationInfo[] = [
  { id: 1, name: 'Gen 1', region: 'Kanto', start: 1, end: 151, color: '#ef4444' },
  { id: 2, name: 'Gen 2', region: 'Johto', start: 152, end: 251, color: '#f59e0b' },
  { id: 3, name: 'Gen 3', region: 'Hoenn', start: 252, end: 386, color: '#10b981' },
  { id: 4, name: 'Gen 4', region: 'Sinnoh', start: 387, end: 493, color: '#3b82f6' },
  { id: 5, name: 'Gen 5', region: 'Unys', start: 494, end: 649, color: '#6366f1' },
  { id: 6, name: 'Gen 6', region: 'Kalos', start: 650, end: 721, color: '#ec4899' },
  { id: 7, name: 'Gen 7', region: 'Alola', start: 722, end: 809, color: '#f97316' },
  { id: 8, name: 'Gen 8', region: 'Galar', start: 810, end: 905, color: '#06b6d4' },
  { id: 9, name: 'Gen 9', region: 'Paldea', start: 906, end: 1025, color: '#8b5cf6' },
];

export interface StarterPreset {
  id: number;
  nameFr: string;
  gen: GenerationId;
  type: 'grass' | 'fire' | 'water';
}

export const STARTERS: StarterPreset[] = [
  // Gen 1 - Kanto
  { id: 1, nameFr: 'Bulbizarre', gen: 1, type: 'grass' },
  { id: 4, nameFr: 'Salamèche', gen: 1, type: 'fire' },
  { id: 7, nameFr: 'Carapuce', gen: 1, type: 'water' },
  // Gen 2 - Johto
  { id: 152, nameFr: 'Germignon', gen: 2, type: 'grass' },
  { id: 155, nameFr: 'Héricendre', gen: 2, type: 'fire' },
  { id: 158, nameFr: 'Kaiminus', gen: 2, type: 'water' },
  // Gen 3 - Hoenn
  { id: 252, nameFr: 'Arcko', gen: 3, type: 'grass' },
  { id: 255, nameFr: 'Poussifeu', gen: 3, type: 'fire' },
  { id: 258, nameFr: 'Gobou', gen: 3, type: 'water' },
  // Gen 4 - Sinnoh
  { id: 387, nameFr: 'Tortipouss', gen: 4, type: 'grass' },
  { id: 390, nameFr: 'Ouisticram', gen: 4, type: 'fire' },
  { id: 393, nameFr: 'Tiplouf', gen: 4, type: 'water' },
  // Gen 5 - Unys
  { id: 495, nameFr: 'Vipélierre', gen: 5, type: 'grass' },
  { id: 498, nameFr: 'Gruikui', gen: 5, type: 'fire' },
  { id: 501, nameFr: 'Moustillon', gen: 5, type: 'water' },
  // Gen 6 - Kalos
  { id: 650, nameFr: 'Marisson', gen: 6, type: 'grass' },
  { id: 653, nameFr: 'Feunnec', gen: 6, type: 'fire' },
  { id: 656, nameFr: 'Grenousse', gen: 6, type: 'water' },
  // Gen 7 - Alola
  { id: 722, nameFr: 'Brindibou', gen: 7, type: 'grass' },
  { id: 725, nameFr: 'Flamiaou', gen: 7, type: 'fire' },
  { id: 728, nameFr: 'Otaquin', gen: 7, type: 'water' },
  // Gen 8 - Galar
  { id: 810, nameFr: 'Ouistempo', gen: 8, type: 'grass' },
  { id: 813, nameFr: 'Flambino', gen: 8, type: 'fire' },
  { id: 816, nameFr: 'Larméléon', gen: 8, type: 'water' },
  // Gen 9 - Paldea
  { id: 906, nameFr: 'Poussacha', gen: 9, type: 'grass' },
  { id: 909, nameFr: 'Chochodile', gen: 9, type: 'fire' },
  { id: 912, nameFr: 'Coiffeton', gen: 9, type: 'water' },
];

export const LEGENDARY_AND_MYTHICAL_IDS: number[] = [
  144, 145, 146, 150, 151, // Kanto
  243, 244, 245, 249, 250, 251, // Johto
  380, 381, 382, 383, 384, 385, 386, // Hoenn
  483, 484, 487, 491, 493, // Sinnoh
  494, 643, 644, 646, // Unys
  716, 717, 718, 719, // Kalos
  791, 792, 800, 807, // Alola
  888, 889, 890, // Galar
  1007, 1008, // Paldea
];

export const TYPE_FR: Record<string, { label: string; bg: string; text: string }> = {
  normal: { label: 'Normal', bg: '#a8a29e', text: '#ffffff' },
  fire: { label: 'Feu', bg: '#f97316', text: '#ffffff' },
  water: { label: 'Eau', bg: '#3b82f6', text: '#ffffff' },
  grass: { label: 'Plante', bg: '#22c55e', text: '#ffffff' },
  electric: { label: 'Électrik', bg: '#eab308', text: '#1e293b' },
  ice: { label: 'Glace', bg: '#38bdf8', text: '#0f172a' },
  fighting: { label: 'Combat', bg: '#dc2626', text: '#ffffff' },
  poison: { label: 'Poison', bg: '#9333ea', text: '#ffffff' },
  ground: { label: 'Sol', bg: '#d97706', text: '#ffffff' },
  flying: { label: 'Vol', bg: '#818cf8', text: '#ffffff' },
  psychic: { label: 'Psy', bg: '#ec4899', text: '#ffffff' },
  bug: { label: 'Insecte', bg: '#84cc16', text: '#1e293b' },
  rock: { label: 'Roche', bg: '#a16207', text: '#ffffff' },
  ghost: { label: 'Spectre', bg: '#6d28d9', text: '#ffffff' },
  dragon: { label: 'Dragon', bg: '#4f46e5', text: '#ffffff' },
  dark: { label: 'Ténèbres', bg: '#334155', text: '#ffffff' },
  steel: { label: 'Acier', bg: '#64748b', text: '#ffffff' },
  fairy: { label: 'Fée', bg: '#f472b6', text: '#ffffff' },
};

export function getGenerationForId(id: number): GenerationInfo {
  return (
    GENERATIONS.find((g) => id >= g.start && id <= g.end) || GENERATIONS[0]
  );
}

export function getOfficialArtworkUrl(id: number, shiny = false): string {
  if (shiny) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${id}.png`;
  }
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

export function formatPokedexNumber(id: number): string {
  return `#${String(id).padStart(4, '0')}`;
}
