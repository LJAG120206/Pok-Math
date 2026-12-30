import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, ArrowLeft, Check, Flame, Sparkles } from 'lucide-react';
import type { Gender, GenerationId, TrainerProfile } from '../types/game';
import { GENERATIONS, STARTERS, getOfficialArtworkUrl } from '../data/generations';
import { getEquippedTitleLabel } from '../data/titles';
import { getActivePokemon } from '../services/storage';
import { TrainerAvatar } from '../components/TrainerAvatar';
import { PokeballIcon } from '../components/PokeballIcon';
import { sound } from '../services/sound';

interface ProfileSelectScreenProps {
  profiles: TrainerProfile[];
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (name: string, gender: Gender, starterId: number) => void;
  onDeleteProfile: (profileId: string) => void;
}

export const ProfileSelectScreen: React.FC<ProfileSelectScreenProps> = ({
  profiles,
  onSelectProfile,
  onCreateProfile,
  onDeleteProfile,
}) => {
  const [creating, setCreating] = useState(profiles.length === 0);
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('boy');
  const [starterGen, setStarterGen] = useState<GenerationId>(1);
  const [starterId, setStarterId] = useState<number>(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visibleStarters = STARTERS.filter((s) => s.gen === starterGen);

  const handleStartCreate = () => {
    sound.playClick();
    setName('');
    setGender('boy');
    setStarterGen(1);
    setStarterId(1);
    setStep(1);
    setCreating(true);
  };

  const handleConfirmCreation = () => {
    sound.playCatchSuccess();
    onCreateProfile(name.trim() || (gender === 'girl' ? 'Lina' : 'Léo'), gender, starterId);
  };

  return (
    <div className="flex min-h-full flex-col bg-gradient-to-b from-sky-400 via-sky-200 to-amber-50 px-4 pb-8 pt-6">
      {/* Logo Header */}
      <div className="mb-5 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border-2 border-slate-800 bg-yellow-300 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-slate-900 shadow-xs">
          <PokeballIcon size={18} />
          Le Défi des Arènes
        </div>
        <h1 className="comic-text mt-2 text-4xl text-yellow-300">
          PokéMath
        </h1>
        <p className="mt-1 text-sm font-extrabold text-sky-950/80">
          {creating
            ? step === 1
              ? 'Crée ton profil de Dresseur !'
              : 'Choisis ton premier Pokémon !'
            : 'Qui joue aujourd’hui ?'}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!creating ? (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="flex flex-1 flex-col gap-3"
          >
            {profiles.map((profile) => {
              const companion = getActivePokemon(profile);
              const caughtCount = Object.values(profile.pokedex).filter(
                (p) => p.caught
              ).length;
              const isConfirming = confirmDeleteId === profile.id;

              return (
                <div
                  key={profile.id}
                  className="relative overflow-hidden rounded-3xl border-[3px] border-slate-800 bg-white p-3.5 shadow-[0_5px_0_#1e293b]"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onSelectProfile(profile.id);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <TrainerAvatar gender={profile.gender} size={56} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-display text-xl font-bold text-slate-900">
                            {profile.name}
                          </span>
                          {profile.stats.dailyStreak > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-black text-orange-600">
                              <Flame className="h-3 w-3 fill-orange-500" />
                              {profile.stats.dailyStreak}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs font-extrabold text-amber-600">
                          {getEquippedTitleLabel(profile)}
                        </p>
                        <p className="mt-0.5 text-[11px] font-bold text-slate-500">
                          Pokédex : {caughtCount} / 1025 • Niv. {companion.level}
                        </p>
                      </div>
                      <img
                        src={getOfficialArtworkUrl(
                          companion.pokemonId,
                          companion.isShiny
                        )}
                        alt="Compagnon"
                        className="h-14 w-14 shrink-0 object-contain drop-shadow-sm"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sound.playDelete();
                        setConfirmDeleteId(isConfirming ? null : profile.id);
                      }}
                      className="rounded-xl p-2 text-slate-400 hover:bg-red-50 hover:text-red-500"
                      aria-label={`Supprimer ${profile.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {isConfirming && (
                    <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-red-50 p-2.5 text-xs font-bold text-red-700">
                      <span>Supprimer le profil de {profile.name} ?</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg bg-white px-2.5 py-1 text-slate-600 shadow-xs"
                        >
                          Non
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playDelete();
                            onDeleteProfile(profile.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-lg bg-red-500 px-2.5 py-1 text-white shadow-xs"
                        >
                          Oui
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleStartCreate}
              className="btn-tactile mt-2 flex items-center justify-center gap-2 rounded-3xl border-[3px] border-slate-800 border-b-[6px] bg-yellow-400 py-4 font-display text-lg font-bold text-slate-900 shadow-md hover:bg-yellow-300"
            >
              <Plus className="h-6 w-6 stroke-[3]" />
              Nouveau Profil
            </button>
          </motion.div>
        ) : (
          <motion.div
            key={`create-step-${step}`}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            className="flex flex-1 flex-col rounded-3xl border-[3px] border-slate-800 bg-white p-4 shadow-[0_6px_0_#1e293b]"
          >
            {step === 1 ? (
              <div className="flex flex-1 flex-col justify-between gap-5">
                <div className="space-y-5">
                  {/* Back to list if profiles exist */}
                  {profiles.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setCreating(false);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-500 hover:text-slate-800"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Retour aux profils
                    </button>
                  )}

                  {/* Name Input */}
                  <div>
                    <label
                      htmlFor="trainer-name"
                      className="mb-1.5 block font-display text-base font-bold text-slate-800"
                    >
                      1. Quel est ton prénom ?
                    </label>
                    <input
                      id="trainer-name"
                      type="text"
                      maxLength={16}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex : Lucas, Emma, Léo..."
                      className="w-full rounded-2xl border-[3px] border-slate-300 bg-sky-50/50 px-4 py-3 font-display text-xl font-bold text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  {/* Gender Selection */}
                  <div>
                    <p className="mb-2 font-display text-base font-bold text-slate-800">
                      2. Choisis ton personnage :
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setGender('boy');
                        }}
                        className={`flex flex-col items-center gap-2 rounded-3xl border-[3px] p-4 transition-all ${
                          gender === 'boy'
                            ? 'border-blue-500 bg-blue-50 shadow-[0_4px_0_#3b82f6]'
                            : 'border-slate-200 bg-slate-50 opacity-80'
                        }`}
                      >
                        <TrainerAvatar gender="boy" size={76} />
                        <span className="font-display text-lg font-bold text-slate-900">
                          Garçon
                        </span>
                        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-extrabold text-blue-700">
                          Dresseur
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setGender('girl');
                        }}
                        className={`flex flex-col items-center gap-2 rounded-3xl border-[3px] p-4 transition-all ${
                          gender === 'girl'
                            ? 'border-pink-500 bg-pink-50 shadow-[0_4px_0_#ec4899]'
                            : 'border-slate-200 bg-slate-50 opacity-80'
                        }`}
                      >
                        <TrainerAvatar gender="girl" size={76} />
                        <span className="font-display text-lg font-bold text-slate-900">
                          Fille
                        </span>
                        <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-extrabold text-pink-700">
                          Dresseuse
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setStep(2);
                  }}
                  disabled={name.trim().length === 0}
                  className="btn-tactile w-full rounded-2xl border-[3px] border-slate-800 border-b-[5px] bg-emerald-400 py-3.5 font-display text-xl font-bold text-slate-900 shadow-sm disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Choisir mon Starter →
                </button>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setStep(1);
                    }}
                    className="mb-2 inline-flex items-center gap-1 text-xs font-extrabold text-slate-500 hover:text-slate-800"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Modifier prénom / genre
                  </button>

                  <p className="font-display text-base font-bold text-slate-800">
                    3. Choisis ta région et ton Starter !
                  </p>

                  {/* Generation pills (all 9 generations!) */}
                  <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
                    {GENERATIONS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setStarterGen(g.id);
                          const firstInGen = STARTERS.find((s) => s.gen === g.id);
                          if (firstInGen) setStarterId(firstInGen.id);
                        }}
                        className={`shrink-0 rounded-full border-2 px-3 py-1 text-xs font-black transition-all ${
                          starterGen === g.id
                            ? 'border-slate-800 bg-yellow-300 text-slate-900 shadow-xs'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {g.region}
                      </button>
                    ))}
                  </div>

                  {/* 3 Starter Cards for selected generation */}
                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    {visibleStarters.map((starter) => {
                      const selected = starterId === starter.id;
                      const typeTheme =
                        starter.type === 'grass'
                          ? 'from-emerald-100 to-green-50 border-emerald-500'
                          : starter.type === 'fire'
                            ? 'from-orange-100 to-red-50 border-orange-500'
                            : 'from-sky-100 to-blue-50 border-sky-500';

                      return (
                        <button
                          key={starter.id}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setStarterId(starter.id);
                          }}
                          className={`relative flex flex-col items-center rounded-2xl border-[3px] bg-gradient-to-b p-2.5 transition-all ${
                            selected
                              ? `${typeTheme} scale-[1.03] shadow-md`
                              : 'border-slate-200 from-slate-50 to-white opacity-80'
                          }`}
                        >
                          {selected && (
                            <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-yellow-300">
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            </span>
                          )}
                          <img
                            src={getOfficialArtworkUrl(starter.id)}
                            alt={starter.nameFr}
                            className="h-20 w-20 object-contain drop-shadow-sm"
                          />
                          <span className="mt-1 text-center font-display text-sm font-bold text-slate-900">
                            {starter.nameFr}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Ready Summary */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3 rounded-2xl bg-sky-50 p-3">
                    <TrainerAvatar gender={gender} size={46} />
                    <div className="text-xs font-bold text-slate-700">
                      <p className="font-display text-sm font-bold text-slate-900">
                        {name.trim()} ({gender === 'girl' ? 'Dresseuse' : 'Dresseur'})
                      </p>
                      <p className="flex items-center gap-1 text-sky-700">
                        <Sparkles className="h-3.5 w-3.5" />
                        Partenaire :{' '}
                        {STARTERS.find((s) => s.id === starterId)?.nameFr} (Niv. 5)
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleConfirmCreation}
                    className="btn-tactile flex w-full items-center justify-center gap-2 rounded-2xl border-[3px] border-slate-800 border-b-[6px] bg-red-500 py-3.5 font-display text-xl font-bold text-white shadow-md hover:bg-red-400"
                  >
                    <PokeballIcon size={24} />
                    C’est parti !
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
