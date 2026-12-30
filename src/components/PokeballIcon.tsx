import React from 'react';

interface PokeballIconProps {
  size?: number;
  className?: string;
  golden?: boolean;
}

export const PokeballIcon: React.FC<PokeballIconProps> = ({
  size = 28,
  className = '',
  golden = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    className={className}
    aria-hidden="true"
  >
    <circle
      cx="32"
      cy="32"
      r="28"
      fill="#ffffff"
      stroke="#1e293b"
      strokeWidth="5"
    />
    <path
      d="M4 32 A28 28 0 0 1 60 32 Z"
      fill={golden ? '#f59e0b' : '#ef4444'}
      stroke="#1e293b"
      strokeWidth="5"
    />
    <line
      x1="4"
      y1="32"
      x2="60"
      y2="32"
      stroke="#1e293b"
      strokeWidth="6"
    />
    <circle
      cx="32"
      cy="32"
      r="10"
      fill={golden ? '#fef08a' : '#ffffff'}
      stroke="#1e293b"
      strokeWidth="5"
    />
    <circle cx="32" cy="32" r="4" fill={golden ? '#eab308' : '#e2e8f0'} />
  </svg>
);
