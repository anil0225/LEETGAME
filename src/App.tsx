import React, { useState } from 'react';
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

export const App: React.FC = () => {
  const { seenStoryActs = [], markStoryActSeen } = useGameStore();

  const [view, setView] = useState<AppView>('map');
  const [selectedWorldId, setSelectedWorldId] = useState<WorldId>('basics-forge');
  const [initialStage, setInitialStage] = useState<StageKey | undefined>(undefined);
  const [bossSkipMode, setBossSkipMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [storyAct, setStoryAct] = useState<ActId | null>(null);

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

  const activeWorld = WORLD_MAP[selectedWorldId];

  return (
    <div className="min-h-screen arcane-grid-bg text-slate-100 flex flex-col">
      <TopBar
        activeView={view}
        onNavigate={(next) => setView(next)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1">
        {view === 'map' && (
          <SkillTreeMap
            onSelectWorld={handleSelectWorld}
            onOpenCodex={() => setView('codex')}
            onOpenBlitz={() => setView('blitz')}
            onOpenInterview={() => setView('interview')}
            onOpenRadar={() => setView('radar')}
            onOpenStory={handleOpenStory}
          />
        )}

        {view === 'blitz' && <BlitzArcadeView />}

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
            onOpenCodex={() => setView('codex')}
          />
        )}

        {view === 'codex' && <CheatCodexView />}
      </main>

      <StoryDialogueModal act={storyAct} onClose={() => setStoryAct(null)} />

      <SaveModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onRestored={() => setView('map')}
        onReset={() => setView('map')}
      />
    </div>
  );
};

export default App;
