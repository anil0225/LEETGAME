# LEETGAME — Arcane Circuitry DSA RPG

A 3D-animated, local-first, mobile-compliant gamified RPG for mastering Data Structures & Algorithms — from Act 0 Foundations through all 16 core LeetCode pattern Worlds, 4 Blind Fog-of-War Gauntlets, 23 Bonus Bounties (**44 dual-language Python 3 + JavaScript bosses**), Timed Mock Interviews, and 60s Pattern Blitz 3D.

Live site: **https://anil0225.github.io/LEETGAME/**

## Highlights
- **Articulated 3D Arcane Constructs & Bloom Pipeline**: Procedural Three.js Runesmith Hero (5 evolving skins), orbiting Bit Familiar, 6 distinct Boss archetypes wrapped in translucent GLSL Fresnel hex energy domes, `UnrealBloomPass` + `RoomEnvironment` PMREM reflections, drag-to-inspect orbit camera, and a persistent **`3D: ULTRA / LITE`** toggle.
- **3-Stage Mastery per World**: Interactive 3D Visual Lab → Tactical Constraint Loadout → 3-Shield Coding Boss Arena (*Correctness*, *Edge Cases*, *Scale / Big-O* with live empirical complexity chart + Custom Testcase Auto-Oracle).
- **In-Browser Python 3 (Pyodide WASM) & JavaScript (Web Worker)** execution — zero backend required, 100% local-first.
- **Guided New-Player Onboarding & Mobile Support**: Auto-opening Welcome Guide with Track Picker, 5-step live Spotlight Tour, Current Mission Stepper, Boss Quick-Start strip, compact mobile top bar, and fixed 5-tab mobile bottom navigation bar.
- **Zero-Penalty Syntax Helper & Auto-Growing Cheat Codex**: Live Python/JS pitfall detection, 4-tier Oracle hints (with Tier-4 Study Mode & Seal/Re-Forge gate), Mastery Radar, FSRS rust decay, portable JSON Save/Load/Reset, and 1-click Markdown export.

## System Architecture

See **[ARCHITECTURE.md](./ARCHITECTURE.md)** for full Mermaid sequence diagrams, module directory tables, and 3D pipeline details.

```mermaid
flowchart TD
    App["App() (View Switcher & Overlays)"] --> Nav["TopBar + Mobile Bottom Bar"]
    App --> Map["SkillTreeMap + Citadel3DMap"]
    App --> World["WorldView (3-Stage Loop)"]
    App --> Modes["Blitz 3D • Mock Interview • Mastery Radar • Cheat Codex"]

    World --> S1["1. VisualLabRouter (6 Engines + VisualLab3DStage)"]
    World --> S2["2. Stage2Loadout (Pattern Diagnosis)"]
    World --> S3["3. BossArena (Boss3DStage + CodeEditor + ComplexityChart)"]

    S3 & Modes --> Runner["codeRunner.ts (jsWorker + pyWorker WASM + nuanceDetector)"]
    Map & S1 & S3 & Modes --> Three["Shared Three.js Core (arcanePipeline.ts + arcaneSculptures.ts)"]
    Store["useGameStore (Zustand + localStorage + JSON Export)"] -.-> App & Nav & Map & World & Modes & Three
```

## Knowledge Graph (`graphify`)

This repo includes a persistent **Graphify** knowledge graph covering all 70 code, doc, and art files (**523 nodes · 1,191 edges · 14 communities · 0 import cycles**):

- **[`graphify-out/graph.html`](./graphify-out/graph.html)** — Interactive visual knowledge graph (open directly in any browser).
- **[`graphify-out/GRAPH_REPORT.md`](./graphify-out/GRAPH_REPORT.md)** — Audit report with God Nodes (`useGameStore`, `App()`, `neonCoreMat()`, `sfx`, `WorldDefinition`, `BossArena()`), community cohesion scores, and architectural bridges.
- **[`graphify-out/graph.json`](./graphify-out/graph.json)** — GraphRAG-ready JSON used by `/graphify query`, `/graphify path`, and `/graphify explain`.
- See the **Graphify Notes** section in **[ARCHITECTURE.md](./ARCHITECTURE.md#5-graphify-knowledge-graph-notes)** for the full 14-community breakdown and incremental `/graphify . --update` commands.

## Local Development
```bash
npm install
npm run dev
```

## Tests & Production Build
```bash
npm test
npm run build
```

## Deploy to GitHub Pages
1. Push this repository to GitHub on the `main` branch.
2. In your repository on GitHub, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) automatically runs all 95 tests, builds `dist/`, and publishes to `https://<your-username>.github.io/<repo-name>/`.
