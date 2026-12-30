import React, { useCallback, useEffect, useState } from 'react';
import type {
  AppScreen,
  BattleConfig,
  EvolutionEvent,
  Gender,
  TrainerProfile,
} from './types/game';
import {
  applyTitlesAndPersist,
  createProfile,
  getActiveProfileId,
  loadProfiles,
  saveProfiles,
  setActiveProfileId,
} from './services/storage';
import type { TitleDefinition } from './data/titles';
import { sound } from './services/sound';
import { ProfileSelectScreen } from './screens/ProfileSelectScreen';
import { HubScreen } from './screens/HubScreen';
import { BattleScreen } from './screens/BattleScreen';
import { TeamScreen } from './screens/TeamScreen';
import { PokedexScreen } from './screens/PokedexScreen';
import { TitlesScreen } from './screens/TitlesScreen';
import { BottomNav } from './components/BottomNav';
import { EvolutionModal } from './components/EvolutionModal';
import { TitleToast } from './components/TitleToast';

export const App: React.FC = () => {
  const [profiles, setProfiles] = useState<TrainerProfile[]>(() => loadProfiles());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const saved = getActiveProfileId();
    const loaded = loadProfiles();
    return saved && loaded.some((p) => p.id === saved) ? saved : null;
  });
  const [screen, setScreen] = useState<AppScreen>(() =>
    activeId ? 'hub' : 'profile-select'
  );
  const [battleConfig, setBattleConfig] = useState<BattleConfig | null>(null);
  const [battleKey, setBattleKey] = useState(0);
  const [evolutionEvent, setEvolutionEvent] = useState<EvolutionEvent | null>(
    null
  );
  const [unlockedToast, setUnlockedToast] = useState<TitleDefinition[]>([]);

  const activeProfile = profiles.find((p) => p.id === activeId) || null;

  // Sync audio preference with active profile
  useEffect(() => {
    sound.setEnabled(activeProfile ? activeProfile.soundEnabled : true);
  }, [activeProfile]);

  // Persist profiles whenever they change
  useEffect(() => {
    saveProfiles(profiles);
  }, [profiles]);

  const updateActiveProfile = useCallback(
    (updater: (p: TrainerProfile) => TrainerProfile) => {
      if (!activeId) return;
      let newlyUnlockedTitles: TitleDefinition[] = [];

      setProfiles((prev) =>
        prev.map((p) => {
          if (p.id !== activeId) return p;
          const mutated = updater(p);
          const evaluated = applyTitlesAndPersist(mutated);
          newlyUnlockedTitles = evaluated.newlyUnlocked;
          return evaluated.profile;
        })
      );

      if (newlyUnlockedTitles.length > 0) {
        sound.playTitleUnlock();
        setUnlockedToast(newlyUnlockedTitles);
      }
    },
    [activeId]
  );

  const handleSelectProfile = (id: string) => {
    setActiveId(id);
    setActiveProfileId(id);
    setScreen('hub');
  };

  const handleCreateProfile = (
    name: string,
    gender: Gender,
    starterId: number
  ) => {
    const newProfile = createProfile(name, gender, starterId);
    setProfiles((prev) => [...prev, newProfile]);
    setActiveId(newProfile.id);
    setActiveProfileId(newProfile.id);
    setScreen('hub');
  };

  const handleDeleteProfile = (id: string) => {
    setProfiles((prev) => prev.filter((p) => p.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setActiveProfileId(null);
      setScreen('profile-select');
    }
  };

  const handleSwitchProfile = () => {
    setActiveId(null);
    setActiveProfileId(null);
    setScreen('profile-select');
  };

  const handleStartBattle = (config: BattleConfig) => {
    setBattleConfig(config);
    setBattleKey((k) => k + 1);
    setScreen('battle');
  };

  const handleFinishBattle = useCallback(
    (
      updater: (p: TrainerProfile) => TrainerProfile,
      evoEvent?: EvolutionEvent | null
    ) => {
      updateActiveProfile(updater);
      if (evoEvent) {
        setEvolutionEvent(evoEvent);
      }
    },
    [updateActiveProfile]
  );

  const handleCompleteEvolution = () => {
    if (!evolutionEvent) return;
    const evo = evolutionEvent;
    updateActiveProfile((p) => {
      const nextTeam = p.team.map((m) =>
        m.uid === evo.pokemonUid ? { ...m, pokemonId: evo.toId } : m
      );
      const prevDex = p.pokedex[evo.toId];
      return {
        ...p,
        team: nextTeam,
        pokedex: {
          ...p.pokedex,
          [evo.toId]: {
            caught: true,
            caughtShiny: Boolean(prevDex?.caughtShiny || evo.isShiny),
            preferShiny: evo.isShiny ? true : prevDex?.preferShiny || false,
            seenCount: (prevDex?.seenCount || 0) + 1,
          },
        },
      };
    });
    setEvolutionEvent(null);
    setScreen('hub');
  };

  const caughtCount = activeProfile
    ? Object.values(activeProfile.pokedex).filter((e) => e.caught).length
    : 0;

  return (
    <div className="flex min-h-[100dvh] w-full justify-center bg-gradient-to-b from-sky-200 via-sky-100 to-indigo-100">
      {/* Mobile-First App Shell (full-bleed on phones, sleek 430px frame on desktop) */}
      <div className="relative flex min-h-[100dvh] w-full max-w-[440px] flex-col bg-sky-50 shadow-2xl sm:border-x-2 sm:border-slate-200">
        {activeProfile && (
          <TitleToast
            titles={unlockedToast}
            gender={activeProfile.gender}
            onDismiss={() => setUnlockedToast([])}
          />
        )}

        {screen === 'profile-select' || !activeProfile ? (
          <ProfileSelectScreen
            profiles={profiles}
            onSelectProfile={handleSelectProfile}
            onCreateProfile={handleCreateProfile}
            onDeleteProfile={handleDeleteProfile}
          />
        ) : screen === 'battle' && battleConfig ? (
          <BattleScreen
            key={battleKey}
            profile={activeProfile}
            config={battleConfig}
            onFinishBattle={handleFinishBattle}
            onExit={() => setScreen('hub')}
            onPlayAgain={handleStartBattle}
          />
        ) : (
          <>
            <main className="flex-1 overflow-y-auto">
              {screen === 'hub' && (
                <HubScreen
                  profile={activeProfile}
                  onUpdateProfile={updateActiveProfile}
                  onSwitchProfile={handleSwitchProfile}
                  onStartBattle={handleStartBattle}
                />
              )}
              {screen === 'team' && (
                <TeamScreen
                  profile={activeProfile}
                  onUpdateProfile={updateActiveProfile}
                />
              )}
              {screen === 'pokedex' && (
                <PokedexScreen
                  profile={activeProfile}
                  onUpdateProfile={updateActiveProfile}
                />
              )}
              {screen === 'titles' && (
                <TitlesScreen
                  profile={activeProfile}
                  onUpdateProfile={updateActiveProfile}
                />
              )}
            </main>

            <BottomNav
              currentScreen={screen}
              onNavigate={setScreen}
              caughtCount={caughtCount}
              titlesCount={activeProfile.unlockedTitleIds.length}
            />
          </>
        )}

        {evolutionEvent && (
          <EvolutionModal
            event={evolutionEvent}
            onComplete={handleCompleteEvolution}
          />
        )}
      </div>
    </div>
  );
};

export default App;
