import * as THREE from 'three';
import {
  clamp01,
  lerp,
  sampleCameraKeyframes,
  smoothstep
} from '../config/cameraPath';
import type { ColorId, ZoneId } from '../config/specs';
import { buildStudioEnvironment, createStudioLights, type StudioLights } from './lighting';
import { MacroPortalScene } from './macroScene';
import { OnePlus12Model } from './phoneModel';

export type ExplorerViewPreset = 'back' | 'front' | 'side' | 'cutaway';

export interface EngineCallbacks {
  onProgress?: (p: number) => void;
  onDemoStateChange?: (active: boolean, elapsedSec: number) => void;
  onError?: (reason: string) => void;
}

const PORTAL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const PORTAL_FRAGMENT = /* glsl */ `
  uniform sampler2D tMain;
  uniform sampler2D tMacro;
  uniform float uBlend;
  uniform float uAspect;
  varying vec2 vUv;

  void main() {
    vec4 mainCol = texture2D(tMain, vUv);
    if (uBlend <= 0.001) {
      gl_FragColor = mainCol;
      return;
    }
    vec4 macroCol = texture2D(tMacro, vUv);

    vec2 p = vUv - 0.5;
    p.x *= uAspect;
    float dist = length(p);

    // Circular iris mask aligned directly to the screen center (same axis as periscope lens)
    float radius = mix(0.08, 1.35, uBlend);
    float feather = mix(0.045, 0.22, uBlend);
    float mask = 1.0 - smoothstep(radius - feather, radius + feather, dist);

    // Subtle AR-coated optical rim glow along the circular aperture boundary
    float ringEdge = exp(-pow((dist - radius) * 18.0, 2.0)) * sin(uBlend * 3.14159265);
    vec3 rimTint = vec3(0.28, 0.78, 0.72) * ringEdge * 0.42;

    vec3 combined = mix(mainCol.rgb, macroCol.rgb, mask) + rimTint;
    gl_FragColor = vec4(combined, 1.0);
  }
`;

export class PrimeSceneEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private mainScene: THREE.Scene;
  private mainCamera: THREE.PerspectiveCamera;
  private studioEnv: THREE.Texture;
  private lights: StudioLights;
  private phone: OnePlus12Model;
  private macroPortal: MacroPortalScene;
  private pedestal: THREE.Mesh;

  // Render targets for seamless optical portal blend
  private rtMain: THREE.WebGLRenderTarget;
  private rtMacro: THREE.WebGLRenderTarget;
  private quadScene: THREE.Scene;
  private quadCamera: THREE.OrthographicCamera;
  private portalMat: THREE.ShaderMaterial;

  private callbacks: EngineCallbacks;
  private rafId: number | null = null;
  private lastTime = 0;
  private isHidden = false;
  private isDisposed = false;
  private isMobile = false;

  // State
  private currentProgress = 0;
  private portalBlend = 0;
  private explorerActive = false;
  private explorerBlend = 0; // 0 = scroll cinematic, 1 = interactive explorer
  private demoActive = false;
  private demoStartTime = 0;
  private demoSavedColor: ColorId = 'emerald';

  // Free explorer orbit controls state
  private orbitTargetRotY = Math.PI - 0.28;
  private orbitTargetRotX = -0.04;
  private orbitTargetDist = 25.0;
  private orbitCurrentRotY = Math.PI - 0.28;
  private orbitCurrentRotX = -0.04;
  private orbitCurrentDist = 25.0;
  private explorerExplodeTarget = 0;
  private explorerExplodeCurrent = 0;
  private explorerBackOpacityTarget = 1;
  private explorerBackOpacityCurrent = 1;

  private darkBg = new THREE.Color(0x070a0d);
  private lightBg = new THREE.Color(0xedf0f2);
  private tempBg = new THREE.Color();

  private darkPedestalColor = new THREE.Color(0x111519);
  private lightPedestalColor = new THREE.Color(0xe1e5e8);
  private pedestalMat: THREE.MeshStandardMaterial;

  constructor(container: HTMLElement, callbacks: EngineCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isMobile = window.innerWidth <= 768;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.className = 'webgl-canvas';
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(this.renderer.domElement);

    this.mainScene = new THREE.Scene();
    this.mainScene.background = this.darkBg.clone();

    this.mainCamera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 120);

    this.studioEnv = buildStudioEnvironment(this.renderer);
    this.mainScene.environment = this.studioEnv;
    this.lights = createStudioLights(this.mainScene);

    // Minimalist matte graphite studio platform
    this.pedestalMat = new THREE.MeshStandardMaterial({
      color: this.darkPedestalColor.clone(),
      roughness: 0.72,
      metalness: 0.18
    });
    this.pedestal = new THREE.Mesh(new THREE.CylinderGeometry(16, 17.5, 0.6, 64), this.pedestalMat);
    this.pedestal.position.set(0, -9.2, -1.8);
    this.mainScene.add(this.pedestal);

    this.phone = new OnePlus12Model();
    this.mainScene.add(this.phone.root);

    this.macroPortal = new MacroPortalScene();

    // Render targets for portal pass
    const initW = Math.max(1, container.clientWidth);
    const initH = Math.max(1, container.clientHeight);
    this.rtMain = new THREE.WebGLRenderTarget(initW, initH, { samples: 0 });
    this.rtMacro = new THREE.WebGLRenderTarget(initW, initH, { samples: 0 });

    this.quadScene = new THREE.Scene();
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.portalMat = new THREE.ShaderMaterial({
      vertexShader: PORTAL_VERTEX,
      fragmentShader: PORTAL_FRAGMENT,
      uniforms: {
        tMain: { value: this.rtMain.texture },
        tMacro: { value: this.rtMacro.texture },
        uBlend: { value: 0.0 },
        uAspect: { value: initW / initH }
      },
      depthTest: false,
      depthWrite: false
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.portalMat);
    this.quadScene.add(quad);

    this.handleResize();
    this.setProgress(0);

    window.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private handleResize = (): void => {
    if (this.isDisposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.isMobile = window.innerWidth <= 768;

    const maxDpr = this.isMobile ? 1.75 : 2.0;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = `${width}px`;
    this.renderer.domElement.style.height = `${height}px`;

    const rw = Math.max(1, Math.floor(width * dpr));
    const rh = Math.max(1, Math.floor(height * dpr));
    this.rtMain.setSize(rw, rh);
    this.rtMacro.setSize(rw, rh);

    const aspect = width / height;
    this.mainCamera.aspect = aspect;
    this.mainCamera.updateProjectionMatrix();
    this.macroPortal.resize(aspect);
    this.portalMat.uniforms.uAspect.value = aspect;

    // Re-apply current progress cleanly without resetting state
    this.setProgress(this.currentProgress);
  };

  private handleVisibility = (): void => {
    this.isHidden = document.hidden;
    if (!this.isHidden) {
      this.lastTime = performance.now();
    }
  };

  /**
   * Deterministic state restoration for any scroll progress p in [0, 1].
   * Does not accumulate offsets; fully reversible in both directions.
   */
  public setProgress(p: number): void {
    this.currentProgress = clamp01(p);
    this.callbacks.onProgress?.(this.currentProgress);

    // 1. Dark studio -> light editorial background transition (87–100%)
    const lightMix = smoothstep(0.87, 1.0, this.currentProgress);
    this.tempBg.copy(this.darkBg).lerp(this.lightBg, lightMix);
    this.mainScene.background = this.tempBg;
    this.pedestalMat.color.copy(this.darkPedestalColor).lerp(this.lightPedestalColor, lightMix);
    this.pedestal.position.y = lerp(-9.2, -13.5, lightMix);
    this.lights.hemiLight.intensity = lerp(0.65, 1.25, lightMix);
    this.lights.keyLight.intensity = lerp(2.35, 2.05, lightMix);

    // 2. Smooth moving sweep light across glass & circular camera bezel
    const sweepAngle = lerp(-0.85, 1.35, this.currentProgress);
    this.lights.sweepLight.position.set(Math.sin(sweepAngle) * 10, 4.5 + Math.cos(sweepAngle * 1.4) * 3.0, 9.5);
    this.lights.sweepLight.intensity = lerp(20, 10, lightMix);

    // 3. Portal blend envelope (43–57% with peak at 50%)
    const portalIn = smoothstep(0.425, 0.495, this.currentProgress);
    const portalOut = 1.0 - smoothstep(0.505, 0.575, this.currentProgress);
    this.portalBlend = portalIn * portalOut;
    this.portalMat.uniforms.uBlend.value = this.portalBlend;
    if (this.portalBlend > 0.001) {
      const localT = clamp01((this.currentProgress - 0.425) / 0.15);
      this.macroPortal.setTransitionProgress(localT);
    }

    // 4. Internal architecture back-glass fade (56–72%)
    const hideBack = smoothstep(0.53, 0.58, this.currentProgress) * (1.0 - smoothstep(0.7, 0.75, this.currentProgress));
    if (!this.explorerActive) {
      this.phone.setBackGlassOpacity(1.0 - hideBack * 0.92);
    }

    // 5. Exploded assembly envelope (72–87%: open then reassemble smoothly)
    const expIn = smoothstep(0.71, 0.785, this.currentProgress);
    const expOut = 1.0 - smoothstep(0.805, 0.87, this.currentProgress);
    if (!this.explorerActive) {
      this.phone.setExplodeFactor(expIn * expOut);
    }

    // 6. Camera & phone transform (only driven directly by scroll when explorer not active)
    if (!this.explorerActive) {
      const kf = sampleCameraKeyframes(this.currentProgress, this.isMobile);
      this.mainCamera.fov = kf.fov;
      this.mainCamera.position.set(kf.position[0], kf.position[1], kf.position[2]);
      this.mainCamera.lookAt(kf.target[0], kf.target[1], kf.target[2]);
      this.mainCamera.updateProjectionMatrix();

      this.phone.root.rotation.set(kf.phoneRot[0], kf.phoneRot[1], kf.phoneRot[2]);
      this.phone.root.position.set(kf.phonePos[0], kf.phonePos[1], kf.phonePos[2]);
    }
  }

  public setExplorerActive(active: boolean): void {
    if (this.explorerActive === active) return;
    this.explorerActive = active;
    if (active) {
      // Seed orbit directly from final scroll frame for pixel-matched handoff
      this.orbitCurrentRotX = this.phone.root.rotation.x;
      this.orbitCurrentRotY = this.phone.root.rotation.y;
      this.orbitCurrentDist = this.mainCamera.position.z;
      this.orbitTargetRotX = this.orbitCurrentRotX;
      this.orbitTargetRotY = this.orbitCurrentRotY;
      this.orbitTargetDist = this.isMobile ? 35.0 : 31.5;
    } else {
      this.explorerExplodeTarget = 0;
      this.explorerBackOpacityTarget = 1;
      this.phone.setZoneHighlight('all');
      this.setProgress(this.currentProgress);
    }
  }

  public rotateExplorerBy(dx: number, dy: number): void {
    this.orbitTargetRotY += dx * 0.0085;
    this.orbitTargetRotX = Math.max(-1.1, Math.min(1.1, this.orbitTargetRotX + dy * 0.0075));
  }

  public zoomExplorerBy(delta: number): void {
    const minD = this.isMobile ? 16 : 12;
    const maxD = this.isMobile ? 42 : 34;
    this.orbitTargetDist = Math.max(minD, Math.min(maxD, this.orbitTargetDist + delta * 0.015));
  }

  public setViewPreset(preset: ExplorerViewPreset): void {
    if (preset === 'back') {
      this.orbitTargetRotX = -0.06;
      this.orbitTargetRotY = 0;
      this.orbitTargetDist = this.isMobile ? 30 : 22.5;
      this.explorerExplodeTarget = 0;
      this.explorerBackOpacityTarget = 1;
    } else if (preset === 'front') {
      this.orbitTargetRotX = -0.04;
      this.orbitTargetRotY = Math.PI;
      this.orbitTargetDist = this.isMobile ? 30 : 22.5;
      this.explorerExplodeTarget = 0;
      this.explorerBackOpacityTarget = 1;
    } else if (preset === 'side') {
      this.orbitTargetRotX = 0.02;
      this.orbitTargetRotY = Math.PI * 0.52;
      this.orbitTargetDist = this.isMobile ? 31 : 22.0;
      this.explorerExplodeTarget = 0;
      this.explorerBackOpacityTarget = 1;
    } else if (preset === 'cutaway') {
      this.orbitTargetRotX = -0.1;
      this.orbitTargetRotY = 0.62;
      this.orbitTargetDist = this.isMobile ? 35 : 26.5;
      this.explorerExplodeTarget = 0.72;
      this.explorerBackOpacityTarget = 0.28;
    }
  }

  public resetExplorerView(): void {
    this.setViewPreset('back');
    this.phone.setZoneHighlight('all');
  }

  public setColor(colorId: ColorId): void {
    this.phone.setColor(colorId);
  }

  public getColor(): ColorId {
    return this.phone.getColor();
  }

  public setZoneHighlight(zone: ZoneId): void {
    this.phone.setZoneHighlight(zone);
    if (zone === 'cooling' || zone === 'performance' || zone === 'battery') {
      this.explorerBackOpacityTarget = 0.16;
      this.explorerExplodeTarget = zone === 'cooling' ? 0.45 : 0.25;
      this.orbitTargetRotX = -0.08;
      this.orbitTargetRotY = 0.28;
      this.orbitTargetDist = this.isMobile ? 32 : 22.5;
    } else if (zone === 'cameras') {
      this.explorerBackOpacityTarget = 1;
      this.explorerExplodeTarget = 0;
      this.orbitTargetRotX = -0.06;
      this.orbitTargetRotY = -0.12;
      this.orbitTargetDist = this.isMobile ? 22 : 16;
    } else if (zone === 'display') {
      this.explorerBackOpacityTarget = 1;
      this.explorerExplodeTarget = 0;
      this.orbitTargetRotX = -0.04;
      this.orbitTargetRotY = Math.PI - 0.18;
      this.orbitTargetDist = this.isMobile ? 30 : 22.5;
    } else {
      this.explorerBackOpacityTarget = 1;
      this.explorerExplodeTarget = 0;
    }
  }

  public setCoolingHeatLevel(level: number): void {
    this.phone.setCoolingHeatLevel(level);
  }

  public setChargingGlow(level: number): void {
    this.phone.setChargingGlow(level);
  }

  public startDemo18s(): void {
    if (this.demoActive) return;
    this.demoActive = true;
    this.demoStartTime = performance.now();
    this.demoSavedColor = this.phone.getColor();
    this.setColor('emerald');
    this.setExplorerActive(false);
    this.callbacks.onDemoStateChange?.(true, 0);
  }

  public stopDemo(): void {
    if (!this.demoActive) return;
    this.demoActive = false;
    this.callbacks.onDemoStateChange?.(false, 0);
  }

  public isDemoRunning(): boolean {
    return this.demoActive;
  }

  public getSavedDemoColor(): ColorId {
    return this.demoSavedColor;
  }

  private loop = (now: number): void => {
    if (this.isDisposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    if (this.isHidden) return;

    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    // 1. Deterministic 18-second PrimeAI Demo playback
    if (this.demoActive) {
      const elapsed = (now - this.demoStartTime) / 1000;
      const p = clamp01(elapsed / 18.0);
      this.setProgress(p);

      // 14–16s: switch color to Silky Black during turn to front screen
      if (elapsed >= 14.0 && this.phone.getColor() !== 'black') {
        this.setColor('black');
      }

      this.callbacks.onDemoStateChange?.(true, elapsed);
      if (elapsed >= 18.0) {
        this.demoActive = false;
        this.callbacks.onDemoStateChange?.(false, 18.0);
      }
    }

    // 2. Smooth Explorer Orbit Interpolation
    const targetBlend = this.explorerActive ? 1 : 0;
    this.explorerBlend = lerp(this.explorerBlend, targetBlend, Math.min(1, dt * 6));
    if (this.explorerActive) {
      const ease = Math.min(1, dt * 8);
      this.orbitCurrentRotX = lerp(this.orbitCurrentRotX, this.orbitTargetRotX, ease);
      this.orbitCurrentRotY = lerp(this.orbitCurrentRotY, this.orbitTargetRotY, ease);
      this.orbitCurrentDist = lerp(this.orbitCurrentDist, this.orbitTargetDist, ease);
      this.explorerExplodeCurrent = lerp(this.explorerExplodeCurrent, this.explorerExplodeTarget, ease);
      this.explorerBackOpacityCurrent = lerp(this.explorerBackOpacityCurrent, this.explorerBackOpacityTarget, ease);

      this.phone.root.rotation.set(this.orbitCurrentRotX, this.orbitCurrentRotY, 0);
      this.phone.root.position.set(this.isMobile ? 0 : -5.6, this.isMobile ? 1.8 : 0.2, 0);
      this.phone.setExplodeFactor(this.explorerExplodeCurrent);
      this.phone.setBackGlassOpacity(this.explorerBackOpacityCurrent);

      this.mainCamera.position.set(0, 0, this.orbitCurrentDist);
      this.mainCamera.lookAt(0, 0, 0);
    }

    // 3. Render pass (single WebGLRenderer!)
    if (this.portalBlend > 0.001) {
      // Two-buffer seamless circular portal blend
      this.renderer.setRenderTarget(this.rtMain);
      this.renderer.render(this.mainScene, this.mainCamera);

      this.renderer.setRenderTarget(this.rtMacro);
      this.renderer.render(this.macroPortal.scene, this.macroPortal.camera);

      this.renderer.setRenderTarget(null);
      this.renderer.render(this.quadScene, this.quadCamera);
    } else {
      // Skip extra render target pass outside the transition zone for max FPS
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.mainScene, this.mainCamera);
    }
  };

  public dispose(): void {
    this.isDisposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.phone.dispose();
    this.lights.dispose();
    this.studioEnv.dispose();
    this.rtMain.dispose();
    this.rtMacro.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
