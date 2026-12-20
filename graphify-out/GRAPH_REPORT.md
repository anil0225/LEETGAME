# Graph Report - LeetGame  (2026-12-20)

## Corpus Check
- 70 files · ~94,741 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 523 nodes · 1191 edges · 14 communities
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 33 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Curriculum, Store & Mastery Views
- CodeMirror & Package Dependencies
- Interactive Visual Lab Engines
- Boss Arena & Code Runner
- Skill Tree & Stage 2 Loadout
- Three.js 3D Pipeline & Blitz
- App Shell, Navigation & Onboarding
- GitHub Pages CI/CD Workflow
- Act 0-III Biome Art
- Sandboxed JS/Python Workers & Profiler
- Fog Gauntlet Boss Emblems
- TypeScript Compiler Configuration
- Singularity & Companion Portraits
- Project Documentation & HTML Entry

## God Nodes (most connected - your core abstractions)
1. `useGameStore` - 32 edges
2. `react` - 29 edges
3. `lucide-react` - 26 edges
4. `App()` - 20 edges
5. `neonCoreMat()` - 17 edges
6. `sfx` - 17 edges
7. `WorldDefinition` - 16 edges
8. `compilerOptions` - 16 edges
9. `WorldId` - 15 edges
10. `BossArena()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Emerald Crystalline Circuit World Tree` --semantically_similar_to--> `Gold and Violet Inlaid Island Surface Circuits`  [INFERRED] [semantically similar]
  public/art/act2-yggdrasil.jpg → public/art/act3-archipelago.jpg
- `Props` --references--> `Language`  [EXTRACTED]
  src/components/CodeEditor.tsx → src/types/game.ts
- `Gold Rune-Engraved Stone Pillars and Arches` --semantically_similar_to--> `Pointed Arches Galleries and Clerestory Windows`  [INFERRED] [semantically similar]
  public/art/act0-forge.jpg → public/art/act2-yggdrasil.jpg
- `Radiating Cyan Floor Circuit Conduits` --semantically_similar_to--> `Cliffside Glowing Cyan Circuit Etchings`  [INFERRED] [semantically similar]
  public/art/act0-forge.jpg → public/art/act1-conduits.jpg
- `Cliffside Glowing Cyan Circuit Etchings` --semantically_similar_to--> `Emerald Crystalline Circuit World Tree`  [INFERRED] [semantically similar]
  public/art/act1-conduits.jpg → public/art/act2-yggdrasil.jpg

## Import Cycles
- None detected.

## Communities (14 total, 0 thin omitted)

### Community 0 - "Curriculum, Store & Mastery Views"
Cohesion: 0.06
Nodes (55): CodexTab, MasteryRadarView(), Props, ParsedPreview, Props, Props, Props, ACT0_AND_ACT1_WORLDS (+47 more)

### Community 1 - "CodeMirror & Package Dependencies"
Cohesion: 0.05
Nodes (55): dependencies, @codemirror/autocomplete@^6.18.6, @codemirror/commands@^6.8.1, @codemirror/lang-javascript@^6.2.3, @codemirror/lang-python@^6.1.6, @codemirror/language@^6.11.0, @codemirror/state@^6.5.2, @codemirror/view@^6.36.4 (+47 more)

### Community 2 - "Interactive Visual Lab Engines"
Cohesion: 0.06
Nodes (34): Props, ContainerTrayEngine(), DecisionTreeEngine(), DPTableEngine(), getNext2DCell(), handlePick2DValue(), Props, GraphGridEngine() (+26 more)

### Community 3 - "Boss Arena & Code Runner"
Cohesion: 0.07
Nodes (35): BossArena(), handleCodeChange(), handleInsertSyntax(), handleResetCode(), handleRun(), handleRunCustom(), handleSealAndReforge(), BottomTab (+27 more)

### Community 4 - "Skill Tree & Stage 2 Loadout"
Cohesion: 0.10
Nodes (27): lucide-react, Props, SkillTreeMap(), Props, Stage2Loadout(), Citadel3DMap(), computeWorld3DPosition(), Props (+19 more)

### Community 5 - "Three.js 3D Pipeline & Blitz"
Cohesion: 0.12
Nodes (30): three, BLITZ_DECK, BlitzArcadeView(), BlitzPrompt, CANNON_TO_PILLAR, CannonDef, CannonId, CANNONS (+22 more)

### Community 6 - "App Shell, Navigation & Onboarding"
Cohesion: 0.08
Nodes (24): framer-motion@^12.4.7, framer-motion, react, App(), handleSelectWorld(), handleStartTrack(), CheatCodexView(), SaveModal() (+16 more)

### Community 7 - "GitHub Pages CI/CD Workflow"
Cohesion: 0.07
Nodes (31): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, runs-on (+23 more)

### Community 8 - "Act 0-III Biome Art"
Cohesion: 0.08
Nodes (28): Act 0 Forge Biome Banner, Radiating Cyan Floor Circuit Conduits, Central Molten Gold Crucible, Molten Amber and Electric Cyan Palette, Gold Rune-Engraved Stone Pillars and Arches, Subterranean Stone Foundry Hall, Suspended Brass Clockwork Gears, Act 1 Conduits Biome Banner (+20 more)

### Community 9 - "Sandboxed JS/Python Workers & Profiler"
Cohesion: 0.20
Nodes (18): canonicalize(), ComparatorMode, compareResults(), formatValue(), buildComplexityProfile(), compileJsFunction(), deepClone(), evaluateJavaScriptBoss() (+10 more)

### Community 10 - "Fog Gauntlet Boss Emblems"
Cohesion: 0.09
Nodes (19): Arcane Circuitry Motif (Red, Cyan, and Gold Armor Traces), Orbiting Crystal Shard Halo with Red-Cyan Lightning, Boss Fog Emblem 1 (Dual-Arcane Crystal Warden), Swirling Red and Cyan Fog Wisps, Spiked Crystal-Crowned Obsidian Warrior Bust, Arcane Circuitry Motif (Molten Gold Traces and Armor Fissures), Four Floating Crimson Crystal Shards and Smoke Base, Boss Fog Emblem 2 (Chained Six-Eyed Sentinel) (+11 more)

### Community 11 - "TypeScript Compiler Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+10 more)

### Community 12 - "Singularity & Companion Portraits"
Cohesion: 0.12
Nodes (15): Act 4 Singularity Biome Illustration, Deep Space Prismatic Gold-Cyan-Violet Palette, Golden Astrolabe Armillary Sphere, Prismatic Singularity Core, Shattered Circuit Stone Rings, Holographic Gold-Cyan Circuit Halos and Traces, Glowing Cyan Geometric Visor Eyes, Hooded Technomancer Robes and Pauldrons (+7 more)

### Community 13 - "Project Documentation & HTML Entry"
Cohesion: 0.14
Nodes (16): index.html Entrypoint, Google Fonts (Cinzel, Inter, JetBrains Mono), DOM #root Mount Point, /src/main.tsx Module Entry Script, Viewport and Mobile Web App Meta, Interactive 3D Arcane Citadel, Auto-Growing Cheat Codex, GitHub Pages Deploy Workflow (.github/workflows/deploy.yml) (+8 more)

## Knowledge Gaps
- **30 isolated node(s):** `Three.js WebGL`, `3-Stage Mastery per World`, `Zero-Penalty Syntax Helper`, `Auto-Growing Cheat Codex`, `Pattern Blitz 3D` (+25 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 178 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App Shell, Navigation & Onboarding` to `Curriculum, Store & Mastery Views`, `CodeMirror & Package Dependencies`, `Interactive Visual Lab Engines`, `Boss Arena & Code Runner`, `Skill Tree & Stage 2 Loadout`, `Three.js 3D Pipeline & Blitz`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **What connects `Three.js WebGL`, `3-Stage Mastery per World`, `Zero-Penalty Syntax Helper` to the rest of the system?**
  _30 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Curriculum, Store & Mastery Views` be split into smaller, more focused modules?**
  _Cohesion score 0.061088485746019994 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Skill Tree & Stage 2 Loadout` to `Curriculum, Store & Mastery Views`, `CodeMirror & Package Dependencies`, `Interactive Visual Lab Engines`, `Boss Arena & Code Runner`, `Three.js 3D Pipeline & Blitz`, `App Shell, Navigation & Onboarding`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Should `CodeMirror & Package Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.050816696914700546 - nodes in this community are weakly interconnected._
- **Why does `useGameStore` connect `App Shell, Navigation & Onboarding` to `Curriculum, Store & Mastery Views`, `Boss Arena & Code Runner`, `Skill Tree & Stage 2 Loadout`, `Three.js 3D Pipeline & Blitz`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `Interactive Visual Lab Engines` be split into smaller, more focused modules?**
  _Cohesion score 0.05779220779220779 - nodes in this community are weakly interconnected._