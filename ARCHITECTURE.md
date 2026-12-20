# LEETGAME — System Architecture & Knowledge Graph Notes

This document maps how LeetGame's UI views, Zustand state spine, 6 interactive visual puzzle engines, 4 Three.js WebGL scenes, sandboxed Python/JavaScript runners, and curriculum data connect. All architectural relationships and metrics below are grounded in the repository's **Graphify Knowledge Graph** ([`graphify-out/GRAPH_REPORT.md`](./graphify-out/GRAPH_REPORT.md) · [`graphify-out/graph.json`](./graphify-out/graph.json)).

---

## 1. High-Level Component & State Architecture

`App()` (`src/App.tsx`) acts as the top-level view router and overlay manager, while `useGameStore` (`src/store/gameStore.ts`) is the central persisted Zustand hub (**32 graph edges**, consumed directly by **14 UI and 3D components**).

```mermaid
flowchart TD
    App["App() — src/App.tsx"] --> TopBar["TopBar() — Desktop Nav + Mobile Bottom Bar"]
    App --> Overlays["Global Overlays\nWelcomeGuideModal • SpotlightTour\nStoryDialogueModal • SaveModal"]
    App --> Map["SkillTreeMap()"]
    App --> World["WorldView()"]
    App --> Blitz["BlitzArcadeView()"]
    App --> Interview["InterviewCrucibleView()"]
    App --> Radar["MasteryRadarView()"]
    App --> Codex["CheatCodexView()"]

    Map --> Citadel3D["Citadel3DMap() (3D Overworld)"]
    World --> LabRouter["VisualLabRouter() (Stage 1)"]
    World --> Stage2["Stage2Loadout() (Stage 2)"]
    World --> Boss["BossArena() (Stage 3)"]

    LabRouter --> Engines["6 Visual Engines\nLinearRail • ContainerTray • NodeBoard\nGraphGrid • DecisionTree • DPTable"]
    LabRouter --> Lab3D["VisualLab3DStage() (3D Hologram)"]

    Boss --> Boss3D["Boss3DStage() (Hero vs Boss 3D)"]
    Boss --> Editor["CodeEditor() (CodeMirror 6)"]
    Boss --> Chart["ComplexityChart() (Big-O Profiler)"]
    Boss --> Runner["runBossCode() — src/runners/codeRunner.ts"]
    Interview --> Runner

    Runner --> Workers["Sandboxed Workers\njsWorker • pyWorker • comparator • scaleGenerators"]
    Runner --> Nuance["detectCodeNuances() — src/lib/nuanceDetector.ts"]

    Citadel3D & Boss3D & Lab3D & Blitz --> ThreeCore["Shared 3D Core\ncreateArcanePipeline() + arcaneSculptures.ts"]

    Store["useGameStore (Zustand + localStorage)"] -.-> App & TopBar & Map & World & Boss & Blitz & Interview & Radar & Codex & Citadel3D & Boss3D & Lab3D
```

---

## 2. Boss Code Execution & 3D Feedback Loop

Every code strike from `BossArena` or `InterviewCrucibleView` runs 100% locally in isolated browser workers (Pyodide WASM for Python 3, Web Worker for JavaScript), evaluates all **3 Shields** (*Correctness → Edge Cases → Scale/Big-O*), detects language pitfalls, and drives live 3D shield-shatter animations.

```mermaid
sequenceDiagram
    actor Player
    participant Arena as BossArena / InterviewCrucible
    participant Runner as codeRunner.ts
    participant Worker as jsWorker / pyWorker (WASM)
    participant Nuance as nuanceDetector.ts
    participant Store as useGameStore (Zustand)
    participant Stage3D as Boss3DStage (Three.js)

    Player->>Arena: Strike Boss (Cmd/Ctrl+Enter)
    Arena->>Stage3D: running = true (Arcane bolts + lightning arc)
    Arena->>Runner: runBossCode(code, lang, boss)
    Runner->>Nuance: detectCodeNuances(code, lang)
    Runner->>Worker: Execute Shield I, II & III (scaleGenerators + comparator)
    Worker-->>Runner: Shield results + complexityProfile samples
    Runner-->>Arena: BossRunResult (shields, stdout, detectedNuanceIds)
    Arena->>Store: discoverNuances() + recordPatternTelemetry() + markStage3Victory()
    Arena->>Stage3D: Update shieldStates & slain flag (Fresnel dome shatter + shards)
    Stage3D-->>Player: Visual shatter, camera shake & Boss dialogue
```

---

## 3. Shared 3D Arcane Circuitry Pipeline

All four 3D scenes share a unified Three.js rendering pipeline and procedural sculptor library to keep visual language consistent and GPU overhead tunable via the top-bar **`3D: ULTRA / LITE`** toggle.

```mermaid
flowchart LR
    StoreFX["useGameStore.fxQuality\n(ultra | lite)"] --> Pipe["createArcanePipeline()\nsrc/components/three/arcanePipeline.ts"]
    Pipe --> Tone["ACESFilmicToneMapping +\nRoomEnvironment PMREM Reflections"]
    Pipe --> Bloom["UnrealBloomPass (ULTRA)\nor Direct Render (LITE)"]
    Pipe --> Fresnel["createFresnelShieldMaterial()\nCustom GLSL Hex Shield Shader"]

    Sculpt["arcaneSculptures.ts\nRunesmith Hero • Bit Familiar\n6 Boss Archetypes • Monuments • Drones"] --> Boss3D["Boss3DStage.tsx"]
    Sculpt --> Citadel["Citadel3DMap.tsx"]
    Sculpt --> Lab3D["VisualLab3DStage.tsx"]
    Sculpt --> Blitz["BlitzArcadeView.tsx"]

    Tone & Bloom & Fresnel --> Boss3D & Citadel & Lab3D & Blitz
```

---

## 4. Module Directory Map

| Layer | Location | Responsibility |
| --- | --- | --- |
| **App Shell & Onboarding** | `src/App.tsx`, `src/components/TopBar.tsx`, `src/components/WelcomeGuideModal.tsx`, `src/components/SpotlightTour.tsx`, `src/components/SaveModal.tsx`, `src/components/StoryDialogueModal.tsx` | View routing, responsive desktop header + mobile bottom tab bar, auto-welcome track picker, 5-step live Spotlight Tour, and JSON save/upload/reset. |
| **Central State & Persistence** | `src/store/gameStore.ts`, `src/types/game.ts`, `src/lib/rust.ts` | Persisted Zustand store (`localStorage` key `leetgame-save-v1`), XP/stars/streaks, FSRS rust stability decay, pattern telemetry, Tier-4 Re-Forge gate, and onboarding/FX settings. |
| **Curriculum & Story Data** | `src/content/curriculum.ts`, `act0AndAct1.ts`, `act2.ts`, `act3AndAct4.ts`, `fogGauntlets.ts`, `bountyBossesAct1.ts`, `bountyBossesAct2To4.ts`, `syntaxAndNuances.ts`, `storyCampaign.ts` | 5 Acts, 21 Worlds/Gauntlets, **44 dual-language (Python + JS) Bosses & Bounties**, 4-tier Oracle hints, Pattern Grimoire cards, and Act lore/dialogues. |
| **Interactive Visual Labs** | `src/engines/VisualLabRouter.tsx`, `LinearRailEngine.tsx`, `ContainerTrayEngine.tsx`, `NodeBoardEngine.tsx`, `GraphGridEngine.tsx`, `DecisionTreeEngine.tsx`, `DPTableEngine.tsx`, `proceduralDrills.ts` | Stage 1 visual intuition puzzles synced with `VisualLab3DStage.tsx`. |
| **3D WebGL Engine** | `src/components/three/arcanePipeline.ts`, `arcaneSculptures.ts`, `Boss3DStage.tsx`, `Citadel3DMap.tsx`, `VisualLab3DStage.tsx` | Shared Bloom/PMREM/Fresnel GLSL pipeline, procedural articulated Hero/Bit/Boss/Monument rigs, and mobile-responsive touch camera controls. |
| **Sandboxed Runners & Profiling** | `src/runners/codeRunner.ts`, `jsWorker.ts`, `pyWorker.ts`, `comparator.ts`, `scaleGenerators.ts`, `complexityClassifier.ts` | Isolated JavaScript & Pyodide WASM execution, deterministic Shield III scale generators, Custom Testcase Auto-Oracle, and empirical Big-O scaling classifier. |
| **Mastery & Utility Libraries** | `src/lib/audio.ts`, `nuanceDetector.ts`, `cheatSheetExport.ts` | Synthesized Web Audio SFX (`sfx`), regex-based Python/JS pitfall detection, and 1-click Markdown Cheat Codex export. |
| **Automated Verification** | `src/tests/curriculum.test.ts` | 95 Vitest unit & integration tests executing all 44 Python + JS reference solutions across Shields I, II, and III, plus profiler, auto-oracle, Re-Forge gate, and v1→v2 save import checks. |

---

## 5. Graphify Knowledge Graph Notes

This repository includes a persistent **Graphify** knowledge graph generated over all **70 corpus files** (57 code files, 2 docs, 11 bespoke art assets; ~94,741 words).

### Graph Snapshot (`graphify-out/`)
- **Artifacts**:
  - [`graphify-out/graph.html`](./graphify-out/graph.html) — Interactive browser visualization of all nodes and communities.
  - [`graphify-out/GRAPH_REPORT.md`](./graphify-out/GRAPH_REPORT.md) — Full audit report (God Nodes, Surprising Connections, Communities, Knowledge Gaps).
  - [`graphify-out/graph.json`](./graphify-out/graph.json) — Machine-queryable GraphRAG JSON (523 nodes, 1,191 edges, 14 communities, **0 import cycles**).
  - [`graphify-out/memory/`](./graphify-out/memory/) — Saved architectural query insights for future agent sessions.
- **Top God Nodes (Core Abstractions)**:
  1. `useGameStore` (32 edges) — Central Zustand state spine
  2. `react` (29 edges) — UI component foundation
  3. `lucide-react` (26 edges) — Iconography across all views
  4. `App()` (20 edges) — Top-level shell and modal orchestrator
  5. `neonCoreMat()` (17 edges) — Shared glowing Three.js emissive material
  6. `sfx` (17 edges) — Synthesized Web Audio feedback bus
  7. `WorldDefinition` (16 edges) & `WorldId` (15 edges) — Core domain model types
  8. `BossArena()` (14 edges) — Main coding combat screen

### Detected Communities (14)

| ID | Community Name | Nodes | Cohesion |
| --: | --- | --: | --: |
| 0 | Curriculum, Store & Mastery Views | 55 | 0.06 |
| 1 | CodeMirror & Package Dependencies | 55 | 0.05 |
| 2 | Interactive Visual Lab Engines | 34 | 0.06 |
| 3 | Boss Arena & Code Runner | 35 | 0.07 |
| 4 | Skill Tree & Stage 2 Loadout | 27 | 0.10 |
| 5 | Three.js 3D Pipeline & Blitz | 30 | 0.12 |
| 6 | App Shell, Navigation & Onboarding | 24 | 0.08 |
| 7 | GitHub Pages CI/CD Workflow | 31 | 0.07 |
| 8 | Act 0–III Biome Art | 28 | 0.08 |
| 9 | Sandboxed JS/Python Workers & Profiler | 18 | 0.20 |
| 10 | Fog Gauntlet Boss Emblems | 19 | 0.09 |
| 11 | TypeScript Compiler Configuration | 18 | 0.11 |
| 12 | Singularity & Companion Portraits | 15 | 0.12 |
| 13 | Project Documentation & HTML Entry | 16 | 0.14 |

### Graph Health & Maintenance Commands
- **Integrity Check**: `0` import cycles; `0` missing-endpoint edges; minor expected multi-import edge collapsing (`53` collapsed pairs, mostly repeated `imports_from` statements into `three` and GitHub Actions step keys).
- **Query the graph** (uses `graphify-out/graph.json` without scanning raw files):
  ```bash
  /graphify query "How does BossArena connect to pyWorker and Boss3DStage?"
  /graphify path "App()" "evaluateJavaScriptBoss()"
  /graphify explain "useGameStore"
  ```
- **Update incrementally after code changes**:
  ```bash
  /graphify . --update
  ```
- **Git hygiene**: Machine-local files (`graphify-out/.graphify_*` and `graphify-out/cache/`) are gitignored, while portable graph outputs (`GRAPH_REPORT.md`, `graph.json`, `graph.html`, `manifest.json`, `cost.json`, `memory/`) are committed for shared navigation.
