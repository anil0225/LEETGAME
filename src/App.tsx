import React, { useState } from 'react';
import { StageKey, WorldId } from './types/game';
import { WORLD_MAP } from './content/curriculum';
import { AppView, TopBar } from './components/TopBar';
import { SkillTreeMap } from './components/SkillTreeMap';
import { WorldView } from './components/WorldView';
import { CheatCodexView } from './components/CheatCodexView';
import { BlitzArcadeView } from './components/BlitzArcadeView';
import { SaveModal } from './components/SaveModal';

export const App: React.FC = () => {
  const [view, setView] = useState<AppView>('map');
  const [selectedWorldId, setSelectedWorldId] = useState<WorldId>('basics-forge');
  const [initialStage, setInitialStage] = useState<StageKey | undefined>(undefined);
  const [bossSkipMode, setBossSkipMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleSelectWorld = (
    worldId: WorldId,
    opts?: { initialStage?: StageKey; bossSkip?: boolean }
  ) => {
    setSelectedWorldId(worldId);
    setInitialStage(opts?.initialStage);
    setBossSkipMode(Boolean(opts?.bossSkip));
    setView('world');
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
          />
        )}

        {view === 'blitz' && <BlitzArcadeView />}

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
