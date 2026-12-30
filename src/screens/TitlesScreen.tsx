import React, { useState } from 'react';
import { Award, Check, Lock } from 'lucide-react';
import type { TrainerProfile } from '../types/game';
import {
  TITLES,
  getEquippedTitleLabel,
  getGenderedTitleLabel,
  type TitleCategory,
} from '../data/titles';
import { sound } from '../services/sound';

interface TitlesScreenProps {
  profile: TrainerProfile;
  onUpdateProfile: (updater: (p: TrainerProfile) => TrainerProfile) => void;
}

const CATEGORIES: { id: TitleCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'general', label: 'Aventure' },
  { id: 'exploits', label: 'Exploits' },
  { id: 'tables', label: 'Tables' },
  { id: 'regions', label: 'Régions' },
];

export const TitlesScreen: React.FC<TitlesScreenProps> = ({
  profile,
  onUpdateProfile,
}) => {
  const [category, setCategory] = useState<TitleCategory | 'all'>('all');
  const unlockedSet = new Set(profile.unlockedTitleIds);

  const visibleTitles = TITLES.filter(
    (t) => category === 'all' || t.category === category
  );

  const handleEquip = (titleId: string) => {
    if (!unlockedSet.has(titleId)) return;
    sound.playTitleUnlock();
    onUpdateProfile((p) => ({ ...p, equippedTitleId: titleId }));
  };

  return (
    <div className="flex flex-col gap-3.5 px-4 pb-6 pt-3">
      {/* Equipped Title Header */}
      <header className="rounded-3xl border-[3px] border-slate-800 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 p-4 text-slate-900 shadow-[0_4px_0_#1e293b]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-amber-950/75">
              Titre équipé
            </p>
            <h1 className="font-display text-2xl font-bold">
              {getEquippedTitleLabel(profile)}
            </h1>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-slate-900 bg-white/90 text-amber-600 shadow-xs">
            <Award className="h-7 w-7" />
          </div>
        </div>
        <p className="mt-1.5 text-xs font-extrabold text-amber-950/80">
          {profile.unlockedTitleIds.length} / {TITLES.length} titres débloqués
        </p>
      </header>

      {/* Category Pills */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setCategory(cat.id);
            }}
            className={`shrink-0 rounded-full border-2 px-3.5 py-1 text-xs font-black transition-all ${
              category === cat.id
                ? 'border-slate-900 bg-slate-900 text-yellow-300'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Titles List */}
      <div className="flex flex-col gap-2.5">
        {visibleTitles.map((title) => {
          const isUnlocked = unlockedSet.has(title.id);
          const isEquipped = profile.equippedTitleId === title.id;
          const label = getGenderedTitleLabel(title, profile.gender);
          const { current, target } = title.getProgress(profile);
          const pct = Math.min(100, Math.round((current / target) * 100));

          return (
            <div
              key={title.id}
              className={`rounded-3xl border-2 p-3.5 transition-all ${
                isEquipped
                  ? 'border-amber-500 bg-amber-50 shadow-[0_4px_0_#f59e0b]'
                  : isUnlocked
                    ? 'border-slate-800 bg-white shadow-[0_3px_0_#1e293b]'
                    : 'border-slate-200 bg-slate-100/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xl ${
                      isUnlocked
                        ? 'border-2 border-slate-800 bg-yellow-100'
                        : 'bg-slate-200 text-slate-400 grayscale'
                    }`}
                  >
                    {isUnlocked ? title.emoji : <Lock className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0">
                    <h2
                      className={`truncate font-display text-base font-bold ${
                        isUnlocked ? 'text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      {label}
                    </h2>
                    <p className="text-[11px] font-bold text-slate-500">
                      {title.conditionText}
                    </p>
                  </div>
                </div>

                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => handleEquip(title.id)}
                    disabled={isEquipped}
                    className={`shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-black transition-all ${
                      isEquipped
                        ? 'border-emerald-600 bg-emerald-500 text-white'
                        : 'btn-tactile border-slate-900 border-b-[3px] bg-yellow-300 text-slate-900'
                    }`}
                  >
                    {isEquipped ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                        Équipé
                      </span>
                    ) : (
                      'Équiper'
                    )}
                  </button>
                ) : (
                  <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-black text-slate-600">
                    {current}/{target}
                  </span>
                )}
              </div>

              {!isUnlocked && (
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full rounded-full bg-sky-400"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
