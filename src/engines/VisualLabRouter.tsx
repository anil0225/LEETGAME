import React, { useEffect, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { VisualPuzzleConfig, VisualSyncState } from '../types/game';
import { LinearRailEngine } from './LinearRailEngine';
import { ContainerTrayEngine } from './ContainerTrayEngine';
import { NodeBoardEngine } from './NodeBoardEngine';
import { GraphGridEngine } from './GraphGridEngine';
import { DecisionTreeEngine } from './DecisionTreeEngine';
import { DPTableEngine } from './DPTableEngine';
import { generateProceduralPuzzle } from './proceduralDrills';
import { VisualLab3DStage } from '../components/three/VisualLab3DStage';

interface Props {
  config: VisualPuzzleConfig;
  soundEnabled: boolean;
  onComplete: () => void;
}

export const VisualLabRouter: React.FC<Props> = ({ config, soundEnabled, onComplete }) => {
  const [activeConfig, setActiveConfig] = useState<VisualPuzzleConfig>(config);
  const [drillCount, setDrillCount] = useState(0);
  const [solved3D, setSolved3D] = useState(false);
  const [syncState, setSyncState] = useState<VisualSyncState | undefined>(undefined);

  useEffect(() => {
    setActiveConfig(config);
    setDrillCount(0);
    setSolved3D(false);
    setSyncState(undefined);
  }, [config]);

  const supportsProcedural =
    activeConfig.engine === 'linear-rail' ||
    activeConfig.engine === 'container-tray' ||
    activeConfig.engine === 'decision-tree' ||
    (activeConfig.engine === 'dp-table' && activeConfig.mode === 'dp-1d-robber');

  const handleNewDrill = () => {
    setActiveConfig(generateProceduralPuzzle(config));
    setDrillCount((c) => c + 1);
    setSolved3D(false);
    setSyncState(undefined);
  };

  const handleLabComplete = () => {
    setSolved3D(true);
    onComplete();
  };

  return (
    <div className="space-y-4">
      <VisualLab3DStage config={activeConfig} solved={solved3D} syncState={syncState} />

      {supportsProcedural && (
        <div className="flex items-center justify-end">
          <button
            onClick={handleNewDrill}
            className="flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 transition cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5" />
            New Randomized Drill {drillCount > 0 ? `(#${drillCount + 1})` : ''}
          </button>
        </div>
      )}

      {activeConfig.engine === 'linear-rail' && (
        <LinearRailEngine
          config={activeConfig}
          soundEnabled={soundEnabled}
          onComplete={handleLabComplete}
          onSyncChange={setSyncState}
        />
      )}
      {activeConfig.engine === 'container-tray' && (
        <ContainerTrayEngine config={activeConfig} soundEnabled={soundEnabled} onComplete={handleLabComplete} />
      )}
      {activeConfig.engine === 'node-board' && (
        <NodeBoardEngine config={activeConfig} soundEnabled={soundEnabled} onComplete={handleLabComplete} />
      )}
      {activeConfig.engine === 'graph-grid' && (
        <GraphGridEngine config={activeConfig} soundEnabled={soundEnabled} onComplete={handleLabComplete} />
      )}
      {activeConfig.engine === 'decision-tree' && (
        <DecisionTreeEngine config={activeConfig} soundEnabled={soundEnabled} onComplete={handleLabComplete} />
      )}
      {activeConfig.engine === 'dp-table' && (
        <DPTableEngine
          config={activeConfig}
          soundEnabled={soundEnabled}
          onComplete={handleLabComplete}
          onSyncChange={setSyncState}
        />
      )}
    </div>
  );
};
