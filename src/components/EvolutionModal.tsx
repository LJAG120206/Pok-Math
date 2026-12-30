import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Check } from 'lucide-react';
import type { EvolutionEvent, PokemonCacheEntry } from '../types/game';
import { buildFallbackPokemon, getPokemonData } from '../services/pokeapi';
import { sound } from '../services/sound';

interface EvolutionModalProps {
  event: EvolutionEvent;
  onComplete: () => void;
}

type EvoPhase = 'intro' | 'morphing' | 'flash' | 'reveal';

const SPARK_POSITIONS = [
  { x: -110, y: -90, delay: 0 },
  { x: 115, y: -85, delay: 0.08 },
  { x: -125, y: 10, delay: 0.14 },
  { x: 125, y: 20, delay: 0.05 },
  { x: -85, y: 100, delay: 0.12 },
  { x: 95, y: 95, delay: 0.18 },
  { x: 0, y: -125, delay: 0.1 },
  { x: 0, y: 120, delay: 0.15 },
];

export const EvolutionModal: React.FC<EvolutionModalProps> = ({
  event,
  onComplete,
}) => {
  const [fromData, setFromData] = useState<PokemonCacheEntry>(() =>
    buildFallbackPokemon(event.fromId)
  );
  const [toData, setToData] = useState<PokemonCacheEntry>(() =>
    buildFallbackPokemon(event.toId)
  );
  const [phase, setPhase] = useState<EvoPhase>('intro');
  const [showNewSilhouette, setShowNewSilhouette] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      getPokemonData(event.fromId),
      getPokemonData(event.toId),
    ]).then(([f, t]) => {
      if (!active) return;
      setFromData(f);
      setToData(t);
    });
    return () => {
      active = false;
    };
  }, [event.fromId, event.toId]);

  useEffect(() => {
    let cancelled = false;
    const timeouts: number[] = [];

    // Phase 1: Intro (1.2s)
    const t1 = window.setTimeout(() => {
      if (cancelled) return;
      setPhase('morphing');

      // Phase 2: Accelerating silhouette alternation
      const intervals = [340, 290, 250, 210, 175, 145, 120, 100, 85, 75, 65, 60, 55, 55];
      let elapsed = 0;

      intervals.forEach((ms, idx) => {
        elapsed += ms;
        const tid = window.setTimeout(() => {
          if (cancelled) return;
          setShowNewSilhouette(idx % 2 === 1);
          sound.playEvolutionTick(idx);
        }, elapsed);
        timeouts.push(tid);
      });

      // Phase 3: Bright flash
      const flashTid = window.setTimeout(() => {
        if (cancelled) return;
        setPhase('flash');
        sound.playEvolutionComplete();
      }, elapsed + 100);
      timeouts.push(flashTid);

      // Phase 4: Reveal evolved Pokémon
      const revealTid = window.setTimeout(() => {
        if (cancelled) return;
        setPhase('reveal');
      }, elapsed + 520);
      timeouts.push(revealTid);
    }, 1200);

    timeouts.push(t1);

    return () => {
      cancelled = true;
      timeouts.forEach(clearTimeout);
    };
  }, []);

  const fromSprite = event.isShiny ? fromData.spriteShiny : fromData.spriteDefault;
  const toSprite = event.isShiny ? toData.spriteShiny : toData.spriteDefault;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-indigo-950 via-sky-900 to-cyan-800 px-5 py-8 text-white"
    >
      {/* Radiant animated background rays */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 16, ease: 'linear' }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(250,204,21,0.45) 0deg 14deg, transparent 14deg 30deg)',
        }}
      />

      {/* Top Banner */}
      <div className="relative z-10 text-center">
        <motion.div
          key={phase === 'reveal' ? 'done' : 'evolving'}
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="inline-flex items-center gap-2 rounded-full border-2 border-yellow-300 bg-yellow-400/20 px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-yellow-200 backdrop-blur-xs"
        >
          <Sparkles className="h-4 w-4 text-yellow-300" />
          {phase === 'reveal' ? 'Évolution réussie !' : 'Évolution en cours !'}
        </motion.div>

        <motion.h2
          key={`title-${phase}`}
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="comic-text mt-3 text-3xl text-yellow-300"
        >
          {phase === 'reveal' ? 'FÉLICITATIONS !' : `QUOI ? ${fromData.nameFr.toUpperCase()} ÉVOLUE !`}
        </motion.h2>
      </div>

      {/* Center Stage */}
      <div className="relative z-10 flex h-72 w-72 items-center justify-center">
        {/* Pulsing energy ring */}
        <motion.div
          animate={
            phase === 'morphing'
              ? { scale: [0.85, 1.35, 0.9], opacity: [0.4, 0.95, 0.5] }
              : { scale: [1, 1.15, 1], opacity: [0.35, 0.65, 0.35] }
          }
          transition={{
            repeat: Infinity,
            duration: phase === 'morphing' ? 0.55 : 2,
          }}
          className="absolute h-56 w-56 rounded-full bg-radial from-white/70 via-sky-300/30 to-transparent blur-md"
        />

        {/* Intro / Morphing white silhouette */}
        {phase !== 'reveal' && (
          <motion.img
            src={showNewSilhouette ? toSprite : fromSprite}
            alt="Évolution"
            animate={
              phase === 'morphing'
                ? {
                    scale: showNewSilhouette ? [0.85, 1.18] : [1.12, 0.88],
                  }
                : { scale: [1, 1.07, 1] }
            }
            transition={{ duration: 0.14 }}
            className="relative z-10 h-56 w-56 object-contain drop-shadow-[0_0_28px_rgba(255,255,255,0.95)]"
            style={{
              filter:
                phase === 'intro'
                  ? 'drop-shadow(0 0 18px rgba(255,255,255,0.8))'
                  : 'brightness(0) invert(1) drop-shadow(0 0 24px rgba(255,255,255,1))',
            }}
          />
        )}

        {/* Reveal new evolved Pokémon */}
        {phase === 'reveal' && (
          <>
            <motion.img
              src={toSprite}
              alt={toData.nameFr}
              initial={{ scale: 0.3, opacity: 0, rotate: -10 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 14 }}
              className="relative z-10 h-60 w-60 object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]"
            />
            {SPARK_POSITIONS.map((s, idx) => (
              <motion.div
                key={idx}
                initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                animate={{
                  x: s.x,
                  y: s.y,
                  scale: [0, 1.4, 0],
                  opacity: [1, 1, 0],
                }}
                transition={{
                  duration: 1.1,
                  delay: s.delay,
                  repeat: Infinity,
                  repeatDelay: 0.6,
                }}
                className="pointer-events-none absolute text-2xl"
              >
                {event.isShiny ? '✨' : '⭐'}
              </motion.div>
            ))}
          </>
        )}
      </div>

      {/* Bottom Message + Button */}
      <div className="relative z-10 w-full max-w-[380px] text-center">
        {phase === 'reveal' ? (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="space-y-4"
          >
            <div className="rounded-3xl border-2 border-white/30 bg-white/15 px-5 py-4 backdrop-blur-md">
              <p className="font-display text-lg font-bold text-white">
                Ton <span className="text-sky-200">{fromData.nameFr}</span> a évolué en{' '}
                <span className="text-yellow-300">{toData.nameFr}</span> !
              </p>
              {event.isShiny && (
                <p className="mt-1 text-xs font-extrabold text-amber-300">
                  ✨ Forme Chromatique (Shiny) conservée !
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onComplete();
              }}
              className="btn-tactile flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-900 border-b-[5px] bg-yellow-400 py-3.5 font-display text-xl font-bold text-slate-900 shadow-lg hover:bg-yellow-300"
            >
              <Check className="h-6 w-6 stroke-[3]" />
              Trop cool ! Continuer
            </button>
          </motion.div>
        ) : (
          <p className="text-sm font-bold text-sky-100/90">
            Prépare-toi à découvrir sa nouvelle forme...
          </p>
        )}
      </div>

      {/* Fullscreen white flash overlay */}
      <AnimatePresence>
        {phase === 'flash' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-none fixed inset-0 z-50 bg-white"
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};
