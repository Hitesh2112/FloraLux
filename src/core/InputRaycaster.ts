import * as THREE from 'three';

export class InputRaycaster {
  public readonly cursorWorld = new THREE.Vector3();
  public isActive = false;

  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private plane = new THREE.Plane();
  private camDir = new THREE.Vector3();
  private targetPoint = new THREE.Vector3(0, 0.8, 0);
  private onPulseCallback: (() => void) | null = null;
  private dom: HTMLElement;
  private camera: THREE.Camera;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(dom: HTMLElement, camera: THREE.Camera) {
    this.dom = dom;
    this.camera = camera;

    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
  }

  public onPulse(cb: () => void): void {
    this.onPulseCallback = cb;
  }

  private updatePlane(): void {
    this.camera.getWorldDirection(this.camDir);
    this.plane.setFromNormalAndCoplanarPoint(this.camDir.negate(), this.targetPoint);
  }

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.dom.getBoundingClientRect();
    this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.updatePlane();
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.plane, this.cursorWorld)) {
      this.isActive = true;
    }
  };

  private onPointerLeave = (): void => {
    this.isActive = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent): void => {
    const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (moved < 6 && this.onPulseCallback) {
      this.onPulseCallback();
    }
  };

  public dispose(): void {
    this.dom.removeEventListener('pointermove', this.onPointerMove);
    this.dom.removeEventListener('pointerleave', this.onPointerLeave);
    this.dom.removeEventListener('pointerdown', this.onPointerDown);
    this.dom.removeEventListener('pointerup', this.onPointerUp);
  }
}
