import React from 'react';
import { Swords, Users, BookOpen, Award } from 'lucide-react';
import type { AppScreen } from '../types/game';
import { sound } from '../services/sound';

interface BottomNavProps {
  currentScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  caughtCount: number;
  titlesCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentScreen,
  onNavigate,
  caughtCount,
  titlesCount,
}) => {
  const items: {
    screen: AppScreen;
    label: string;
    icon: React.ReactNode;
    badge?: string;
    activeColor: string;
  }[] = [
    {
      screen: 'hub',
      label: 'Arène',
      icon: <Swords className="h-5 w-5" />,
      activeColor: 'text-red-500 bg-red-50 border-red-200',
    },
    {
      screen: 'team',
      label: 'Équipe',
      icon: <Users className="h-5 w-5" />,
      activeColor: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    },
    {
      screen: 'pokedex',
      label: 'Pokédex',
      icon: <BookOpen className="h-5 w-5" />,
      badge: String(caughtCount),
      activeColor: 'text-sky-600 bg-sky-50 border-sky-200',
    },
    {
      screen: 'titles',
      label: 'Titres',
      icon: <Award className="h-5 w-5" />,
      badge: String(titlesCount),
      activeColor: 'text-amber-600 bg-amber-50 border-amber-200',
    },
  ];

  return (
    <nav className="sticky bottom-0 z-30 border-t-2 border-slate-200 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md">
      <div className="grid grid-cols-4 gap-1.5">
        {items.map((item) => {
          const isActive = currentScreen === item.screen;
          return (
            <button
              key={item.screen}
              type="button"
              onClick={() => {
                sound.playClick();
                onNavigate(item.screen);
              }}
              className={`relative flex flex-col items-center justify-center rounded-2xl border-2 py-1.5 transition-all ${
                isActive
                  ? `${item.activeColor} font-extrabold shadow-xs`
                  : 'border-transparent text-slate-500 hover:bg-slate-50'
              }`}
            >
              {item.badge && (
                <span className="absolute right-1.5 top-1 rounded-full bg-slate-800 px-1.5 py-0.2 text-[10px] font-black text-white">
                  {item.badge}
                </span>
              )}
              {item.icon}
              <span className="mt-0.5 text-[11px] leading-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
