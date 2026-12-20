---
type: "query"
date: "2026-12-20T21:34:27.448036+00:00"
question: "Explain how the different components tie up"
contributor: "graphify"
outcome: "useful"
source_nodes: ["App()", "useGameStore", "WorldView()", "BossArena()", "VisualLabRouter()", "createArcanePipeline()", "runBossCode()"]
---

# Q: Explain how the different components tie up

## Answer

Expanded from original query via vocab: [app, store, world, boss, arena, visual, lab, router, pipeline, runner, worker]. App() (src/App.tsx:L17) acts as the top-level view switcher mounting TopBar, 6 views (SkillTreeMap, WorldView, BlitzArcadeView, InterviewCrucibleView, MasteryRadarView, CheatCodexView), and 4 modals/overlays (WelcomeGuideModal, SpotlightTour, StoryDialogueModal, SaveModal). useGameStore (src/store/gameStore.ts:L130) is the central Zustand state hub called by 14 UI and 3D components across 5 communities. WorldView() orchestrates the 3-stage loop (VisualLabRouter -> 6 visual engines + VisualLab3DStage; Stage2Loadout; BossArena -> Boss3DStage + CodeEditor + ComplexityChart + runBossCode -> jsWorker/pyWorker + detectCodeNuances). All 4 Three.js scenes share createArcanePipeline() (src/components/three/arcanePipeline.ts:L23) and arcaneSculptures.ts.

## Outcome

- Signal: useful

## Source Nodes

- App()
- useGameStore
- WorldView()
- BossArena()
- VisualLabRouter()
- createArcanePipeline()
- runBossCode()