# FloraLux — 3D Botanical Point Cloud Studio

An interactive, GPU-accelerated 3D botanical visualization studio built with **Three.js**, **WebGL2 GPGPU FBOs**, **TypeScript**, and **custom GLSL shaders**.

## Features

- **8 Procedural Botanical Species:** Stargazer Lily, Golden Sunflower, Velvet Rose, Cherry Blossom, Moth Orchid, Sacred Lotus, Red Spider Lily, and Cascading Wisteria.
- **GPGPU Physics & Curl-Noise Breeze:** Real-time ping-pong FBO simulation (`GPUComputationRenderer`) with divergence-free 3D curl noise and spring-damper restoration.
- **Realistic 0%–100% Flower Growth:** Scrub from seed/stem sprouting (`0%`) → closed bud formation (`30–50%`) → layer-by-layer petal unfurling (`50–100%`).
- **DNA Lab & Hybridizer:** Blend any two species in real time, customize petal layers, count, length, width, curl, spread, twist, tip roundness, and live color palettes (`Base`, `Tip`, `Core`, `Stem`).
- **Cinematic Post-Processing & Audio:** ACES Filmic tone mapping, subtle jewel `UnrealBloomPass`, camera presets (`Orbit`, `Top`, `Macro`), 4K PNG snapshot export, shareable `#seed=` URLs, and optional procedural Web Audio soundscapes.

## Tech Stack

- **Vite + TypeScript**
- **Three.js** (`OrbitControls`, `GPUComputationRenderer`, `EffectComposer`, `UnrealBloomPass`, `OutputPass`)
- **Custom GLSL Shaders** (`vite-plugin-glsl`)
- **Web Audio API** (zero-dependency procedural wind & pentatonic chimes)
- **Vitest** (unit tests for botanical math, hybridization, and seed serialization)

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start the local Vite development server
- `npm test` — Run Vitest unit tests
- `npm run build` — Type-check (`tsc --noEmit`) and build production bundle to `dist/`
- `npm run preview` — Preview the production build locally

## Keyboard Shortcuts

- `1`–`8`: Switch between botanical species
- `Space`: Toggle Auto-Rotate
- `H`: Show / Hide HUD
