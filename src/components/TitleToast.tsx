import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, X } from 'lucide-react';
import type { Gender } from '../types/game';
import { getGenderedTitleLabel, type TitleDefinition } from '../data/titles';

interface TitleToastProps {
  titles: TitleDefinition[];
  gender: Gender;
  onDismiss: () => void;
}

export const TitleToast: React.FC<TitleToastProps> = ({
  titles,
  gender,
  onDismiss,
}) => {
  useEffect(() => {
    if (titles.length === 0) return;
    const timer = setTimeout(onDismiss, 4500);
    return () => clearTimeout(timer);
  }, [titles, onDismiss]);

  return (
    <AnimatePresence>
      {titles.length > 0 && (
        <motion.div
          initial={{ y: -90, opacity: 0, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -90, opacity: 0, scale: 0.9 }}
          className="fixed left-1/2 top-3 z-50 w-[92%] max-w-[410px] -translate-x-1/2"
        >
          <div className="flex items-center gap-3 rounded-2xl border-2 border-amber-500 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 px-4 py-3 text-slate-900 shadow-xl">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/90 text-amber-600 shadow-xs">
              <Trophy className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-black uppercase tracking-wider text-amber-900">
                Nouveau titre débloqué !
              </p>
              <p className="truncate font-display text-base font-bold text-slate-900">
                {titles[0].emoji} {getGenderedTitleLabel(titles[0], gender)}
                {titles.length > 1 ? ` (+${titles.length - 1})` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-full p-1 text-amber-900 hover:bg-amber-200/60"
              aria-label="Fermer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
