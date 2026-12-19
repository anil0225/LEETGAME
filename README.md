# LEETGAME — Arcane Circuitry DSA RPG

A 3D-animated, local-first gamified RPG for mastering Data Structures & Algorithms (Act 0 Basics through all 16 LeetCode pattern worlds + 4 Blind Fog-of-War Gauntlets + 60s Pattern Blitz 3D Arcade).

## Highlights
- **Interactive 3D Arcane Citadel** (Three.js WebGL overworld of all 21 Worlds)
- **3-Stage Mastery per World**: Interactive Visual Lab (+ live 3D Data Hologram) → Tactical Constraint Loadout → 3D Animated Coding Boss Arena
- **In-Browser Python 3 (Pyodide WASM) & JavaScript (Web Worker)** execution against 3 Shields (*Correctness*, *Edge Cases*, *Scale / Big-O*)
- **Zero-Penalty Syntax Helper** + **Auto-Growing Cheat Codex** (live pitfall detection, Pattern Grimoire, personal notes, and 1-click Markdown export)
- **⚡ Pattern Blitz 3D**: 60-second arcade shooter training pure unlabeled pattern reflexes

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
3. The included workflow (`.github/workflows/deploy.yml`) automatically runs tests, builds `dist/`, and publishes to `https://<your-username>.github.io/<repo-name>/`.
