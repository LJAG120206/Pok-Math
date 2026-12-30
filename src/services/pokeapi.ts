import type { EvolutionTarget, PokemonCacheEntry } from '../types/game';
import { getOfficialArtworkUrl, LEGENDARY_AND_MYTHICAL_IDS, STARTERS } from '../data/generations';

const POKEMON_CACHE_KEY = 'pokemath_pokeapi_cache_v1';
const EVO_CHAIN_CACHE_KEY = 'pokemath_evo_cache_v1';

interface RawEvolutionDetail {
  min_level: number | null;
  trigger?: { name: string };
}

interface RawChainNode {
  species: { name: string; url: string };
  evolution_details: RawEvolutionDetail[];
  evolves_to: RawChainNode[];
}

interface RawEvolutionChain {
  id: number;
  chain: RawChainNode;
}

// In-memory mirrors of localStorage caches for zero-latency access
let memoryPokemonCache: Record<number, PokemonCacheEntry> | null = null;
let memoryEvoCache: Record<string, Record<number, EvolutionTarget[]>> | null = null;
const pendingRequests = new Map<number, Promise<PokemonCacheEntry>>();
const pendingEvoRequests = new Map<string, Promise<Record<number, EvolutionTarget[]>>>();

function loadPokemonCache(): Record<number, PokemonCacheEntry> {
  if (memoryPokemonCache) return memoryPokemonCache;
  try {
    const raw = localStorage.getItem(POKEMON_CACHE_KEY);
    memoryPokemonCache = raw ? JSON.parse(raw) : {};
  } catch {
    memoryPokemonCache = {};
  }
  return memoryPokemonCache!;
}

function persistPokemonCache() {
  if (!memoryPokemonCache) return;
  try {
    localStorage.setItem(POKEMON_CACHE_KEY, JSON.stringify(memoryPokemonCache));
  } catch {
    // Handle localStorage quota cleanly by keeping the 450 most recently fetched entries
    try {
      const entries = Object.values(memoryPokemonCache).sort(
        (a, b) => (b.fetchedAt || 0) - (a.fetchedAt || 0)
      );
      const trimmed: Record<number, PokemonCacheEntry> = {};
      for (const entry of entries.slice(0, 450)) {
        trimmed[entry.id] = entry;
      }
      memoryPokemonCache = trimmed;
      localStorage.setItem(POKEMON_CACHE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore if storage is disabled
    }
  }
}

function loadEvoCache(): Record<string, Record<number, EvolutionTarget[]>> {
  if (memoryEvoCache) return memoryEvoCache;
  try {
    const raw = localStorage.getItem(EVO_CHAIN_CACHE_KEY);
    memoryEvoCache = raw ? JSON.parse(raw) : {};
  } catch {
    memoryEvoCache = {};
  }
  return memoryEvoCache!;
}

function persistEvoCache() {
  if (!memoryEvoCache) return;
  try {
    localStorage.setItem(EVO_CHAIN_CACHE_KEY, JSON.stringify(memoryEvoCache));
  } catch {
    // Trim evolution cache if needed
    try {
      const keys = Object.keys(memoryEvoCache);
      const trimmed: Record<string, Record<number, EvolutionTarget[]>> = {};
      for (const key of keys.slice(-250)) {
        trimmed[key] = memoryEvoCache[key];
      }
      memoryEvoCache = trimmed;
      localStorage.setItem(EVO_CHAIN_CACHE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore
    }
  }
}

function extractIdFromUrl(url: string): number {
  const parts = url.replace(/\/+$/, '').split('/');
  return Number(parts[parts.length - 1]) || 0;
}

/**
 * Recursively parses a PokéAPI evolution-chain into a map of speciesId -> EvolutionTarget[].
 * Respects exact `min_level` from PokéAPI; for non-level evolutions (stone, trade, happiness, etc.),
 * assigns a logical default level (20 for base-stage -> stage 1, 32 for stage 1 -> stage 2)
 * so every Pokémon can evolve naturally while playing PokéMath!
 */
function parseEvolutionChain(chain: RawChainNode): Record<number, EvolutionTarget[]> {
  const map: Record<number, EvolutionTarget[]> = {};

  function walk(node: RawChainNode, depth: number) {
    const fromId = extractIdFromUrl(node.species.url);
    const targets: EvolutionTarget[] = [];

    for (const child of node.evolves_to || []) {
      const toId = extractIdFromUrl(child.species.url);
      if (!toId || toId > 1025) continue;

      const details = child.evolution_details || [];
      let minLevel: number | null = null;
      let trigger = 'level-up';

      for (const detail of details) {
        if (typeof detail.min_level === 'number' && detail.min_level > 0) {
          minLevel = detail.min_level;
          trigger = detail.trigger?.name || 'level-up';
          break;
        }
        if (detail.trigger?.name) {
          trigger = detail.trigger.name;
        }
      }

      if (minLevel === null) {
        // Logical default milestone for stone/happiness/trade evolutions
        minLevel = depth === 0 ? 20 : 32;
      }

      targets.push({ toId, minLevel, trigger });
      walk(child, depth + 1);
    }

    if (fromId > 0) {
      map[fromId] = targets;
    }
  }

  walk(chain, 0);
  return map;
}

async function fetchEvolutionChainMap(
  chainUrl: string
): Promise<Record<number, EvolutionTarget[]>> {
  const evoCache = loadEvoCache();
  if (evoCache[chainUrl]) {
    return evoCache[chainUrl];
  }

  const existing = pendingEvoRequests.get(chainUrl);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const res = await fetch(chainUrl);
      if (!res.ok) return {};
      const data: RawEvolutionChain = await res.json();
      const parsed = parseEvolutionChain(data.chain);
      evoCache[chainUrl] = parsed;
      persistEvoCache();
      return parsed;
    } catch {
      return {};
    } finally {
      pendingEvoRequests.delete(chainUrl);
    }
  })();

  pendingEvoRequests.set(chainUrl, promise);
  return promise;
}

export function getCachedPokemonSync(id: number): PokemonCacheEntry | null {
  const cache = loadPokemonCache();
  return cache[id] || null;
}

export function getAllCachedPokemonSync(): Record<number, PokemonCacheEntry> {
  return loadPokemonCache();
}

export function buildFallbackPokemon(id: number): PokemonCacheEntry {
  const starter = STARTERS.find((s) => s.id === id);
  return {
    id,
    nameFr: starter ? starter.nameFr : `Pokémon #${id}`,
    nameEn: starter ? starter.nameFr : `Pokemon #${id}`,
    types: starter ? [starter.type] : ['normal'],
    spriteDefault: getOfficialArtworkUrl(id, false),
    spriteShiny: getOfficialArtworkUrl(id, true),
    isLegendary: LEGENDARY_AND_MYTHICAL_IDS.includes(id),
    isMythical: false,
    evolutions: [],
    fetchedAt: 0,
  };
}

/**
 * Fetches French name, types, official normal/shiny artwork, and real evolution chain levels
 * for a Pokémon ID (1..1025), backed by an aggressive shared localStorage cache.
 */
export async function getPokemonData(
  id: number,
  options?: { includeEvolution?: boolean }
): Promise<PokemonCacheEntry> {
  const includeEvolution = options?.includeEvolution ?? true;
  const cache = loadPokemonCache();
  const cached = cache[id];

  // Return immediately from cache if complete
  if (cached && cached.fetchedAt > 0 && (!includeEvolution || Array.isArray(cached.evolutions))) {
    return cached;
  }

  const pending = pendingRequests.get(id);
  if (pending) return pending;

  const promise = (async (): Promise<PokemonCacheEntry> => {
    try {
      const [pokemonRes, speciesRes] = await Promise.all([
        fetch(`https://pokeapi.co/api/v2/pokemon/${id}`),
        fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`),
      ]);

      if (!pokemonRes.ok || !speciesRes.ok) {
        throw new Error(`PokéAPI HTTP error for #${id}`);
      }

      const [pokemonJson, speciesJson] = await Promise.all([
        pokemonRes.json(),
        speciesRes.json(),
      ]);

      const frEntry = (speciesJson.names || []).find(
        (n: { language: { name: string }; name: string }) =>
          n.language?.name === 'fr'
      );
      const enEntry = (speciesJson.names || []).find(
        (n: { language: { name: string }; name: string }) =>
          n.language?.name === 'en'
      );

      const rawName = String(pokemonJson.name || `pokemon-${id}`);
      const capitalizedFallback =
        rawName.charAt(0).toUpperCase() + rawName.slice(1);

      const officialArtwork = pokemonJson.sprites?.other?.['official-artwork'];
      const spriteDefault =
        officialArtwork?.front_default ||
        pokemonJson.sprites?.front_default ||
        getOfficialArtworkUrl(id, false);
      const spriteShiny =
        officialArtwork?.front_shiny ||
        pokemonJson.sprites?.front_shiny ||
        getOfficialArtworkUrl(id, true);

      const types: string[] = (pokemonJson.types || [])
        .sort((a: { slot: number }, b: { slot: number }) => a.slot - b.slot)
        .map((t: { type: { name: string } }) => t.type.name);

      let evolutions: EvolutionTarget[] = [];
      if (includeEvolution && speciesJson.evolution_chain?.url) {
        const evoMap = await fetchEvolutionChainMap(speciesJson.evolution_chain.url);
        evolutions = evoMap[id] || [];
      }

      const entry: PokemonCacheEntry = {
        id,
        nameFr: frEntry?.name || enEntry?.name || capitalizedFallback,
        nameEn: enEntry?.name || capitalizedFallback,
        types: types.length > 0 ? types : ['normal'],
        spriteDefault,
        spriteShiny,
        isLegendary: Boolean(speciesJson.is_legendary),
        isMythical: Boolean(speciesJson.is_mythical),
        evolutions,
        fetchedAt: Date.now(),
      };

      cache[id] = entry;
      persistPokemonCache();
      return entry;
    } catch {
      return cached || buildFallbackPokemon(id);
    } finally {
      pendingRequests.delete(id);
    }
  })();

  pendingRequests.set(id, promise);
  return promise;
}

/**
 * Loads a visible page of Pokémon IDs with controlled concurrency (never loading all 1025 at once).
 */
export async function getPokemonBatch(
  ids: number[],
  concurrency = 6,
  includeEvolution = false
): Promise<Record<number, PokemonCacheEntry>> {
  const results: Record<number, PokemonCacheEntry> = {};
  const queue = [...ids];

  const workers = Array.from({ length: Math.min(concurrency, queue.length) }).map(
    async () => {
      while (queue.length > 0) {
        const nextId = queue.shift();
        if (nextId === undefined) break;
        results[nextId] = await getPokemonData(nextId, { includeEvolution });
      }
    }
  );

  await Promise.all(workers);
  return results;
}
