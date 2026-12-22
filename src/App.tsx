import React, { useEffect, useState } from 'react';
import { ActId, StageKey, WorldId } from './types/game';
import { WORLD_MAP } from './content/curriculum';
import { useGameStore } from './store/gameStore';
import { AppView, TopBar } from './components/TopBar';
import { SkillTreeMap } from './components/SkillTreeMap';
import { WorldView } from './components/WorldView';
import { CheatCodexView } from './components/CheatCodexView';
import { BlitzArcadeView } from './components/BlitzArcadeView';
import { InterviewCrucibleView } from './components/InterviewCrucibleView';
import { MasteryRadarView } from './components/MasteryRadarView';
import { StoryDialogueModal } from './components/StoryDialogueModal';
import { SaveModal } from './components/SaveModal';
import { StarterTrack, WelcomeGuideModal } from './components/WelcomeGuideModal';
import { SpotlightTour } from './components/SpotlightTour';
import { Footer } from './components/Footer';
import { LegalDocType, LegalModal } from './components/LegalModal';
import { BlitzChallenge, parseBlitzChallengeParams } from './lib/dailySeed';

export const App: React.FC = () => {
  const {
    xp,
    seenStoryActs = [],
    onboardingDismissed,
    markStoryActSeen,
    dismissOnboarding,
    completeSpotlightTour,
  } = useGameStore();

  const [blitzChallenge, setBlitzChallenge] = useState<BlitzChallenge | null>(() =>
    typeof window !== 'undefined' ? parseBlitzChallengeParams(window.location.search) : null
  );
  const [view, setView] = useState<AppView>(() => (blitzChallenge ? 'blitz' : 'map'));
  const [selectedWorldId, setSelectedWorldId] = useState<WorldId>('basics-forge');
  const [initialStage, setInitialStage] = useState<StageKey | undefined>(undefined);
  const [bossSkipMode, setBossSkipMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [storyAct, setStoryAct] = useState<ActId | null>(null);
  const [guideOpen, setGuideOpen] = useState<boolean>(
    () => !blitzChallenge && xp === 0 && !onboardingDismissed
  );
  const [tourActive, setTourActive] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [view, selectedWorldId]);

  const handleSelectWorld = (
    worldId: WorldId,
    opts?: { initialStage?: StageKey; bossSkip?: boolean }
  ) => {
    const target = WORLD_MAP[worldId];
    setSelectedWorldId(worldId);
    setInitialStage(opts?.initialStage);
    setBossSkipMode(Boolean(opts?.bossSkip));
    setView('world');
    if (target && !seenStoryActs.includes(target.act)) {
      setStoryAct(target.act);
      markStoryActSeen(target.act);
    }
  };

  const handleOpenStory = (act: ActId) => {
    setStoryAct(act);
    markStoryActSeen(act);
  };

  const handleCloseGuide = () => {
    dismissOnboarding();
    setGuideOpen(false);
  };

  const handleStartTrack = (track: StarterTrack) => {
    dismissOnboarding(track);
    setGuideOpen(false);
    if (track === 'beginner') {
      handleSelectWorld('basics-forge', { initialStage: 'stage1' });
    } else if (track === 'patterns') {
      handleSelectWorld('arrays-hashing', { initialStage: 'stage1' });
    } else {
      setView('interview');
    }
  };

  const handleStartTour = () => {
    dismissOnboarding();
    setGuideOpen(false);
    setView('map');
    window.setTimeout(() => setTourActive(true), 120);
  };

  const handleFinishTour = () => {
    completeSpotlightTour();
    setTourActive(false);
  };

  const activeWorld = WORLD_MAP[selectedWorldId];

  return (
    <div className="min-h-screen arcane-grid-bg text-slate-100 flex flex-col">
      <TopBar
        activeView={view}
        onNavigate={(next) => setView(next)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenGuide={() => setGuideOpen(true)}
      />

      <main className="flex-1 pb-20 md:pb-0">
        {view === 'map' && (
          <SkillTreeMap
            onSelectWorld={handleSelectWorld}
            onOpenCodex={() => setView('codex')}
            onOpenBlitz={() => setView('blitz')}
            onOpenInterview={() => setView('interview')}
            onOpenRadar={() => setView('radar')}
            onOpenStory={handleOpenStory}
            onOpenGuide={() => setGuideOpen(true)}
            onStartTour={handleStartTour}
          />
        )}

        {view === 'blitz' && (
          <BlitzArcadeView
            initialChallenge={blitzChallenge}
            onClearChallenge={() => {
              setBlitzChallenge(null);
              if (typeof window !== 'undefined' && window.location.search) {
                window.history.replaceState({}, '', window.location.pathname);
              }
            }}
          />
        )}

        {view === 'interview' && <InterviewCrucibleView />}

        {view === 'radar' && (
          <MasteryRadarView
            onJumpToWorld={(wid) => handleSelectWorld(wid)}
            onJumpToBlitz={() => setView('blitz')}
            onJumpToInterview={() => setView('interview')}
          />
        )}

        {view === 'world' && activeWorld && (
          <WorldView
            world={activeWorld}
            initialStage={initialStage}
            bossSkipMode={bossSkipMode}
            onBackToMap={() => setView('map')}
            onSelectWorld={(wid) => handleSelectWorld(wid)}
            onOpenCodex={() => setView('codex')}
          />
        )}

        {view === 'codex' && <CheatCodexView />}
      </main>

      <Footer
        onOpenGuide={() => setGuideOpen(true)}
        onOpenCodex={() => setView('codex')}
        onOpenLegal={(doc) => setLegalDoc(doc)}
      />

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />

      <StoryDialogueModal act={storyAct} onClose={() => setStoryAct(null)} />

      <WelcomeGuideModal
        open={guideOpen}
        onClose={handleCloseGuide}
        onStartTrack={handleStartTrack}
        onStartTour={handleStartTour}
      />

      <SpotlightTour active={tourActive} onFinish={handleFinishTour} />

      <SaveModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onRestored={() => setView('map')}
        onReset={() => {
          setView('map');
          setGuideOpen(true);
        }}
      />
    </div>
  );
};

export default App;
