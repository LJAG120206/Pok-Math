import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import type {
  GenerationId,
  PokemonCacheEntry,
  TrainerProfile,
} from '../types/game';
import {
  GENERATIONS,
  TOTAL_POKEMON,
  TYPE_FR,
  formatPokedexNumber,
  getGenerationForId,
  getOfficialArtworkUrl,
} from '../data/generations';
import {
  buildFallbackPokemon,
  getAllCachedPokemonSync,
  getPokemonBatch,
  getPokemonData,
} from '../services/pokeapi';
import { sound } from '../services/sound';

interface PokedexScreenProps {
  profile: TrainerProfile;
  onUpdateProfile: (updater: (p: TrainerProfile) => TrainerProfile) => void;
}

const PAGE_SIZE = 24;

export const PokedexScreen: React.FC<PokedexScreenProps> = ({
  profile,
  onUpdateProfile,
}) => {
  const [selectedGen, setSelectedGen] = useState<GenerationId | 'caught'>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [pokemonMap, setPokemonMap] = useState<Record<number, PokemonCacheEntry>>(
    () => getAllCachedPokemonSync()
  );
  const [loadingPage, setLoadingPage] = useState(false);
  const [selectedDetailId, setSelectedDetailId] = useState<number | null>(null);

  const caughtIds = useMemo(
    () =>
      Object.entries(profile.pokedex)
        .filter(([, entry]) => entry.caught)
        .map(([id]) => Number(id))
        .sort((a, b) => a - b),
    [profile.pokedex]
  );

  const shinyCount = useMemo(
    () => Object.values(profile.pokedex).filter((e) => e.caughtShiny).length,
    [profile.pokedex]
  );

  // Build lightweight list of IDs ONLY (never fetching all 1025 upfront!)
  const filteredIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');

    let baseIds: number[];
    if (selectedGen === 'caught') {
      baseIds = caughtIds;
    } else {
      const gen = GENERATIONS.find((g) => g.id === selectedGen) || GENERATIONS[0];
      baseIds = Array.from(
        { length: gen.end - gen.start + 1 },
        (_, i) => gen.start + i
      );
    }

    if (!q) return baseIds;

    // If numeric search, allow direct lookup across all 1025 Pokémon!
    if (/^\d+$/.test(q)) {
      const num = Number(q);
      if (num >= 1 && num <= TOTAL_POKEMON) {
        return [num];
      }
      return baseIds.filter((id) => String(id).includes(q));
    }

    // French/English name search across cached entries
    const allCached = pokemonMap;
    return baseIds.filter((id) => {
      const cached = allCached[id];
      if (!cached) return false;
      return (
        cached.nameFr.toLowerCase().includes(q) ||
        cached.nameEn.toLowerCase().includes(q)
      );
    });
  }, [selectedGen, searchQuery, caughtIds, pokemonMap]);

  const totalPages = Math.max(1, Math.ceil(filteredIds.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleIds = useMemo(
    () =>
      filteredIds.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filteredIds, safePage]
  );

  // Reset page when filter changes
  useEffect(() => {
    setPage(0);
  }, [selectedGen, searchQuery]);

  // Lazy-load ONLY the caught Pokémon on the currently visible page (plus numeric search target)
  useEffect(() => {
    const idsToFetch = visibleIds.filter((id) => {
      const isCaught = profile.pokedex[id]?.caught;
      const isDirectSearch = searchQuery.trim().length > 0;
      const alreadyLoaded = Boolean(pokemonMap[id]?.fetchedAt);
      return (isCaught || isDirectSearch) && !alreadyLoaded;
    });

    if (idsToFetch.length === 0) return;

    let active = true;
    setLoadingPage(true);
    getPokemonBatch(idsToFetch, 6, false).then((fetched) => {
      if (!active) return;
      setPokemonMap((prev) => ({ ...prev, ...fetched }));
      setLoadingPage(false);
    });

    return () => {
      active = false;
    };
  }, [visibleIds, profile.pokedex, searchQuery, pokemonMap]);

  // Fetch full details (including evolution chain) when opening a detail modal
  useEffect(() => {
    if (!selectedDetailId) return;
    let active = true;
    getPokemonData(selectedDetailId, { includeEvolution: true }).then((d) => {
      if (active) {
        setPokemonMap((prev) => ({ ...prev, [d.id]: d }));
      }
    });
    return () => {
      active = false;
    };
  }, [selectedDetailId]);

  const handleToggleShinyPref = (id: number) => {
    sound.playShinySparkle();
    onUpdateProfile((p) => {
      const entry = p.pokedex[id];
      if (!entry || !entry.caughtShiny) return p;
      const nextPrefer = !entry.preferShiny;
      return {
        ...p,
        pokedex: {
          ...p.pokedex,
          [id]: { ...entry, preferShiny: nextPrefer },
        },
        // Also reflect shiny preference on any matching team Pokémon
        team: p.team.map((m) =>
          m.pokemonId === id ? { ...m, isShiny: nextPrefer } : m
        ),
      };
    });
  };

  const detailData = selectedDetailId
    ? pokemonMap[selectedDetailId] || buildFallbackPokemon(selectedDetailId)
    : null;
  const detailEntry = selectedDetailId ? profile.pokedex[selectedDetailId] : null;

  return (
    <div className="flex flex-col gap-3 px-4 pb-6 pt-3">
      {/* Header */}
      <header className="rounded-3xl border-[3px] border-slate-800 bg-gradient-to-r from-sky-500 to-blue-600 p-4 text-white shadow-[0_4px_0_#1e293b]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold">Pokédex</h1>
            <p className="text-xs font-extrabold text-sky-100">
              9 Générations • #0001 à #1025
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="whitespace-nowrap font-display text-xl font-bold text-yellow-300">
              {caughtIds.length} / {TOTAL_POKEMON}
            </p>
            <p className="whitespace-nowrap text-[11px] font-extrabold text-amber-200">
              ✨ {shinyCount} Shiny
            </p>
          </div>
        </div>
        <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-black/25">
          <div
            style={{
              width: `${Math.max(
                2,
                Math.round((caughtIds.length / TOTAL_POKEMON) * 100)
              )}%`,
            }}
            className="h-full rounded-full bg-yellow-300"
          />
        </div>
      </header>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Rechercher par nom ou n° (ex: 25, Pikachu)..."
          className="w-full rounded-2xl border-2 border-slate-800 bg-white py-2.5 pl-10 pr-9 text-sm font-bold text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-hidden"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Generation Filter Tabs (Gen 1 Kanto .. Gen 9 Paldea + Capturés) */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setSelectedGen('caught');
          }}
          className={`shrink-0 rounded-full border-2 px-3 py-1 text-xs font-black transition-all ${
            selectedGen === 'caught'
              ? 'border-slate-900 bg-yellow-300 text-slate-900 shadow-xs'
              : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          Capturés ({caughtIds.length})
        </button>

        {GENERATIONS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setSelectedGen(g.id);
            }}
            className={`shrink-0 rounded-full border-2 px-3 py-1 text-xs font-black transition-all ${
              selectedGen === g.id
                ? 'border-slate-900 bg-sky-500 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {g.name} · {g.region}
          </button>
        ))}
      </div>

      {/* Lazy-Loaded Paginated Grid */}
      {visibleIds.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white p-8 text-center text-sm font-bold text-slate-500">
          Aucun Pokémon trouvé pour cette recherche.
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {visibleIds.map((id) => {
            const entry = profile.pokedex[id];
            const isCaught = Boolean(entry?.caught);
            const hasShiny = Boolean(entry?.caughtShiny);
            const showShiny = hasShiny && Boolean(entry?.preferShiny);
            const cached = pokemonMap[id];
            const spriteUrl = showShiny
              ? cached?.spriteShiny || getOfficialArtworkUrl(id, true)
              : cached?.spriteDefault || getOfficialArtworkUrl(id, false);

            return (
              <div
                key={id}
                className={`relative flex flex-col items-center rounded-2xl border-2 p-2 text-center transition-all ${
                  isCaught
                    ? 'border-slate-800 bg-white shadow-xs'
                    : 'border-slate-200 bg-slate-100/80'
                }`}
              >
                {/* Shiny Toggle Button if caught in Shiny! */}
                {isCaught && hasShiny && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleShinyPref(id);
                    }}
                    className={`absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full border text-xs transition-all ${
                      showShiny
                        ? 'border-amber-600 bg-amber-300 shadow-xs'
                        : 'border-slate-300 bg-white/90 opacity-75'
                    }`}
                    title="Basculer Normal / Shiny"
                  >
                    ✨
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (!isCaught) return;
                    sound.playClick();
                    setSelectedDetailId(id);
                  }}
                  className="flex w-full flex-col items-center"
                >
                  <span className="self-start text-[10px] font-black text-slate-400">
                    {formatPokedexNumber(id)}
                  </span>
                  <img
                    src={spriteUrl}
                    alt={isCaught ? cached?.nameFr || `#${id}` : `Pokémon ${id}`}
                    loading="lazy"
                    className={`my-1 h-16 w-16 object-contain transition-all ${
                      isCaught ? '' : 'brightness-0 opacity-65'
                    }`}
                  />
                  <span
                    className={`w-full truncate font-display text-xs font-bold ${
                      isCaught ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {isCaught ? cached?.nameFr || `#${id}` : '???'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border-2 border-slate-800 bg-white px-3 py-2">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => {
              sound.playClick();
              setPage((p) => Math.max(0, p - 1));
            }}
            className="flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Préc.
          </button>

          <span className="text-xs font-black text-slate-700">
            Page {safePage + 1} / {totalPages}
            {loadingPage ? ' …' : ''}
          </span>

          <button
            type="button"
            disabled={safePage >= totalPages - 1}
            onClick={() => {
              sound.playClick();
              setPage((p) => Math.min(totalPages - 1, p + 1));
            }}
            className="flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700 disabled:opacity-40"
          >
            Suiv.
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Detail Modal for Caught Pokémon */}
      <AnimatePresence>
        {selectedDetailId && detailData && detailEntry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedDetailId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ scale: 0.85, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[360px] rounded-3xl border-[3px] border-slate-900 bg-white p-5 text-center shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedDetailId(null)}
                className="absolute right-3 top-3 rounded-full bg-slate-100 p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>

              <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-black text-slate-500">
                {formatPokedexNumber(detailData.id)} ·{' '}
                {getGenerationForId(detailData.id).region}
              </span>

              <div className="my-2 flex justify-center">
                <img
                  src={
                    detailEntry.caughtShiny && detailEntry.preferShiny
                      ? detailData.spriteShiny
                      : detailData.spriteDefault
                  }
                  alt={detailData.nameFr}
                  className="h-36 w-36 object-contain drop-shadow-md"
                />
              </div>

              <h3 className="font-display text-2xl font-bold text-slate-900">
                {detailEntry.caughtShiny && detailEntry.preferShiny ? '✨ ' : ''}
                {detailData.nameFr}
              </h3>

              <div className="mt-2 flex justify-center gap-1.5">
                {detailData.types.map((t) => {
                  const info = TYPE_FR[t] || { label: t, bg: '#64748b', text: '#fff' };
                  return (
                    <span
                      key={t}
                      style={{ backgroundColor: info.bg, color: info.text }}
                      className="rounded-full px-3 py-0.5 text-xs font-black uppercase"
                    >
                      {info.label}
                    </span>
                  );
                })}
              </div>

              {detailData.evolutions.length > 0 && (
                <p className="mt-3 rounded-2xl bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-800">
                  Évolue à partir du niveau {detailData.evolutions[0].minLevel} !
                </p>
              )}

              {detailEntry.caughtShiny && (
                <button
                  type="button"
                  onClick={() => handleToggleShinyPref(detailData.id)}
                  className="btn-tactile mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-900 border-b-4 bg-amber-300 py-2.5 font-display text-sm font-bold text-slate-900"
                >
                  <Sparkles className="h-4 w-4" />
                  {detailEntry.preferShiny
                    ? 'Afficher forme Normale'
                    : 'Afficher forme Shiny ✨'}
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
