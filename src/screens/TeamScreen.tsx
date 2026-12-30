import React, { useEffect, useState } from 'react';
import { Star, Sparkles, ArrowUpDown, Plus, Minus } from 'lucide-react';
import type { OwnedPokemon, PokemonCacheEntry, TrainerProfile } from '../types/game';
import {
  buildFallbackPokemon,
  getPokemonBatch,
} from '../services/pokeapi';
import { xpForNextLevel } from '../services/storage';
import { sound } from '../services/sound';

interface TeamScreenProps {
  profile: TrainerProfile;
  onUpdateProfile: (updater: (p: TrainerProfile) => TrainerProfile) => void;
}

export const TeamScreen: React.FC<TeamScreenProps> = ({
  profile,
  onUpdateProfile,
}) => {
  const [cacheMap, setCacheMap] = useState<Record<number, PokemonCacheEntry>>({});

  useEffect(() => {
    const uniqueIds = Array.from(
      new Set([
        ...profile.team.map((m) => m.pokemonId),
        ...profile.box.slice(0, 60).map((m) => m.pokemonId),
      ])
    );
    let active = true;
    getPokemonBatch(uniqueIds, 6, true).then((res) => {
      if (active) setCacheMap((prev) => ({ ...prev, ...res }));
    });
    return () => {
      active = false;
    };
  }, [profile.team, profile.box]);

  const setActiveFighter = (index: number) => {
    sound.playClick();
    onUpdateProfile((p) => ({ ...p, activeTeamIndex: index }));
  };

  const toggleShinyDisplay = (uid: string, inTeam: boolean) => {
    sound.playShinySparkle();
    onUpdateProfile((p) => {
      const updateList = (list: OwnedPokemon[]) =>
        list.map((m) => {
          if (m.uid !== uid) return m;
          // Only toggle if user owns Shiny in Pokédex or on this Pokémon
          if (!p.pokedex[m.pokemonId]?.caughtShiny && !m.isShiny) return m;
          return { ...m, isShiny: !m.isShiny };
        });

      return inTeam
        ? { ...p, team: updateList(p.team) }
        : { ...p, box: updateList(p.box) };
    });
  };

  const moveBoxToTeam = (boxIndex: number) => {
    sound.playClick();
    onUpdateProfile((p) => {
      const chosen = p.box[boxIndex];
      if (!chosen) return p;
      const nextBox = p.box.filter((_, i) => i !== boxIndex);
      const nextTeam = [...p.team];

      if (nextTeam.length < 6) {
        nextTeam.push(chosen);
      } else {
        // Swap with the last non-active team slot
        const swapIdx = p.activeTeamIndex === 5 ? 4 : 5;
        const removed = nextTeam[swapIdx];
        nextTeam[swapIdx] = chosen;
        nextBox.unshift(removed);
      }

      return { ...p, team: nextTeam, box: nextBox };
    });
  };

  const moveTeamToBox = (teamIndex: number) => {
    if (profile.team.length <= 1) return;
    sound.playClick();
    onUpdateProfile((p) => {
      const removed = p.team[teamIndex];
      const nextTeam = p.team.filter((_, i) => i !== teamIndex);
      const nextActive = Math.min(p.activeTeamIndex, nextTeam.length - 1);
      return {
        ...p,
        team: nextTeam,
        box: [removed, ...p.box],
        activeTeamIndex: nextActive,
      };
    });
  };

  return (
    <div className="flex flex-col gap-4 px-4 pb-6 pt-3">
      <header className="rounded-3xl border-[3px] border-slate-800 bg-gradient-to-r from-emerald-400 to-teal-400 p-4 text-slate-900 shadow-[0_4px_0_#1e293b]">
        <h1 className="font-display text-2xl font-bold">Mon Équipe</h1>
        <p className="text-xs font-extrabold text-emerald-950/80">
          Choisis ton Pokémon compagnon pour les combats et fais-le évoluer !
        </p>
      </header>

      {/* Active Team (up to 6) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-base font-bold text-slate-800">
            Équipe active ({profile.team.length} / 6)
          </h2>
          <span className="text-[11px] font-bold text-slate-500">
            Touche pour combattre avec
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {profile.team.map((mon, idx) => {
            const data = cacheMap[mon.pokemonId] || buildFallbackPokemon(mon.pokemonId);
            const isActive = idx === profile.activeTeamIndex;
            const nextXp = xpForNextLevel(mon.level);
            const xpPct = Math.min(100, Math.round((mon.xp / nextXp) * 100));
            const nextEvo = data.evolutions?.[0];
            const canToggleShiny = Boolean(
              profile.pokedex[mon.pokemonId]?.caughtShiny
            );

            return (
              <div
                key={mon.uid}
                className={`relative flex items-center gap-3 rounded-3xl border-[3px] bg-white p-3 transition-all ${
                  isActive
                    ? 'border-amber-500 bg-amber-50/40 shadow-[0_4px_0_#f59e0b]'
                    : 'border-slate-800 shadow-[0_3px_0_#1e293b]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveFighter(idx)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-sky-50">
                    <img
                      src={mon.isShiny ? data.spriteShiny : data.spriteDefault}
                      alt={data.nameFr}
                      className="h-15 w-15 object-contain"
                    />
                    {mon.isShiny && (
                      <span className="absolute -right-1 -top-1 text-sm">✨</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-lg font-bold text-slate-900">
                        {data.nameFr}
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-900">
                          <Star className="h-2.5 w-2.5 fill-slate-900" />
                          Actif
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-xs font-black text-slate-700">
                        Niv. {mon.level}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          style={{ width: `${xpPct}%` }}
                          className="h-full rounded-full bg-sky-400"
                        />
                      </div>
                    </div>

                    {nextEvo && (
                      <p className="mt-0.5 text-[11px] font-extrabold text-emerald-700">
                        Évolution au Niv. {nextEvo.minLevel}
                      </p>
                    )}
                  </div>
                </button>

                <div className="flex flex-col gap-1.5">
                  {canToggleShiny && (
                    <button
                      type="button"
                      onClick={() => toggleShinyDisplay(mon.uid, true)}
                      className={`rounded-xl border-2 p-1.5 ${
                        mon.isShiny
                          ? 'border-amber-500 bg-amber-300 text-slate-900'
                          : 'border-slate-200 bg-slate-50 text-slate-400'
                      }`}
                      title="Basculer forme Shiny"
                    >
                      <Sparkles className="h-4 w-4" />
                    </button>
                  )}

                  {profile.team.length > 1 && (
                    <button
                      type="button"
                      onClick={() => moveTeamToBox(idx)}
                      className="rounded-xl border-2 border-slate-200 bg-slate-50 p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-500"
                      title="Envoyer dans la Boîte PC"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* PC Box */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-base font-bold text-slate-800">
            Boîte PC ({profile.box.length})
          </h2>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
            <ArrowUpDown className="h-3 w-3" /> Ajouter à l’équipe
          </span>
        </div>

        {profile.box.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white/60 p-5 text-center text-xs font-bold text-slate-500">
            Capture plus de 6 Pokémon en combat pour remplir ta Boîte PC !
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {profile.box.slice(0, 60).map((mon, idx) => {
              const data = cacheMap[mon.pokemonId] || buildFallbackPokemon(mon.pokemonId);
              return (
                <button
                  key={mon.uid}
                  type="button"
                  onClick={() => moveBoxToTeam(idx)}
                  className="btn-tactile relative flex flex-col items-center rounded-2xl border-2 border-slate-800 bg-white p-2 text-center shadow-xs"
                >
                  <span className="absolute right-1.5 top-1.5 rounded-full bg-emerald-100 p-0.5 text-emerald-700">
                    <Plus className="h-3 w-3 stroke-[3]" />
                  </span>
                  {mon.isShiny && (
                    <span className="absolute left-1.5 top-1 text-xs">✨</span>
                  )}
                  <img
                    src={mon.isShiny ? data.spriteShiny : data.spriteDefault}
                    alt={data.nameFr}
                    loading="lazy"
                    className="h-14 w-14 object-contain"
                  />
                  <span className="mt-1 w-full truncate font-display text-xs font-bold text-slate-900">
                    {data.nameFr}
                  </span>
                  <span className="text-[10px] font-black text-slate-500">
                    Niv. {mon.level}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
