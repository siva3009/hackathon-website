import * as THREE from 'three';
import { buildLogoMedallionAssembly, LogoMedallionAssembly } from '../geometry/core-geometry';
import { LogoDisintegration } from '../effects/logo-disintegration';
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
  /** Where the last of the logo disappears, in viewport px. */
  readonly about: JourneyAnchorTarget;
  /** Scroll distance in px over which the logo travels to About and dissolves completely. */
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
const DISSOLVE_START = 0.1;

/**
 * Hero 3D official logo (single persistent Three.js renderer on a sticky stage).
 * As the visitor scrolls, the medallion travels from its hero anchor towards About while it slowly
 * breaks into a trail of dust, and is gone when About settles. Deterministic with scroll, so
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
    const pointerWeight = Math.max(0, 1 - this.scrollProgress * 6) * motionFactor;

    const travel = this.scrollProgress;
    const dissolve = Math.pow(Math.max(0, (travel - DISSOLVE_START) / (1 - DISSOLVE_START)), 1.3);
    const { hero, about } = this.anchors;
    const ease = travel * travel * (3 - 2 * travel);
    const pose = {
      xPx: hero.xPx + (about.xPx - hero.xPx) * ease,
      yPx: hero.yPx + (about.yPx - hero.yPx) * ease,
      z: 0.25,
      diameterPx: hero.diameterPx + (about.diameterPx - hero.diameterPx) * ease,
      rotX: 0.04 + Math.sin(travel * Math.PI) * 0.14,
      rotY: -0.1 + Math.sin(travel * Math.PI) * 0.6 + travel * 0.2,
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
    const hoverWeight = Math.max(0, 1 - this.scrollProgress * 6) * motionFactor;
    const hoverYFloat = Math.sin(elapsed * 1.4) * 0.02 * hoverWeight;

    const rotX = pose.rotX + (1 - revealEase) * 0.12 - this.smoothedPointerY * 0.07 * pointerWeight;
    const rotY = pose.rotY + (1 - revealEase) * 0.22 + this.smoothedPointerX * 0.09 * pointerWeight;

    const worldX = targetWorld.x;
    const worldY = targetWorld.y + hoverYFloat;

    this.assembly.medallionGroup.position.set(worldX, worldY, pose.z);
    this.assembly.medallionGroup.rotation.set(rotX, rotY, 0);
    this.assembly.medallionGroup.scale.setScalar(worldScale);

    // Way back to the hero in medallion units, so loose grains stay behind as a trail
    const unitPx = pose.diameterPx / MEDALLION_WORLD_DIAMETER;
    this.disintegration.update(
      dissolve,
      pose.diameterPx * this.renderer.getPixelRatio(),
      (hero.xPx - about.xPx) / unitPx,
      (about.yPx - hero.yPx) / unitPx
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
    shadowMat.opacity = shadowBase * Math.max(0, 1 - travel * 4);

    // Hero atmospheric circuit deck & particles stay localized strictly inside Hero right visual zone
    const heroBgFade = Math.max(0, 1 - this.scrollProgress * 2.5);
    this.assembly.backdropGroup.visible = !this.anchors.isCompact && heroBgFade > 0.02;
    this.assembly.setBackdropFade(heroBgFade);
    this.assembly.backdropGroup.position.set(worldX, worldY - 1.9, -2.55);
    this.assembly.circuitDeck.rotation.z = elapsed * 0.035 * motionFactor;
    this.assembly.particles.rotation.y = elapsed * 0.035 * motionFactor;
    this.assembly.contactShadowMesh.visible = !this.anchors.isCompact;

    // Reverse/adjust rim light sweep coherently with emblem world position
    this.rimGoldLight.position.set(worldX + 2.2, worldY + 1.8, pose.z + 1.4);
    this.rimBlueLight.position.set(worldX - 2.3, worldY - 1.4, pose.z + 1.6);

    // Export actual camera-projected pixel coordinates + world telemetry for strict E2E alignment verification
    const projVec = new THREE.Vector3(worldX, worldY, pose.z).project(this.camera);
    const screenPxX = cr.left + (projVec.x * 0.5 + 0.5) * cw;
    const screenPxY = cr.top + (-projVec.y * 0.5 + 0.5) * ch;

    const ds = this.container.dataset;
    ds['journeyProgress'] = this.scrollProgress.toFixed(4);
    ds['logoDissolve'] = dissolve.toFixed(4);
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
