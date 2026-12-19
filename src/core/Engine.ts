import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type CameraPreset = 'orbit' | 'top' | 'macro';

export class Engine {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly controls: OrbitControls;
  public pixelRatio: number;

  private container: HTMLElement;
  private targetCamPos: THREE.Vector3 | null = null;
  private targetLookAt: THREE.Vector3 | null = null;
  private onResizeCallbacks: Array<(w: number, h: number, pr: number) => void> = [];

  constructor(container: HTMLElement) {
    this.container = container;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // Enables crisp 4K PNG export
    });
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x020308);

    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 150);
    this.camera.position.set(0, 3.2, 13.5);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.minDistance = 2.5;
    this.controls.maxDistance = 32;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.65;
    this.controls.target.set(0, 0.6, 0);

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  public onResize(cb: (w: number, h: number, pr: number) => void): void {
    this.onResizeCallbacks.push(cb);
  }

  public setCameraPreset(preset: CameraPreset): void {
    if (preset === 'orbit') {
      this.targetCamPos = new THREE.Vector3(0, 3.2, 13.5);
      this.targetLookAt = new THREE.Vector3(0, 0.6, 0);
    } else if (preset === 'top') {
      this.targetCamPos = new THREE.Vector3(0.01, 12.5, 0.01);
      this.targetLookAt = new THREE.Vector3(0, 0.8, 0);
    } else if (preset === 'macro') {
      this.targetCamPos = new THREE.Vector3(1.8, 2.2, 4.2);
      this.targetLookAt = new THREE.Vector3(0, 1.2, 0);
    }
  }

  public update(delta: number): void {
    if (this.targetCamPos && this.targetLookAt) {
      const t = 1 - Math.exp(-delta * 4.5);
      this.camera.position.lerp(this.targetCamPos, t);
      this.controls.target.lerp(this.targetLookAt, t);
      if (this.camera.position.distanceTo(this.targetCamPos) < 0.05) {
        this.targetCamPos = null;
        this.targetLookAt = null;
      }
    }
    this.controls.update();
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h);

    for (const cb of this.onResizeCallbacks) {
      cb(w, h, this.pixelRatio);
    }
  };

  public dispose(): void {
    window.removeEventListener('resize', this.handleResize);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
