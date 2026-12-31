import * as THREE from 'three';
import { createRoyalDoomsdayEnvironment } from '../utilities/environment-builder';
import { getRenderProfile, RenderProfile } from '../utilities/webgl-capabilities';

export interface PrizeTrophiesCallbacks {
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

interface TrophyRig {
  readonly podiumGroup: THREE.Group;
  readonly trophyGroup: THREE.Group;
  readonly baseY: number;
  readonly podiumFinalY: number;
  readonly trophyBaseY: number;
}

/**
 * Scroll Animation 02: Three Original Metallic Trophies & Architectural Podiums.
 * - 0–30%: Podiums rise smoothly into architectural position
 * - 30–65%: Champagne gold, polished silver, and metallic bronze trophies emerge with rotation
 * - 65–100%: Emerald energy channels and rim illumination peak
 */
export class PrizeTrophiesSceneController {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly lightEnvTexture: THREE.Texture;
  private readonly darkEnvTexture: THREE.Texture;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private platinumMat!: THREE.MeshStandardMaterial;
  private readonly disposableGeometries: THREE.BufferGeometry[] = [];
  private readonly disposableMaterials: THREE.Material[] = [];

  private readonly stageRoot = new THREE.Group();
  private readonly rigs: TrophyRig[] = [];
  private readonly emeraldGlowMat: THREE.MeshStandardMaterial;
  private readonly emeraldPointLight: THREE.PointLight;

  private readonly resizeObserver: ResizeObserver | null;
  private readonly intersectionObserver: IntersectionObserver | null;

  private scrollProgress = 1;
  private isVisible = true;
  private disposed = false;
  private themeMode: 'light' | 'dark' = 'light';

  private readonly onContextLostBound: (e: Event) => void;
  private readonly onContextRestoredBound: () => void;

  constructor(
    private readonly container: HTMLElement,
    private readonly profile: RenderProfile,
    private readonly callbacks: PrizeTrophiesCallbacks = {},
    initialTheme: 'light' | 'dark' = 'light'
  ) {
    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 260);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf8fafc);
    this.scene.fog = new THREE.FogExp2(0xf8fafc, 0.036);

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 45);
    this.camera.position.set(0, 1.85, 8.6);
    this.camera.lookAt(0, 0.5, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: profile.tier !== 'compact',
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(this.renderer.domElement);

    this.lightEnvTexture = createRoyalDoomsdayEnvironment(this.renderer, 'light');
    this.darkEnvTexture = createRoyalDoomsdayEnvironment(this.renderer, 'dark');
    this.scene.environment = initialTheme === 'dark' ? this.darkEnvTexture : this.lightEnvTexture;

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.98);
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xb8c7d9, 0.95);
    this.keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    this.keyLight.position.set(5, 9, 7);
    this.fillLight = new THREE.DirectionalLight(0xf4d67b, 1.0);
    this.fillLight.position.set(-6, 5, 4);

    this.emeraldPointLight = new THREE.PointLight(0x168bff, 2.8, 14, 1.5);
    this.emeraldPointLight.position.set(0, 1.4, 2.4);
    this.scene.add(
      this.ambientLight,
      this.hemiLight,
      this.keyLight,
      this.fillLight,
      this.emeraldPointLight
    );

    this.emeraldGlowMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x168bff,
        emissive: 0x48c9e8,
        emissiveIntensity: 1.0,
        roughness: 0.18,
        metalness: 0.22,
      })
    );

    this.buildStage();
    this.scene.add(this.stageRoot);
    this.applyTheme(initialTheme);

    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost?.();
    };
    this.onContextRestoredBound = () => {
      this.callbacks.onContextRestored?.();
      this.renderAtProgress(this.scrollProgress);
    };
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
          if (this.isVisible) {
            this.renderAtProgress(this.scrollProgress);
          }
        },
        { threshold: 0.05 }
      );
      this.intersectionObserver.observe(this.container);
    } else {
      this.intersectionObserver = null;
    }

    // Start in settled view if motion is reduced / compact, otherwise ready for scrub
    this.renderAtProgress(profile.continuousOrbit ? 0.2 : 1);
  }

  static create(
    container: HTMLElement,
    isCompactViewport: boolean,
    prefersReducedMotion: boolean,
    callbacks: PrizeTrophiesCallbacks = {},
    initialTheme: 'light' | 'dark' = 'light'
  ): PrizeTrophiesSceneController {
    return new PrizeTrophiesSceneController(
      container,
      getRenderProfile(isCompactViewport, prefersReducedMotion),
      callbacks,
      initialTheme
    );
  }

  setTheme(mode: 'light' | 'dark'): void {
    if (this.disposed || this.themeMode === mode) return;
    this.applyTheme(mode);
    if (this.isVisible) {
      this.renderAtProgress(this.scrollProgress);
    }
  }

  private applyTheme(mode: 'light' | 'dark'): void {
    this.themeMode = mode;
    const isDark = mode === 'dark';
    const bgHex = isDark ? 0x121e30 : 0xf8fafc;
    (this.scene.background as THREE.Color).setHex(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, isDark ? 0.044 : 0.036);
    this.scene.environment = isDark ? this.darkEnvTexture : this.lightEnvTexture;
    this.ambientLight.intensity = isDark ? 0.56 : 0.98;
    this.hemiLight.intensity = isDark ? 0.52 : 0.95;
    this.hemiLight.groundColor.setHex(isDark ? 0x080f1c : 0xb8c7d9);
    this.keyLight.intensity = isDark ? 2.4 : 2.2;
    this.fillLight.intensity = isDark ? 1.75 : 1.0;
    if (this.platinumMat) {
      this.platinumMat.color.setHex(isDark ? 0x19283d : 0xf1f5f9);
    }
    this.container.dataset['trophiesTheme'] = mode;
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.disposableGeometries.push(geo);
    return geo;
  }

  private trackMat<T extends THREE.Material>(mat: T): T {
    this.disposableMaterials.push(mat);
    return mat;
  }

  private buildStage(): void {
    this.platinumMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        metalness: 0.48,
        roughness: 0.28,
        envMapIntensity: 1.15,
      })
    );
    const platinumMat = this.platinumMat;
    const titaniumMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.84,
        roughness: 0.22,
        envMapIntensity: 1.35,
      })
    );
    const carbonDetailMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x171717,
        metalness: 0.72,
        roughness: 0.36,
      })
    );
    const graphiteGrooveMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x343a38,
        metalness: 0.76,
        roughness: 0.3,
      })
    );
    const contactShadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x171717,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      })
    );

    // Base architectural platform
    const stageDeck = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(5.1, 5.45, 0.22, 48)),
      platinumMat
    );
    stageDeck.position.y = -1.25;
    const stageRim = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(5.12, 0.024, 10, 64)),
      this.emeraldGlowMat
    );
    stageRim.rotation.x = Math.PI / 2;
    stageRim.position.y = -1.14;
    this.stageRoot.add(stageDeck, stageRim);

    const champagneGoldMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4d67b,
        emissive: 0xa67c20,
        emissiveIntensity: 0.18,
        metalness: 0.95,
        roughness: 0.14,
        envMapIntensity: 1.75,
      })
    );
    const polishedSilverMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: 0x152a49,
        emissiveIntensity: 0.06,
        metalness: 0.96,
        roughness: 0.12,
        envMapIntensity: 1.55,
      })
    );
    const metallicBronzeMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcd8e5e,
        emissive: 0x3b2210,
        emissiveIntensity: 0.1,
        metalness: 0.88,
        roughness: 0.22,
        envMapIntensity: 1.4,
      })
    );
    const navyTrimMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x152a49,
        emissive: 0x0b1326,
        emissiveIntensity: 0.15,
        metalness: 0.78,
        roughness: 0.26,
        envMapIntensity: 1.2,
      })
    );

    const specs = [
      { rank: 2, x: -2.45, podiumHeight: 1.05, trophyScale: 0.88, mat: polishedSilverMat },
      { rank: 1, x: 0, podiumHeight: 1.52, trophyScale: 1.08, mat: champagneGoldMat },
      { rank: 3, x: 2.45, podiumHeight: 0.78, trophyScale: 0.82, mat: metallicBronzeMat },
    ];

    for (const spec of specs) {
      const podiumGroup = new THREE.Group();
      const podiumFinalY = -1.14 + spec.podiumHeight * 0.5;
      podiumGroup.position.set(spec.x, podiumFinalY, 0);

      const pedestal = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.95, 1.08, spec.podiumHeight, 8)),
        titaniumMat
      );
      const topPlate = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.98, 0.98, 0.07, 8)),
        platinumMat
      );
      topPlate.position.y = spec.podiumHeight * 0.5;

      const seamRing = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.99, 0.99, 0.035, 8)),
        carbonDetailMat
      );
      seamRing.position.y = spec.podiumHeight * 0.5 - 0.06;

      const baseGroove = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 0.05, 8)),
        navyTrimMat
      );
      baseGroove.position.y = -spec.podiumHeight * 0.5 + 0.02;

      const podiumShadow = new THREE.Mesh(
        this.trackGeo(new THREE.CircleGeometry(1.24, 32)),
        contactShadowMat
      );
      podiumShadow.rotation.x = -Math.PI / 2;
      podiumShadow.position.y = -spec.podiumHeight * 0.5 + 0.004;

      const glowStrip = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(0.97, 0.018, 10, 40)),
        this.emeraldGlowMat
      );
      glowStrip.rotation.x = Math.PI / 2;
      glowStrip.position.y = spec.podiumHeight * 0.5 + 0.04;

      podiumGroup.add(pedestal, topPlate, seamRing, baseGroove, podiumShadow, glowStrip);

      // Original Geometric Trophy Sculpture
      const trophyGroup = new THREE.Group();
      const trophyBaseY = -1.14 + spec.podiumHeight + 0.08;
      trophyGroup.position.set(spec.x, trophyBaseY, 0);
      trophyGroup.scale.setScalar(spec.trophyScale);

      const plinth = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 0.24, 8)),
        carbonDetailMat
      );
      plinth.position.y = 0.12;

      const stem = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.11, 0.22, 0.55, 8)),
        spec.mat
      );
      stem.position.y = 0.52;

      const collar = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(0.28, 0.025, 10, 32)),
        this.emeraldGlowMat
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.8;

      // Angular faceted championship crown / chalice crest
      const cupBody = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.56, 0.22, 0.82, 8)),
        spec.mat
      );
      cupBody.position.y = 1.24;

      const innerCrystal = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(0.26, 0)),
        this.emeraldGlowMat
      );
      innerCrystal.position.y = 1.72;

      const crestRing = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(0.54, 0.036, 12, 40)),
        spec.mat
      );
      crestRing.rotation.x = Math.PI / 2.8;
      crestRing.position.y = 1.48;

      trophyGroup.add(plinth, stem, collar, cupBody, innerCrystal, crestRing);
      this.stageRoot.add(podiumGroup, trophyGroup);

      this.rigs.push({
        podiumGroup,
        trophyGroup,
        baseY: podiumFinalY - 0.45,
        podiumFinalY,
        trophyBaseY,
      });
    }
  }

  setScrollProgress(progress: number): void {
    const clamped = Math.max(0, Math.min(1, progress));
    this.scrollProgress = clamped;
    if (this.isVisible && !this.disposed) {
      this.renderAtProgress(clamped);
    }
  }

  private renderAtProgress(progress: number): void {
    // 0–30%: Podiums rise smoothly into position
    const p1 = Math.max(0, Math.min(1, progress / 0.3));
    const easeP1 = 1 - Math.pow(1 - p1, 3);

    // 30–65%: Trophy models emerge with controlled rotation
    const p2 = Math.max(0, Math.min(1, (progress - 0.3) / 0.35));
    const easeP2 = 1 - Math.pow(1 - p2, 3);

    // 65–100%: Emerald illumination peaks
    const p3 = Math.max(0, Math.min(1, (progress - 0.65) / 0.35));

    for (let i = 0; i < this.rigs.length; i++) {
      const rig = this.rigs[i];
      rig.podiumGroup.position.y =
        rig.baseY + (rig.podiumFinalY - rig.baseY) * easeP1;

      const trophyScaleFactor = 0.68 + easeP2 * 0.32;
      const baseScale = i === 1 ? 1.08 : i === 0 ? 0.88 : 0.82;
      rig.trophyGroup.scale.setScalar(baseScale * trophyScaleFactor);
      rig.trophyGroup.position.y =
        rig.trophyBaseY - (1 - easeP2) * 0.28 - (1 - easeP1) * 0.45;
      rig.trophyGroup.rotation.y = (1 - easeP2) * -Math.PI * 0.85 + p3 * 0.22;
      rig.trophyGroup.visible = true;
    }

    this.emeraldGlowMat.emissiveIntensity = 0.65 + p3 * 1.45;
    this.emeraldPointLight.intensity = 1.6 + p3 * 3.8;

    this.camera.position.set(0, 2.05 - p1 * 0.2, 9.0 - p2 * 0.55);
    this.camera.lookAt(0, 0.35, 0);

    this.renderer.render(this.scene, this.camera);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 280);
    const height = Math.max(this.container.clientHeight, 260);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.profile.maxDpr));
    this.renderer.setSize(width, height, false);
    this.renderAtProgress(this.scrollProgress);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();

    for (const geo of this.disposableGeometries) geo.dispose();
    for (const mat of this.disposableMaterials) mat.dispose();
    this.lightEnvTexture.dispose();
    this.darkEnvTexture.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
