import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CAMERA_PRESETS, LANDMARKS } from './campus-data';
import { createTextureBundle } from './textures';
import { createMaterialLibrary } from './materials';
import {
  createAuxiliaryStructures,
  createBuildingA,
  createSideWing,
  createVillaBlock,
} from './geometry/buildings';
import { createGateAndWall } from './geometry/gate-and-wall';
import { createCourtyard } from './geometry/courtyard';
import { createEnvironment } from './geometry/environment';
import { setupLighting } from './lighting';
import type {
  CameraPresetId,
  LightingMode,
  ProjectedLabel,
  SceneVisibilityOptions,
  Vector3Tuple,
} from './types';

export interface SceneCallbacks {
  onProgress?: (percent: number, stageLabel: string) => void;
  onSelectLandmark?: (landmarkId: string | null) => void;
  onFpsUpdate?: (fps: number) => void;
  onLabelsUpdate?: (labels: ProjectedLabel[]) => void;
}

export class PhanDinhPhungSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();

  private rafId: number | null = null;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  private textures: ReturnType<typeof createTextureBundle>;
  private mats: ReturnType<typeof createMaterialLibrary>;
  private lighting: ReturnType<typeof setupLighting>;

  private treesGroups: THREE.Group[] = [];
  private detailsGroups: THREE.Group[] = [];
  private contextGroups: THREE.Group[] = [];
  private canopies: THREE.Group[] = [];
  private flagMesh: THREE.Mesh;
  private flagBasePositions: Float32Array;
  private landmarkObjects = new Map<string, THREE.Object3D>();
  private highlightBox: THREE.BoxHelper | null = null;

  // Camera animation state
  private camAnim: {
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    startFov: number;
    endFov: number;
    startTime: number;
    duration: number;
  } | null = null;

  // Pointer drag detection to distinguish click vs orbit drag
  private pointerDownPos = { x: 0, y: 0 };

  // FPS tracking
  private frameCount = 0;
  private lastFpsTime = performance.now();
  private labelsEnabled = true;
  private lastLabelsEmit = 0;
  private callbacks: SceneCallbacks;

  constructor(container: HTMLElement, callbacks: SceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    callbacks.onProgress?.(12, 'Khởi tạo WebGL & bản đồ ánh sáng...');

    this.scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.3, 450);
    const initialPreset = CAMERA_PRESETS[0];
    this.camera.position.set(
      initialPreset.position.x,
      initialPreset.position.y,
      initialPreset.position.z
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.target.set(
      initialPreset.target.x,
      initialPreset.target.y,
      initialPreset.target.z
    );
    this.controls.maxPolarAngle = Math.PI / 2 - 0.035;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 140;
    this.controls.update();

    // Cancel auto camera glide when user interacts manually
    this.controls.addEventListener('start', () => {
      this.camAnim = null;
    });

    callbacks.onProgress?.(28, 'Tạo vật liệu PBR & texture kiến trúc Pháp cổ...');
    this.textures = createTextureBundle();
    this.mats = createMaterialLibrary(this.textures);

    callbacks.onProgress?.(50, 'Dựng Tòa A (1917), cánh Đông/Tây & Biệt thự cổ...');
    const buildingA = createBuildingA(this.mats);
    buildingA.position.set(0, 0, -20);
    this.scene.add(buildingA);
    this.landmarkObjects.set('building-a', buildingA);

    const wingWest = createSideWing(this.mats, 'west');
    wingWest.position.set(-22.8, 0, -2.5);
    this.scene.add(wingWest);
    this.landmarkObjects.set('wing-west', wingWest);

    const wingEast = createSideWing(this.mats, 'east');
    wingEast.position.set(22.8, 0, -2.5);
    this.scene.add(wingEast);
    this.landmarkObjects.set('wing-east', wingEast);

    const villa = createVillaBlock(this.mats);
    villa.position.set(-20, 0, 18.5);
    this.scene.add(villa);
    this.landmarkObjects.set('villa-block', villa);

    const aux = createAuxiliaryStructures(this.mats);
    this.scene.add(aux);
    this.landmarkObjects.set('auxiliary-zone', aux);

    callbacks.onProgress?.(68, 'Dựng cổng chính số 30 & tường rào tranh phố cổ...');
    const { gateGroup, wallGroup, detailsGroup: wallDetails } = createGateAndWall(this.mats);
    this.scene.add(gateGroup, wallGroup, wallDetails);
    this.landmarkObjects.set('main-gate', gateGroup);
    this.landmarkObjects.set('mural-wall', wallGroup);
    this.detailsGroups.push(wallDetails);

    callbacks.onProgress?.(82, 'Bố trí sân bóng rổ, tượng đài, cột cờ & cây sấu...');
    const courtyard = createCourtyard(this.mats);
    this.scene.add(
      courtyard.courtyardGroup,
      courtyard.monumentGroup,
      courtyard.treesGroup,
      courtyard.detailsGroup
    );
    this.landmarkObjects.set('courtyard-basketball', courtyard.courtyardGroup);
    this.landmarkObjects.set('statue-flagpole', courtyard.monumentGroup);
    this.treesGroups.push(courtyard.treesGroup);
    this.detailsGroups.push(courtyard.detailsGroup);
    this.canopies.push(...courtyard.canopies);
    this.flagMesh = courtyard.flagMesh;
    this.flagBasePositions = new Float32Array(
      (this.flagMesh.geometry.attributes.position.array as Float32Array).slice()
    );

    const env = createEnvironment(this.mats);
    this.scene.add(env.streetGroup, env.streetTreesGroup, env.contextGroup);
    this.landmarkObjects.set('pdp-street', env.streetGroup);
    this.treesGroups.push(env.streetTreesGroup);
    this.contextGroups.push(env.contextGroup);
    this.canopies.push(...env.canopies);

    callbacks.onProgress?.(94, 'Thiết lập ánh sáng môi trường & bóng đổ mềm...');
    this.lighting = setupLighting(
      this.scene,
      this.renderer,
      this.mats,
      env.streetLightPositions
    );

    // Interaction listeners
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointermove', this.handlePointerMove);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(container);

    callbacks.onProgress?.(100, 'Sẵn sàng khám phá!');
    this.animate();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(Array.from(this.landmarkObjects.values()), true);
    this.renderer.domElement.style.cursor =
      hits.length > 0 && hits[0].object.userData.landmarkId ? 'pointer' : 'grab';
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Ignore orbit drags

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster.intersectObjects(Array.from(this.landmarkObjects.values()), true);
    if (hits.length > 0) {
      const id = hits[0].object.userData.landmarkId as string | undefined;
      if (id) {
        this.highlightLandmark(id);
        this.callbacks.onSelectLandmark?.(id);
        return;
      }
    }
  };

  public highlightLandmark(landmarkId: string | null) {
    if (this.highlightBox) {
      this.scene.remove(this.highlightBox);
      this.highlightBox.geometry.dispose();
      (this.highlightBox.material as THREE.Material).dispose();
      this.highlightBox = null;
    }
    if (!landmarkId) return;
    const targetObj = this.landmarkObjects.get(landmarkId);
    if (!targetObj) return;
    this.highlightBox = new THREE.BoxHelper(targetObj, 0xf2c14e);
    this.scene.add(this.highlightBox);
  }

  public flyTo(position: Vector3Tuple, target: Vector3Tuple, fov = 44, duration = 950) {
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(position.x, position.y, position.z),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(target.x, target.y, target.z),
      startFov: this.camera.fov,
      endFov: fov,
      startTime: performance.now(),
      duration,
    };
  }

  public setPreset(presetId: CameraPresetId) {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    this.flyTo(preset.position, preset.target, preset.fov ?? 44, 900);
  }

  public focusLandmark(landmarkId: string) {
    const lm = LANDMARKS.find((l) => l.id === landmarkId);
    if (!lm) return;
    this.highlightLandmark(landmarkId);
    this.flyTo(lm.cameraPosition, lm.cameraTarget, 44, 950);
  }

  public setLightingMode(mode: LightingMode) {
    this.lighting.setMode(mode);
  }

  public setVisibility(opts: SceneVisibilityOptions) {
    this.treesGroups.forEach((g) => (g.visible = opts.trees));
    this.detailsGroups.forEach((g) => (g.visible = opts.details));
    this.contextGroups.forEach((g) => (g.visible = opts.context));
    this.labelsEnabled = opts.labels;
  }

  private animate = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);
    const now = performance.now();
    const t = now * 0.001;

    // Smooth eased camera preset transition
    if (this.camAnim) {
      const p = Math.min(1, (now - this.camAnim.startTime) / this.camAnim.duration);
      const ease = 1 - Math.pow(1 - p, 3);
      this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
      this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, ease);
      const fov = this.camAnim.startFov + (this.camAnim.endFov - this.camAnim.startFov) * ease;
      if (Math.abs(this.camera.fov - fov) > 0.01) {
        this.camera.fov = fov;
        this.camera.updateProjectionMatrix();
      }
      if (p >= 1) this.camAnim = null;
    }

    // Gentle waving Vietnamese flag
    const pos = this.flagMesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const bx = this.flagBasePositions[i * 3];
      const by = this.flagBasePositions[i * 3 + 1];
      const wave = Math.sin(bx * 2.8 - t * 4.2 + by * 0.8) * (bx * 0.085);
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;

    // Subtle organic sway on tree canopies
    for (let i = 0; i < this.canopies.length; i++) {
      this.canopies[i].rotation.z = Math.sin(t * 0.65 + i * 1.1) * 0.008;
      this.canopies[i].rotation.x = Math.cos(t * 0.52 + i * 0.9) * 0.006;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    // Emit projected 3D landmark labels at ~30fps
    if (this.labelsEnabled && this.callbacks.onLabelsUpdate && now - this.lastLabelsEmit > 33) {
      this.lastLabelsEmit = now;
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      const tempV = new THREE.Vector3();
      const labels: ProjectedLabel[] = LANDMARKS.map((lm) => {
        tempV.set(lm.anchor.x, lm.anchor.y, lm.anchor.z).project(this.camera);
        const visible = tempV.z >= -1 && tempV.z <= 1;
        return {
          id: lm.id,
          name: lm.shortName,
          x: (tempV.x * 0.5 + 0.5) * w,
          y: (-tempV.y * 0.5 + 0.5) * h,
          visible: visible && tempV.x > -1.02 && tempV.x < 1.02 && tempV.y > -1.02 && tempV.y < 1.02,
          category: lm.category,
        };
      });
      this.callbacks.onLabelsUpdate(labels);
    }

    // FPS counter
    this.frameCount++;
    if (now - this.lastFpsTime >= 600) {
      const fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsTime));
      this.callbacks.onFpsUpdate?.(fps);
      this.frameCount = 0;
      this.lastFpsTime = now;
    }
  };

  public dispose() {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    this.controls.dispose();
    if (this.highlightBox) {
      this.highlightBox.geometry.dispose();
      (this.highlightBox.material as THREE.Material).dispose();
    }
    this.lighting.dispose();
    this.mats.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
