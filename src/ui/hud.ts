import { SPECIES_LIST } from '../botany/species';
import type { SimulationParams, SpeciesDNA } from '../botany/types';
import type { CameraPreset } from '../core/Engine';

export interface HudCallbacks {
  onSelectSpecies: (id: string) => void;
  onHybridChange: (speciesA: string, speciesB: string, blend: number) => void;
  onDnaParamChange: (patch: Partial<SpeciesDNA>) => void;
  onResetDna: () => void;
  onSimParamChange: (patch: Partial<SimulationParams>) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onToggleAudio: () => boolean;
  onExportPng: () => void;
  onCopySeed: () => Promise<boolean>;
}

export class StudioHud {
  private root: HTMLElement;
  private titleEl!: HTMLElement;
  private subEl!: HTMLElement;
  private drawerEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private speciesButtons = new Map<string, HTMLButtonElement>();
  private hudVisible = true;
  private callbacks: HudCallbacks;
  private currentColors: SpeciesDNA['colors'];

  constructor(
    root: HTMLElement,
    initialSpecies: SpeciesDNA,
    initialSim: SimulationParams,
    particleCount: number,
    callbacks: HudCallbacks,
  ) {
    this.root = root;
    this.callbacks = callbacks;
    this.currentColors = { ...initialSpecies.colors };
    this.render(initialSpecies, initialSim, particleCount);
    this.bindKeyboardShortcuts();
  }

  private render(
    species: SpeciesDNA,
    sim: SimulationParams,
    particleCount: number,
  ): void {
    const kCount = Math.round(particleCount / 1000);
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="brand">
          <div class="brand-title" id="hud-species-name">${species.name}</div>
          <div class="brand-sub" id="hud-species-sci">${species.scientificName} · ${kCount}K Particles</div>
        </div>
        <div class="hud-actions">
          <button class="hud-btn" id="btn-cam-orbit" title="Full Orbit View">Orbit</button>
          <button class="hud-btn" id="btn-cam-top" title="Top-Down Fibonacci View">Top</button>
          <button class="hud-btn" id="btn-cam-macro" title="Macro Core View">Macro</button>
          <button class="hud-btn ${sim.autoRotate ? 'active' : ''}" id="btn-autorotate">Rotate</button>
          <button class="hud-btn" id="btn-audio">Sound Off</button>
          <button class="hud-btn" id="btn-dna-toggle">DNA Lab</button>
          <button class="hud-btn" id="btn-export">4K PNG</button>
          <button class="hud-btn" id="btn-share">Share</button>
        </div>
      </div>

      <aside class="dna-drawer" id="dna-drawer" aria-label="DNA Lab Controls">
        <div class="dna-section-title">Hybridizer</div>
        <div class="control-row">
          <div class="control-label"><span>Parent A</span></div>
          <select id="sel-parent-a">
            ${SPECIES_LIST.map((s) => `<option value="${s.id}" ${s.id === species.id ? 'selected' : ''}>${s.name}</option>`).join('')}
          </select>
        </div>
        <div class="control-row">
          <div class="control-label"><span>Parent B</span></div>
          <select id="sel-parent-b">
            ${SPECIES_LIST.map((s, i) => `<option value="${s.id}" ${i === 1 ? 'selected' : ''}>${s.name}</option>`).join('')}
          </select>
        </div>
        <div class="control-row">
          <div class="control-label"><span>Hybrid Blend</span><span id="val-blend">0%</span></div>
          <input type="range" id="rng-blend" min="0" max="1" step="0.01" value="0" />
        </div>

        <div class="dna-section-title">Botanical Structure</div>
        <div class="control-row">
          <div class="control-label"><span>Petal Layers</span><span id="val-layers">${species.petalLayers}</span></div>
          <input type="range" id="rng-layers" min="1" max="6" step="1" value="${species.petalLayers}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Petals / Layer</span><span id="val-petals">${species.petalsPerLayer}</span></div>
          <input type="range" id="rng-petals" min="3" max="24" step="1" value="${species.petalsPerLayer}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Petal Length</span><span id="val-length">${species.petalLength.toFixed(2)}</span></div>
          <input type="range" id="rng-length" min="1.5" max="6.0" step="0.1" value="${species.petalLength}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Petal Width</span><span id="val-width">${species.petalWidth.toFixed(2)}</span></div>
          <input type="range" id="rng-width" min="0.4" max="3.2" step="0.05" value="${species.petalWidth}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Petal Curl</span><span id="val-curl">${species.petalCurl.toFixed(2)}</span></div>
          <input type="range" id="rng-curl" min="-1.3" max="1.2" step="0.05" value="${species.petalCurl}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Petal Spread</span><span id="val-spread">${species.petalSpread.toFixed(2)}</span></div>
          <input type="range" id="rng-spread" min="0.3" max="1.6" step="0.05" value="${species.petalSpread}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Petal Twist</span><span id="val-twist">${species.petalTwist.toFixed(2)}</span></div>
          <input type="range" id="rng-twist" min="0" max="0.8" step="0.02" value="${species.petalTwist}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Tip Roundness</span><span id="val-round">${species.petalTipRoundness.toFixed(2)}</span></div>
          <input type="range" id="rng-round" min="0" max="1" step="0.02" value="${species.petalTipRoundness}" />
        </div>

        <div class="dna-section-title">Color Palette</div>
        <div class="color-grid">
          <label class="color-chip">Base <input type="color" id="col-base" value="${species.colors.petalBase}" /></label>
          <label class="color-chip">Tip <input type="color" id="col-tip" value="${species.colors.petalTip}" /></label>
          <label class="color-chip">Core <input type="color" id="col-core" value="${species.colors.core}" /></label>
          <label class="color-chip">Stem <input type="color" id="col-stem" value="${species.colors.stem}" /></label>
        </div>

        <div class="dna-section-title">Environment & Render</div>
        <div class="control-row">
          <div class="control-label"><span>Breeze</span><span id="val-wind">${sim.windStrength.toFixed(2)}</span></div>
          <input type="range" id="rng-wind" min="0" max="1.5" step="0.05" value="${sim.windStrength}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Particle Size</span><span id="val-size">${sim.pointSize.toFixed(2)}</span></div>
          <input type="range" id="rng-size" min="0.5" max="2.0" step="0.05" value="${sim.pointSize}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Jewel Glow</span><span id="val-glow">${sim.bloomGlow.toFixed(2)}</span></div>
          <input type="range" id="rng-glow" min="0" max="2" step="0.05" value="${sim.bloomGlow}" />
        </div>

        <button class="hud-btn dna-reset-btn" id="btn-dna-reset">Reset DNA</button>
      </aside>

      <div class="toast" id="hud-toast"></div>

      <div class="hud-bottom">
        <div class="bloom-bar">
          <span>Growth</span>
          <input type="range" id="rng-bloom" min="0" max="1" step="0.005" value="${sim.bloomProgress}" aria-label="Flower Growth Progress" />
          <span id="val-bloom">${Math.round(sim.bloomProgress * 100)}%</span>
        </div>
        <div class="species-bar" id="species-bar"></div>
      </div>
    `;

    this.titleEl = this.root.querySelector('#hud-species-name')!;
    this.subEl = this.root.querySelector('#hud-species-sci')!;
    this.drawerEl = this.root.querySelector('#dna-drawer')!;
    this.toastEl = this.root.querySelector('#hud-toast')!;

    const bar = this.root.querySelector('#species-bar')!;
    for (const s of SPECIES_LIST) {
      const btn = document.createElement('button');
      btn.className = `species-pill ${s.id === species.id ? 'active' : ''}`;
      btn.textContent = s.name;
      btn.addEventListener('click', () => {
        this.callbacks.onSelectSpecies(s.id);
      });
      bar.appendChild(btn);
      this.speciesButtons.set(s.id, btn);
    }

    this.bindControls();
  }

  private bindControls(): void {
    const q = <T extends HTMLElement>(sel: string) => this.root.querySelector(sel) as T;

    q('#btn-cam-orbit').addEventListener('click', () => this.callbacks.onCameraPreset('orbit'));
    q('#btn-cam-top').addEventListener('click', () => this.callbacks.onCameraPreset('top'));
    q('#btn-cam-macro').addEventListener('click', () => this.callbacks.onCameraPreset('macro'));

    const btnRotate = q<HTMLButtonElement>('#btn-autorotate');
    btnRotate.addEventListener('click', () => {
      const next = !btnRotate.classList.contains('active');
      btnRotate.classList.toggle('active', next);
      this.callbacks.onSimParamChange({ autoRotate: next });
    });

    const btnAudio = q<HTMLButtonElement>('#btn-audio');
    btnAudio.addEventListener('click', () => {
      const on = this.callbacks.onToggleAudio();
      btnAudio.classList.toggle('active', on);
      btnAudio.textContent = on ? 'Sound On' : 'Sound Off';
    });

    const btnDna = q<HTMLButtonElement>('#btn-dna-toggle');
    btnDna.addEventListener('click', () => {
      const open = this.drawerEl.classList.toggle('open');
      btnDna.classList.toggle('active', open);
    });

    q('#btn-export').addEventListener('click', () => {
      this.callbacks.onExportPng();
      this.showToast('Saved PNG snapshot');
    });

    q('#btn-share').addEventListener('click', async () => {
      const copied = await this.callbacks.onCopySeed();
      this.showToast(copied ? 'Seed link copied to clipboard' : 'Seed updated in URL bar');
    });

    q('#btn-dna-reset').addEventListener('click', () => {
      q<HTMLInputElement>('#rng-blend').value = '0';
      q('#val-blend').textContent = '0%';
      this.callbacks.onResetDna();
      this.showToast('DNA reset to species preset');
    });

    // Hybridizer
    const selA = q<HTMLSelectElement>('#sel-parent-a');
    const selB = q<HTMLSelectElement>('#sel-parent-b');
    const rngBlend = q<HTMLInputElement>('#rng-blend');
    const valBlend = q('#val-blend');
    const triggerHybrid = () => {
      const blend = parseFloat(rngBlend.value);
      valBlend.textContent = `${Math.round(blend * 100)}%`;
      this.callbacks.onHybridChange(selA.value, selB.value, blend);
    };
    selA.addEventListener('change', triggerHybrid);
    selB.addEventListener('change', triggerHybrid);
    rngBlend.addEventListener('input', triggerHybrid);

    // Structure sliders
    const bindRange = (
      id: string,
      valId: string,
      isInt: boolean,
      onChange: (val: number) => void,
    ) => {
      const el = q<HTMLInputElement>(id);
      el.addEventListener('input', () => {
        const v = isInt ? parseInt(el.value, 10) : parseFloat(el.value);
        q(valId).textContent = isInt ? String(v) : v.toFixed(2);
        onChange(v);
      });
    };

    bindRange('#rng-layers', '#val-layers', true, (v) =>
      this.callbacks.onDnaParamChange({ petalLayers: v }),
    );
    bindRange('#rng-petals', '#val-petals', true, (v) =>
      this.callbacks.onDnaParamChange({ petalsPerLayer: v }),
    );
    bindRange('#rng-length', '#val-length', false, (v) =>
      this.callbacks.onDnaParamChange({ petalLength: v }),
    );
    bindRange('#rng-width', '#val-width', false, (v) =>
      this.callbacks.onDnaParamChange({ petalWidth: v }),
    );
    bindRange('#rng-curl', '#val-curl', false, (v) =>
      this.callbacks.onDnaParamChange({ petalCurl: v }),
    );
    bindRange('#rng-spread', '#val-spread', false, (v) =>
      this.callbacks.onDnaParamChange({ petalSpread: v }),
    );
    bindRange('#rng-twist', '#val-twist', false, (v) =>
      this.callbacks.onDnaParamChange({ petalTwist: v }),
    );
    bindRange('#rng-round', '#val-round', false, (v) =>
      this.callbacks.onDnaParamChange({ petalTipRoundness: v }),
    );

    // Color pickers
    const bindColor = (id: string, key: keyof SpeciesDNA['colors']) => {
      const el = q<HTMLInputElement>(id);
      el.addEventListener('input', () => {
        this.currentColors = { ...this.currentColors, [key]: el.value };
        this.callbacks.onDnaParamChange({ colors: this.currentColors });
      });
    };
    bindColor('#col-base', 'petalBase');
    bindColor('#col-tip', 'petalTip');
    bindColor('#col-core', 'core');
    bindColor('#col-stem', 'stem');

    // Sim sliders
    bindRange('#rng-wind', '#val-wind', false, (v) =>
      this.callbacks.onSimParamChange({ windStrength: v }),
    );
    bindRange('#rng-size', '#val-size', false, (v) =>
      this.callbacks.onSimParamChange({ pointSize: v }),
    );
    bindRange('#rng-glow', '#val-glow', false, (v) =>
      this.callbacks.onSimParamChange({ bloomGlow: v }),
    );

    const rngBloom = q<HTMLInputElement>('#rng-bloom');
    rngBloom.addEventListener('input', () => {
      const v = parseFloat(rngBloom.value);
      q('#val-bloom').textContent = `${Math.round(v * 100)}%`;
      this.callbacks.onSimParamChange({ bloomProgress: v });
    });
  }

  public updateSpeciesDisplay(dna: SpeciesDNA, particleCount: number): void {
    const kCount = Math.round(particleCount / 1000);
    this.titleEl.textContent = dna.name;
    this.subEl.textContent = `${dna.scientificName} · ${kCount}K Particles`;
    this.currentColors = { ...dna.colors };

    for (const [id, btn] of this.speciesButtons.entries()) {
      btn.classList.toggle('active', id === dna.id);
    }

    const setRange = (id: string, valId: string, val: number, isInt: boolean) => {
      const el = this.root.querySelector(id) as HTMLInputElement | null;
      const lbl = this.root.querySelector(valId);
      if (el && lbl) {
        el.value = String(val);
        lbl.textContent = isInt ? String(val) : val.toFixed(2);
      }
    };

    setRange('#rng-layers', '#val-layers', dna.petalLayers, true);
    setRange('#rng-petals', '#val-petals', dna.petalsPerLayer, true);
    setRange('#rng-length', '#val-length', dna.petalLength, false);
    setRange('#rng-width', '#val-width', dna.petalWidth, false);
    setRange('#rng-curl', '#val-curl', dna.petalCurl, false);
    setRange('#rng-spread', '#val-spread', dna.petalSpread, false);
    setRange('#rng-twist', '#val-twist', dna.petalTwist, false);
    setRange('#rng-round', '#val-round', dna.petalTipRoundness, false);

    const setCol = (id: string, val: string) => {
      const el = this.root.querySelector(id) as HTMLInputElement | null;
      if (el) el.value = val;
    };
    setCol('#col-base', dna.colors.petalBase);
    setCol('#col-tip', dna.colors.petalTip);
    setCol('#col-core', dna.colors.core);
    setCol('#col-stem', dna.colors.stem);
  }

  private showToast(msg: string): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('visible');
    window.setTimeout(() => this.toastEl.classList.remove('visible'), 2200);
  }

  private bindKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        this.hudVisible = !this.hudVisible;
        this.root.classList.toggle('hud-hidden', !this.hudVisible);
      } else if (e.key === ' ') {
        e.preventDefault();
        const btn = this.root.querySelector('#btn-autorotate') as HTMLButtonElement;
        btn.click();
      } else if (e.key >= '1' && e.key <= '8') {
        const idx = parseInt(e.key, 10) - 1;
        if (SPECIES_LIST[idx]) {
          this.callbacks.onSelectSpecies(SPECIES_LIST[idx].id);
        }
      }
    });
  }
}
