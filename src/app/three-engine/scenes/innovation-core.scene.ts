import * as THREE from 'three';
import { buildLogoMedallionAssembly, LogoMedallionAssembly } from '../geometry/core-geometry';
import { LogoDisintegration, TRAIL_SAMPLES } from '../effects/logo-disintegration';
import { createDoomsdayMaterials, DoomsdayMaterialSet } from '../materials/doomsday-materials';
import { createRoyalDoomsdayEnvironment } from '../utilities/environment-builder';
import { getRenderProfile, RenderProfile } from '../utilities/webgl-capabilities';

export interface JourneyAnchorTarget {
  readonly xPx: number;
  readonly yPx: number;
  readonly diameterPx: number;
}

export interface JourneyCanvasRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface JourneyAnchorSnapshot {
  readonly hero: JourneyAnchorTarget;
  /** Turning point on the left, in viewport px while About is settled. */
  readonly about: JourneyAnchorTarget;
  /** Where the last dust disappears on the right, in viewport px while Problem Domains is settled. */
  readonly domains: JourneyAnchorTarget;
  /** Share of the journey (0..1) at which About is settled. */
  readonly aboutProgress: number;
  /** Scroll distance in px from the hero to Problem Domains. */
  readonly travelScrollPx: number;
  readonly canvasRect: JourneyCanvasRect;
  readonly isCompact: boolean;
}

export interface InnovationCoreCallbacks {
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onTextureReady?: () => void;
}

const MEDALLION_WORLD_DIAMETER = 3.36;
const CAMERA_FOV_DEG = 36;
const CAMERA_Z = 10.5;
/** Share of the journey the logo travels intact before it starts to crumble. */
const DISSOLVE_START = 0.08;
/** How far the logo has dissolved at About: still readable on wide screens, mostly dust over phone text. */
const DISSOLVE_AT_ABOUT = { wide: 0.21, compact: 0.46 };
/** Share of the second leg after which the logo has reached the right; its last dust settles there. */
const ARRIVAL = 0.8;

/**
 * Hero 3D official logo (single persistent Three.js renderer on a sticky stage).
 * As the visitor scrolls, the medallion swings along an S: from its hero anchor on the right to About
 * on the left and back to the right at Problem Domains, slowly breaking into a trail of dust. Deterministic with scroll, so
 * scrolling back reassembles it on the way home.
 */
export class InnovationCoreSceneController {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly lightEnvTexture: THREE.Texture;
  private readonly darkEnvTexture: THREE.Texture;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly materials: DoomsdayMaterialSet;
  private readonly assembly: LogoMedallionAssembly;
  private readonly disintegration: LogoDisintegration;
  private readonly rimGoldLight: THREE.PointLight;
  private readonly rimBlueLight: THREE.PointLight;
  private readonly resizeObserver: ResizeObserver | null;
  private readonly intersectionObserver: IntersectionObserver | null;

  private themeMode: 'light' | 'dark' = 'light';

  private rafId: number | null = null;
  private disposed = false;
  private isVisible = true;
  private isTabVisible = true;
  private pointerX = 0;
  private pointerY = 0;
  private smoothedPointerX = 0;
  private smoothedPointerY = 0;
  private scrollProgress = 0;
  private anchors: JourneyAnchorSnapshot;
  private revealStartMs = performance.now();
  private clockStart = performance.now();

  private readonly onPointerMoveBound: (e: PointerEvent) => void;
  private readonly onVisibilityChangeBound: () => void;
  private readonly onContextLostBound: (e: Event) => void;
  private readonly onContextRestoredBound: () => void;

  constructor(
    private readonly container: HTMLElement,
    private readonly profile: RenderProfile,
    logoTextureUrl: string,
    initialAnchors: JourneyAnchorSnapshot,
    private readonly callbacks: InnovationCoreCallbacks = {},
    initialTheme: 'light' | 'dark' = 'light'
  ) {
    this.anchors = initialAnchors;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEG, width / height, 0.1, 60);
    this.camera.position.set(0, 0, CAMERA_Z);
    this.camera.lookAt(0, 0, 0);

    // Transparent canvas composited seamlessly over the hero
    this.renderer = new THREE.WebGLRenderer({
      antialias: profile.tier !== 'compact',
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(this.renderer.domElement);

    this.lightEnvTexture = createRoyalDoomsdayEnvironment(this.renderer, 'light');
    this.darkEnvTexture = createRoyalDoomsdayEnvironment(this.renderer, 'dark');
    this.scene.environment = initialTheme === 'dark' ? this.darkEnvTexture : this.lightEnvTexture;

    this.ambientLight = new THREE.AmbientLight(0xffffff, 1.05);
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x9ab0c9, 0.72);
    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
    this.keyLight.position.set(4.5, 6.5, 9.0);
    this.fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.78);
    this.fillLight.position.set(-5.0, -2.5, 7.0);

    this.rimGoldLight = new THREE.PointLight(0xd4af37, 5.5, 16, 1.4);
    this.rimGoldLight.position.set(2.5, 2.2, 1.4);

    this.rimBlueLight = new THREE.PointLight(0x168bff, 4.6, 15, 1.4);
    this.rimBlueLight.position.set(-2.6, -1.6, 1.8);

    this.scene.add(
      this.ambientLight,
      this.hemiLight,
      this.keyLight,
      this.fillLight,
      this.rimGoldLight,
      this.rimBlueLight
    );

    this.materials = createDoomsdayMaterials();
    this.assembly = buildLogoMedallionAssembly(this.materials, profile);
    this.scene.add(this.assembly.root);
    this.disintegration = new LogoDisintegration(
      this.assembly.medallionGroup,
      profile.tier === 'high' ? 190 : 110
    );
    this.applyThemeLighting(initialTheme);

    // Load single supplied official WebP artwork into front face UV map
    const resolvedLogoUrl =
      typeof document !== 'undefined' && document.baseURI
        ? new URL(logoTextureUrl, document.baseURI).href
        : logoTextureUrl;
    const loader = new THREE.TextureLoader();
    loader.load(resolvedLogoUrl, (texture) => {
      if (this.disposed) {
        texture.dispose();
        return;
      }
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      texture.anisotropy = Math.min(8, Math.max(1, maxAniso));
      this.assembly.setLogoTexture(texture);
      this.disintegration.setLogoImage(texture.image as CanvasImageSource);
      this.callbacks.onTextureReady?.();
      this.renderFrame();
    });

    this.onPointerMoveBound = (e: PointerEvent) => {
      const rect = this.container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      this.pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };

    this.onVisibilityChangeBound = () => {
      this.isTabVisible = document.visibilityState === 'visible';
      this.syncLoopState();
    };

    this.onContextLostBound = (event: Event) => {
      event.preventDefault();
      this.stopLoop();
      this.callbacks.onContextLost?.();
    };

    this.onContextRestoredBound = () => {
      this.callbacks.onContextRestored?.();
      this.syncLoopState();
    };

    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChangeBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    } else {
      this.resizeObserver = null;
    }

    if (typeof IntersectionObserver !== 'undefined') {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          this.isVisible = entries.some((entry) => entry.isIntersecting);
          this.syncLoopState();
        },
        { threshold: 0.01 }
      );
      this.intersectionObserver.observe(this.container);
    } else {
      this.intersectionObserver = null;
    }

    this.renderFrame();
    this.syncLoopState();
  }

  static createIfSupported(
    container: HTMLElement,
    isCompactViewport: boolean,
    prefersReducedMotion: boolean,
    logoTextureUrl: string,
    initialAnchors: JourneyAnchorSnapshot,
    callbacks: InnovationCoreCallbacks = {},
    initialTheme: 'light' | 'dark' = 'light'
  ): InnovationCoreSceneController | null {
    const profile = getRenderProfile(isCompactViewport, prefersReducedMotion);
    return new InnovationCoreSceneController(
      container,
      profile,
      logoTextureUrl,
      initialAnchors,
      callbacks,
      initialTheme
    );
  }

  setTheme(mode: 'light' | 'dark'): void {
    if (this.disposed || this.themeMode === mode) return;
    this.applyThemeLighting(mode);
    this.renderFrame();
  }

  private applyThemeLighting(mode: 'light' | 'dark'): void {
    this.themeMode = mode;
    const isDark = mode === 'dark';
    this.scene.environment = isDark ? this.darkEnvTexture : this.lightEnvTexture;
    this.ambientLight.intensity = isDark ? 0.62 : 1.05;
    this.hemiLight.intensity = isDark ? 0.48 : 0.72;
    this.hemiLight.groundColor.setHex(isDark ? 0x080f1c : 0x9ab0c9);
    this.keyLight.intensity = isDark ? 1.88 : 1.65;
    this.fillLight.intensity = isDark ? 0.65 : 0.78;
    this.rimGoldLight.intensity = isDark ? 10.5 : 5.5;
    this.rimGoldLight.color.setHex(isDark ? 0xf4d67b : 0xd4af37);
    this.rimBlueLight.intensity = isDark ? 8.8 : 4.6;
    this.rimBlueLight.color.setHex(isDark ? 0x48c9e8 : 0x168bff);
    this.materials.champagneGold.emissiveIntensity = isDark ? 0.24 : 0.16;
    this.materials.circuitLine.color.setHex(isDark ? 0x48c9e8 : 0x168bff);
    this.assembly.frontArtMaterial.envMapIntensity = isDark ? 0.72 : 0.95;
    const shadowMat = this.assembly.contactShadowMesh.material as THREE.MeshBasicMaterial;
    shadowMat.color.setHex(isDark ? 0x02060e : 0x0b1326);
    this.disintegration.setTheme(mode);
    this.container.dataset['logoTheme'] = mode;
  }

  updateAnchors(anchors: JourneyAnchorSnapshot): void {
    this.anchors = anchors;
    this.renderFrame();
  }

  setScrollProgress(progress: number): void {
    const clamped = Math.max(0, Math.min(1, progress));
    this.scrollProgress = clamped;
    this.syncLoopState();
    this.renderFrame();
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 300);
    const height = Math.max(this.container.clientHeight, 300);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.profile.maxDpr));
    this.renderer.setSize(width, height, false);
    this.renderFrame();
  }

  private syncLoopState(): void {
    if (this.disposed) return;
    const inActiveRange = this.scrollProgress < 0.996;
    if (!this.profile.continuousOrbit || !inActiveRange || !this.isVisible || !this.isTabVisible) {
      this.stopLoop();
      return;
    }
    this.startLoop();
  }

  private startLoop(): void {
    if (this.rafId !== null || this.disposed) return;
    const tick = () => {
      if (
        this.disposed ||
        !this.isVisible ||
        !this.isTabVisible ||
        this.scrollProgress >= 0.996
      ) {
        this.rafId = null;
        return;
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /** Dissolve for a journey progress: a little on the way to About, a pause there, the rest after it. */
  private dissolveAt(travel: number): number {
    const { aboutProgress } = this.anchors;
    const atAbout = this.dissolveAtAbout;
    if (travel <= DISSOLVE_START) return 0;
    if (travel < aboutProgress) {
      return atAbout * Math.pow((travel - DISSOLVE_START) / (aboutProgress - DISSOLVE_START), 1.5);
    }
    return atAbout + (1 - atAbout) * Math.pow((travel - aboutProgress) / (1 - aboutProgress), 1.7);
  }

  /** Inverse of dissolveAt */
  private travelAt(dissolve: number): number {
    const { aboutProgress } = this.anchors;
    const atAbout = this.dissolveAtAbout;
    if (dissolve < atAbout) {
      return DISSOLVE_START + (aboutProgress - DISSOLVE_START) * Math.pow(dissolve / atAbout, 1 / 1.5);
    }
    return (
      aboutProgress + (1 - aboutProgress) * Math.pow((dissolve - atAbout) / (1 - atAbout), 1 / 1.7)
    );
  }

  private get dissolveAtAbout(): number {
    return this.anchors.isCompact ? DISSOLVE_AT_ABOUT.compact : DISSOLVE_AT_ABOUT.wide;
  }

  /** Point on the S for a journey progress; both legs ease in and out, so the turn at About is soft. */
  private pathAt(travel: number): { xPx: number; yPx: number; diameterPx: number; swing: number } {
    const { hero, about, domains, aboutProgress } = this.anchors;
    const firstLeg = travel < aboutProgress;
    const from = firstLeg ? hero : about;
    const to = firstLeg ? about : domains;
    const t = firstLeg ? travel / aboutProgress : Math.min(1, (travel - aboutProgress) / ((1 - aboutProgress) * ARRIVAL));
    const ease = t * t * (3 - 2 * t);
    const arc = Math.sin(t * Math.PI) ** 2;
    const sag = this.anchors.canvasRect.height * (firstLeg ? 0.07 : 0.15);
    return {
      xPx: from.xPx + (to.xPx - from.xPx) * ease,
      yPx: from.yPx + (to.yPx - from.yPx) * ease + sag * arc,
      diameterPx: from.diameterPx + (to.diameterPx - from.diameterPx) * ease,
      // Leans into the direction of travel: positive to the left, negative to the right
      swing: arc * (firstLeg ? 1 : -1),
    };
  }

  /** Path sampled over the dissolve, so each grain knows where on the S it broke off. */
  private updateTrail(): void {
    for (let i = 0; i < TRAIL_SAMPLES; i++) {
      const point = this.pathAt(this.travelAt(i / (TRAIL_SAMPLES - 1)));
      this.disintegration.setTrailPoint(i, point.xPx, point.yPx);
    }
  }

  private renderFrame(): void {
    const now = performance.now();
    const elapsed = (now - this.clockStart) * 0.001;
    const motionFactor = this.profile.continuousOrbit ? 1 : 0;

    // Controlled 650ms initial entrance settle (no continuous spinning)
    const rawReveal = this.profile.continuousOrbit
      ? Math.min(1, (now - this.revealStartMs) / 720)
      : 1;
    const revealEase = 1 - Math.pow(1 - rawReveal, 3);

    // Damped cursor micro-tilt only while the logo is at rest
    this.smoothedPointerX += (this.pointerX - this.smoothedPointerX) * 0.06;
    this.smoothedPointerY += (this.pointerY - this.smoothedPointerY) * 0.06;
    const pointerWeight = Math.max(0, 1 - this.scrollProgress * 12) * motionFactor;

    const travel = this.scrollProgress;
    const dissolve = this.dissolveAt(travel);
    const point = this.pathAt(travel);
    const pose = {
      xPx: point.xPx,
      yPx: point.yPx,
      z: 0.25,
      diameterPx: point.diameterPx,
      rotX: 0.04 + Math.abs(point.swing) * 0.16,
      rotY: -0.1 + point.swing * 0.66 + Math.min(1, travel * 3) * 0.12,
      rotZ: point.swing * 0.2,
    };

    // Canvas-relative NDC -> Three.js PerspectiveCamera ray-plane projection onto Z = pose.z
    const cr = this.anchors.canvasRect;
    const cw = Math.max(cr.width || this.container.clientWidth, 300);
    const ch = Math.max(cr.height || this.container.clientHeight, 300);
    const ndcX = ((pose.xPx - cr.left) / cw) * 2 - 1;
    const ndcY = -(((pose.yPx - cr.top) / ch) * 2 - 1);

    const unprojected = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(this.camera);
    const rayDir = unprojected.sub(this.camera.position).normalize();
    const rayT = (pose.z - this.camera.position.z) / rayDir.z;
    const targetWorld = this.camera.position.clone().addScaledVector(rayDir, rayT);

    const d = Math.max(1.5, CAMERA_Z - pose.z);
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV_DEG) / 2) * d;
    const pxPerUnit = ch / visH;
    const entranceScale = 0.92 + 0.08 * revealEase;
    const worldScale = (pose.diameterPx / (MEDALLION_WORLD_DIAMETER * pxPerUnit)) * entranceScale;

    // Gentle hover micro-float only while the logo is at rest
    const hoverWeight = Math.max(0, 1 - this.scrollProgress * 12) * motionFactor;
    const hoverYFloat = Math.sin(elapsed * 1.4) * 0.02 * hoverWeight;

    const rotX = pose.rotX + (1 - revealEase) * 0.12 - this.smoothedPointerY * 0.07 * pointerWeight;
    const rotY = pose.rotY + (1 - revealEase) * 0.22 + this.smoothedPointerX * 0.09 * pointerWeight;

    const worldX = targetWorld.x;
    const worldY = targetWorld.y + hoverYFloat;

    this.assembly.medallionGroup.position.set(worldX, worldY, pose.z);
    this.assembly.medallionGroup.rotation.set(rotX, rotY, pose.rotZ);
    this.assembly.medallionGroup.scale.setScalar(worldScale);

    this.updateTrail();
    this.disintegration.update(
      dissolve,
      pose.diameterPx * this.renderer.getPixelRatio(),
      pose.diameterPx / MEDALLION_WORLD_DIAMETER
    );

    // Keep shadow aligned closely beneath emblem bottom rim & scaled to Y tilt
    const rimCosY = Math.max(0.45, Math.abs(Math.cos(rotY)));
    this.assembly.contactShadowMesh.position.set(
      worldX,
      worldY - worldScale * (1.76 + Math.abs(Math.sin(rotX)) * 0.08),
      pose.z - 0.16
    );
    this.assembly.contactShadowMesh.scale.set(worldScale * 0.92 * rimCosY, worldScale * 0.28, 1);
    const shadowMat = this.assembly.contactShadowMesh.material as THREE.MeshBasicMaterial;
    const shadowBase = this.themeMode === 'dark' ? 0.38 : 0.14;
    shadowMat.opacity = shadowBase * Math.max(0, 1 - travel * 8);

    // Hero atmospheric circuit deck & particles stay localized strictly inside Hero right visual zone
    const heroBgFade = Math.max(0, 1 - this.scrollProgress * 5);
    this.assembly.backdropGroup.visible = !this.anchors.isCompact && heroBgFade > 0.02;
    this.assembly.setBackdropFade(heroBgFade);
    this.assembly.backdropGroup.position.set(worldX, worldY - 1.9, -2.55);
    this.assembly.circuitDeck.rotation.z = elapsed * 0.035 * motionFactor;
    this.assembly.particles.rotation.y = elapsed * 0.035 * motionFactor;
    this.assembly.contactShadowMesh.visible = !this.anchors.isCompact;

    // Reverse/adjust rim light sweep coherently with emblem world position
    this.rimGoldLight.position.set(worldX + 2.2, worldY + 1.8, pose.z + 1.4);
    this.rimBlueLight.position.set(worldX - 2.3, worldY - 1.4, pose.z + 1.6);
    // Turned to the right, the face would mirror the lights on the left straight into the camera
    const isDark = this.themeMode === 'dark';
    const glare = Math.min(1, Math.max(0, -point.swing) * 8);
    this.rimBlueLight.intensity = (isDark ? 8.8 : 4.6) * (1 - 0.85 * glare);
    this.fillLight.intensity = (isDark ? 0.65 : 0.78) * (1 - 0.95 * glare);

    // Export actual camera-projected pixel coordinates + world telemetry for strict E2E alignment verification
    const projVec = new THREE.Vector3(worldX, worldY, pose.z).project(this.camera);
    const screenPxX = cr.left + (projVec.x * 0.5 + 0.5) * cw;
    const screenPxY = cr.top + (-projVec.y * 0.5 + 0.5) * ch;

    const ds = this.container.dataset;
    ds['journeyProgress'] = this.scrollProgress.toFixed(4);
    ds['logoDissolve'] = dissolve.toFixed(4);
    ds['aboutProgress'] = this.anchors.aboutProgress.toFixed(4);
    ds['travelScrollPx'] = String(this.anchors.travelScrollPx);
    ds['logoX'] = worldX.toFixed(3);
    ds['logoY'] = worldY.toFixed(3);
    ds['logoZ'] = pose.z.toFixed(3);
    ds['logoRotX'] = rotX.toFixed(3);
    ds['logoRotY'] = rotY.toFixed(3);
    ds['logoScale'] = worldScale.toFixed(3);
    ds['logoScreenX'] = screenPxX.toFixed(2);
    ds['logoScreenY'] = screenPxY.toFixed(2);
    ds['logoDiameterPx'] = (pose.diameterPx * entranceScale).toFixed(1);

    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();

    window.removeEventListener('pointermove', this.onPointerMoveBound);
    document.removeEventListener('visibilitychange', this.onVisibilityChangeBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();

    this.disintegration.dispose();
    this.assembly.dispose();
    this.materials.disposeAll();
    this.lightEnvTexture.dispose();
    this.darkEnvTexture.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
