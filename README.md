<div align="center">

# 🌿 FloraLux — 3D Botanical Point Cloud Studio

### *Nature, Sculpted in 262,144 GPU-Simulated Particles.*

An interactive, WebGL2 GPGPU botanical visualization and hybridization studio featuring **real-time curl-noise physics**, **helical vortex morphing**, **5-stage realistic flower growth**, **species-accurate leaf & petal anatomy**, and a live **DNA Lab**.

<p>
  <img src="https://img.shields.io/badge/THREE.JS-r169-black?style=for-the-badge&logo=threedotjs" alt="Three.js" />
  <img src="https://img.shields.io/badge/WEBGL2-GPGPU%20FBO-0ea5e9?style=for-the-badge" alt="WebGL2 GPGPU" />
  <img src="https://img.shields.io/badge/GLSL-CUSTOM%20SHADERS-8b5cf6?style=for-the-badge" alt="GLSL" />
  <img src="https://img.shields.io/badge/TYPESCRIPT-STRICT-3178c6?style=for-the-badge&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PARTICLES-262K%20%2F%20102K-10b981?style=for-the-badge" alt="Particles" />
</p>

</div>

---

## ✨ What Makes FloraLux Different

| Capability | Standard Particle Demos | **FloraLux Studio** |
| :--- | :--- | :--- |
| **Rendering Depth** | Flat additive dots that wash out | **Depth-tested (`NormalBlending`)** with directional diffuse, rim light & selective jewel bloom |
| **Morph Transitions** | Linear point-to-point interpolation | **3D Helical Ribbon + Curl-Noise Stream** with staggered wave & bioluminescent aurora shimmer |
| **Growth (`0% → 100%`)** | Uniform scale/fade | **Nothing → Stem & Leaves → Sepal-Wrapped Buds → Bud Swelling → Sepal Opening → Full Bloom** |
| **Leaf Anatomy** | Generic triangles or none | **Species-Authentic Leaves**: Compound pinnate (Rose/Wisteria), cordate (Sunflower), strap (Lily), basal (Orchid), radial lily pad (Lotus) |
| **Customization** | Static presets only | **DNA Lab & Hybridizer**: Blend any 2 species, edit structure, live 4-channel color pickers, `#seed=` URL sharing & 4K PNG export |

---

## 🏗️ GPU Simulation & Rendering Architecture

```mermaid
flowchart LR
    DNA["🧬 Species DNA / Hybridizer\n(Structure + Palette + Seed)"] --> Gen["🌿 Procedural Botany Engine\n(Phyllotaxis, Superformula, Bezier)"]
    Gen --> Tex["📦 RGBA DataTextures\n(Target Pos + Exact Stem/Branch Anchor + Role)"]
    Tex --> GPGPU["⚡ GPGPU Ping-Pong FBOs\n(Helical Ribbon Morph + Anchored Growth + Curl Wind)"]
    GPGPU --> VS["🎨 Vertex Shader\n(Directional Light + Rim + Aurora Shimmer)"]
    VS --> FS["💎 Fragment Shader\n(Depth-Tested Alpha Sprite)"]
    FS --> PP["✨ Post-Processing\n(ACES Filmic + Selective Jewel Bloom)"]
```

---

## 🌸 Botanical Collection & Anatomy

<details>
<summary><b>Click to explore all 8 procedural species & their authentic leaf/petal structures</b></summary>

| # | Species | Scientific Name | Petal & Core Structure | Authentic Leaf Structure |
| :-: | :--- | :--- | :--- | :--- |
| **01** | **Stargazer Lily** | *Lilium orientalis* | 6 recurved lanceolate petals, ruffled margins, speckles, 6 arching stamens | Narrow, parallel-veined strap leaves |
| **02** | **Golden Sunflower** | *Helianthus annuus* | Fibonacci seed disk + golden pollen halo + rounded strap ray florets | Broad cordate (heart-shaped) serrated leaves |
| **03** | **Velvet Rose** | *Rosa hybrida* | Golden-angle spiral bud-to-outer cupped petals with rolled upper lips | Compound 3-leaflet pinnate serrated leaves |
| **04** | **Cherry Blossom** | *Prunus serrulata* | Woody branch clusters, 5 rounded petals with iconic V-notched tips | Elliptic, doubly-serrated acuminate leaves |
| **05** | **Moth Orchid** | *Phalaenopsis aphrodite* | Bilateral (zygomorphic) butterfly wings, sepals & central lip | Thick, glossy basal oblong leaves |
| **06** | **Sacred Lotus** | *Nelumbo nucifera* | Multi-tier cupped boat petals & golden stamen crown | Floating round peltate lily pad with radial veins |
| **07** | **Red Spider Lily** | *Lycoris radiata* | Strongly reflexed wavy crimson petals & sweeping stamens | Long, narrow arching strap leaves |
| **08** | **Cascading Wisteria** | *Wisteria sinensis* | 3 pendulous tapering raceme columns of drooping florets | Compound 5-leaflet pinnate vine leaves |

</details>

---

## 🌱 Real Botanical Anthesis (Growth `0% → 100%`)

<details>
<summary><b>Click to see how the Growth slider models real flower blooming from nothing to full bloom</b></summary>

1. **`0%` · Empty Canvas:** Growth starts cleanly from nothing.
2. **`0% – 25%` · Stem & Leaves:** The ribbed stem grows upward from its base and leaves sprout directly from their stem nodes.
3. **`22% – 40%` · Sepal-Wrapped Buds:** Small closed buds appear directly at each stem/branch tip, completely enclosed inside green calyx sepals.
4. **`38% – 56%` · Bud Swelling:** Hydraulic turgor expansion swells the sepal-wrapped buds (`0.26× → 1.0×`).
5. **`52% – 72%` · Sepal Opening:** The 5 calyx sepals peel outward and downward along a curved arc to release the trapped petals.
6. **`58% – 100%` · Full Bloom:** Petals unfold layer-by-layer along a curved differential-growth arc, revealing the stamens and seed core as pigments mature.

</details>

---

## 📐 Mathematical Foundations

<details>
<summary><b>Click to inspect the equations powering FloraLux</b></summary>

- **Vogel's Phyllotaxis (Golden Angle Packing):**
  $$\theta_n = n \cdot \pi(3 - \sqrt{5}) \approx n \cdot 137.508^\circ, \qquad r_n = c\sqrt{n}$$
- **Gielis Superformula (Organic Petal Contours):**
  $$r(\theta) = \left( \left| \frac{\cos(m\theta / 4)}{a} \right|^{n_2} + \left| \frac{\sin(m\theta / 4)}{b} \right|^{n_3} \right)^{-1/n_1}$$
- **3D Divergence-Free Curl Noise (Organic Breeze & Vortex Morph):**
  $$\mathbf{v}(\mathbf{p}, t) = \nabla \times \mathbf{\Psi}(\mathbf{p}, t), \qquad \nabla \cdot \mathbf{v} = 0$$
- **Spring-Damper GPGPU Integration:**
  $$\mathbf{F} = k_s(\mathbf{x}_{\text{target}} - \mathbf{x}) - k_d \mathbf{v} + \mathbf{F}_{\text{wind}}$$

</details>

---

## 🎮 Controls & Shortcuts

| Input | Action |
| :--- | :--- |
| **Drag / Touch** | Orbit 360° around the flower |
| **Scroll / Pinch** | Zoom from wide view to macro stamen detail |
| **Right-Drag** | Pan camera |
| **`1` – `8`** | Trigger helical vortex morph between species |
| **`Space`** | Toggle Auto-Rotate |
| **`H`** | Show / Hide HUD for distraction-free viewing |

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Run unit tests (Vitest)
npm test

# Type-check & build production bundle
npm run build
```

<details>
<summary><b>Project Structure</b></summary>

```text
botanical-point-cloud-studio/
├── src/
│   ├── botany/        # Math, Species DNA presets, Hybridizer, Generator
│   ├── core/          # Three.js Engine, GPGPUSimulator, PostProcessing
│   ├── shaders/       # GLSL Simplex/Curl noise, FBO sim, Particle shaders
│   ├── ui/            # Glassmorphic HUD, DNA Lab drawer, 4K PNG & Seed export
│   └── audio/         # Procedural Web Audio wind & pentatonic chimes
└── tests/             # Vitest unit tests for math, hybridization & buffers
```

</details>
