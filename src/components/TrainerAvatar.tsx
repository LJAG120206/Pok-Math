import React from 'react';
import type { Gender } from '../types/game';

interface TrainerAvatarProps {
  gender: Gender;
  size?: number;
  className?: string;
}

export const TrainerAvatar: React.FC<TrainerAvatarProps> = ({
  gender,
  size = 56,
  className = '',
}) => {
  const isGirl = gender === 'girl';

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-slate-800 shadow-md ${
        isGirl
          ? 'bg-gradient-to-br from-pink-200 via-rose-100 to-amber-100'
          : 'bg-gradient-to-br from-sky-200 via-blue-100 to-cyan-100'
      } ${className}`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        {/* Shoulders / Jacket */}
        <path
          d="M16 100 C18 74 34 68 50 68 C66 68 82 74 84 100 Z"
          fill={isGirl ? '#ec4899' : '#2563eb'}
          stroke="#1e293b"
          strokeWidth="3.5"
        />
        {/* Shirt collar */}
        <path
          d="M38 70 L50 84 L62 70 Z"
          fill="#ffffff"
          stroke="#1e293b"
          strokeWidth="2.5"
        />

        {/* Hair back for Girl */}
        {isGirl && (
          <>
            <circle cx="24" cy="54" r="14" fill="#92400e" stroke="#1e293b" strokeWidth="3" />
            <circle cx="76" cy="54" r="14" fill="#92400e" stroke="#1e293b" strokeWidth="3" />
            <path
              d="M25 48 C22 72 28 78 32 76 L68 76 C72 78 78 72 75 48 Z"
              fill="#92400e"
              stroke="#1e293b"
              strokeWidth="3"
            />
          </>
        )}

        {/* Face */}
        <circle
          cx="50"
          cy="50"
          r="22"
          fill="#fde6c4"
          stroke="#1e293b"
          strokeWidth="3.5"
        />

        {/* Hair bangs */}
        {isGirl ? (
          <path
            d="M28 43 C32 32 42 30 50 32 C58 30 68 32 72 43 C64 38 56 38 50 41 C44 38 36 38 28 43 Z"
            fill="#92400e"
            stroke="#1e293b"
            strokeWidth="2.5"
          />
        ) : (
          <path
            d="M28 43 C30 34 38 31 44 36 L49 32 L54 37 L61 32 C67 34 71 39 72 44 C64 38 36 38 28 43 Z"
            fill="#1e293b"
          />
        )}

        {/* Trainer Cap */}
        <path
          d="M24 37 C25 18 37 12 50 12 C63 12 75 18 76 37 Z"
          fill={isGirl ? '#f43f5e' : '#ef4444'}
          stroke="#1e293b"
          strokeWidth="3.5"
        />
        {/* White front panel on cap */}
        <path
          d="M36 36 C37 21 43 16 50 16 C57 16 63 21 64 36 Z"
          fill="#ffffff"
        />
        {/* Cap Emblem */}
        <circle
          cx="50"
          cy="26"
          r="5"
          fill={isGirl ? '#facc15' : '#38bdf8'}
          stroke="#1e293b"
          strokeWidth="2"
        />
        {/* Cap Brim */}
        <path
          d="M20 37 Q50 30 82 37 Q80 42 50 39 Q22 42 20 37 Z"
          fill={isGirl ? '#be123c' : '#b91c1c'}
          stroke="#1e293b"
          strokeWidth="3"
        />

        {/* Eyes */}
        <ellipse cx="41" cy="51" rx="3.4" ry="4.4" fill="#1e293b" />
        <ellipse cx="59" cy="51" rx="3.4" ry="4.4" fill="#1e293b" />
        <circle cx="42.2" cy="49.5" r="1.4" fill="#ffffff" />
        <circle cx="60.2" cy="49.5" r="1.4" fill="#ffffff" />

        {/* Rosy Cheeks */}
        <ellipse cx="34" cy="56" rx="3.8" ry="2.2" fill="#fda4af" opacity="0.8" />
        <ellipse cx="66" cy="56" rx="3.8" ry="2.2" fill="#fda4af" opacity="0.8" />

        {/* Happy Smile */}
        <path
          d="M43 59 Q50 66 57 59"
          fill="none"
          stroke="#1e293b"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
