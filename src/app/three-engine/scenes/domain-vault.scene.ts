import * as THREE from 'three';
import { createDoomsdayMaterials, DoomsdayMaterialSet } from '../materials/doomsday-materials';
import { createRoyalDoomsdayEnvironment } from '../utilities/environment-builder';
import { getRenderProfile, RenderProfile } from '../utilities/webgl-capabilities';

export interface DomainVaultCallbacks {
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

/**
 * Scroll Animation 01: Technology Vault Artifact.
 * Renders on-demand during scroll scrub and resize so it consumes zero GPU
 * frames when idle or offscreen.
 */
export class DomainVaultSceneController {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly lightEnvTexture: THREE.Texture;
  private readonly darkEnvTexture: THREE.Texture;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly goldRimLight: THREE.DirectionalLight;
  private readonly materials: DoomsdayMaterialSet;
  private readonly disposableGeometries: THREE.BufferGeometry[] = [];
  private readonly carbonSeamMat: THREE.MeshStandardMaterial;
  private readonly innerCoreMat: THREE.MeshStandardMaterial;
  private readonly coreGlowLight: THREE.PointLight;
  private themeMode: 'light' | 'dark' = 'light';

  private readonly vaultRoot = new THREE.Group();
  private readonly topHousing = new THREE.Group();
  private readonly bottomHousing = new THREE.Group();
  private readonly quadrantPlates: THREE.Group[] = [];
  private readonly waferGroup = new THREE.Group();
  private readonly innerEmeraldGroup = new THREE.Group();
  private readonly outerHalo = new THREE.Group();

  private readonly resizeObserver: ResizeObserver | null;
  private readonly intersectionObserver: IntersectionObserver | null;

  private scrollProgress = 0.25;
  private isVisible = true;
  private disposed = false;

  private readonly onContextLostBound: (e: Event) => void;
  private readonly onContextRestoredBound: () => void;

  constructor(
    private readonly container: HTMLElement,
    private readonly profile: RenderProfile,
    private readonly callbacks: DomainVaultCallbacks = {},
    initialTheme: 'light' | 'dark' = 'light'
  ) {
    const width = Math.max(container.clientWidth, 260);
    const height = Math.max(container.clientHeight, 260);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf1f4f8);
    this.scene.fog = new THREE.FogExp2(0xf1f4f8, 0.045);

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    this.camera.position.set(0, 1.25, 6.2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: profile.tier !== 'compact',
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(this.renderer.domElement);

    this.lightEnvTexture = createRoyalDoomsdayEnvironment(this.renderer, 'light');
    this.darkEnvTexture = createRoyalDoomsdayEnvironment(this.renderer, 'dark');
    this.scene.environment = initialTheme === 'dark' ? this.darkEnvTexture : this.lightEnvTexture;
    this.materials = createDoomsdayMaterials();

    this.carbonSeamMat = new THREE.MeshStandardMaterial({
      color: 0x171717,
      metalness: 0.72,
      roughness: 0.36,
    });

    this.innerCoreMat = new THREE.MeshStandardMaterial({
      color: 0x168bff,
      emissive: 0x48c9e8,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.15,
    });

    this.ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x48c9e8, 0.85);
    this.keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    this.keyLight.position.set(4, 7, 6);
    this.goldRimLight = new THREE.DirectionalLight(0xf4d67b, 1.15);
    this.goldRimLight.position.set(-5, 3, -4);
    this.coreGlowLight = new THREE.PointLight(0x168bff, 2.4, 10, 1.5);
    this.coreGlowLight.position.set(0, 0.2, 0.8);
    this.scene.add(
      this.ambientLight,
      this.hemiLight,
      this.keyLight,
      this.goldRimLight,
      this.coreGlowLight
    );

    this.buildVaultArtifact();
    this.scene.add(this.vaultRoot);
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

    // Default calm resting angle for reduced motion or initial view
    this.renderAtProgress(profile.continuousOrbit ? 0.15 : 0.55);
  }

  static create(
    container: HTMLElement,
    isCompactViewport: boolean,
    prefersReducedMotion: boolean,
    callbacks: DomainVaultCallbacks = {},
    initialTheme: 'light' | 'dark' = 'light'
  ): DomainVaultSceneController {
    return new DomainVaultSceneController(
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
    const bgHex = isDark ? 0x121e30 : 0xf1f4f8;
    (this.scene.background as THREE.Color).setHex(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, isDark ? 0.05 : 0.045);
    this.scene.environment = isDark ? this.darkEnvTexture : this.lightEnvTexture;
    this.ambientLight.intensity = isDark ? 0.56 : 1.0;
    this.hemiLight.intensity = isDark ? 0.5 : 0.85;
    this.keyLight.intensity = isDark ? 2.25 : 2.0;
    this.goldRimLight.intensity = isDark ? 1.85 : 1.15;
    this.materials.champagneGold.emissiveIntensity = isDark ? 0.24 : 0.16;
    this.container.dataset['vaultTheme'] = mode;
  }

  private track<T extends THREE.BufferGeometry>(geo: T): T {
    this.disposableGeometries.push(geo);
    return geo;
  }

  private buildVaultArtifact(): void {
    // 1. Central Glowing Emerald Semiconductor Core
    const coreCrystal = new THREE.Mesh(
      this.track(new THREE.OctahedronGeometry(0.62, 0)),
      this.innerCoreMat
    );
    const pathwayRing1 = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.88, 0.022, 12, 48)),
      this.materials.energyChannel
    );
    pathwayRing1.rotation.x = Math.PI / 2;

    const pathwayRing2 = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.76, 0.018, 12, 40)),
      this.materials.energyChannel
    );
    pathwayRing2.rotation.y = Math.PI / 3;

    this.innerEmeraldGroup.add(coreCrystal, pathwayRing1, pathwayRing2);
    this.vaultRoot.add(this.innerEmeraldGroup);

    // 2. Semiconductor Wafer & Carbon Seam Disc
    const waferDisc = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(1.36, 1.36, 0.09, 8)),
      this.materials.brushedTitanium
    );
    const waferSeam = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(1.37, 0.018, 10, 48)),
      this.carbonSeamMat
    );
    waferSeam.rotation.x = Math.PI / 2;

    const traceGeo = this.track(new THREE.BoxGeometry(0.06, 0.12, 1.9));
    for (let i = 0; i < 4; i++) {
      const trace = new THREE.Mesh(traceGeo, this.materials.energyChannel);
      trace.rotation.y = (i / 4) * Math.PI;
      this.waferGroup.add(trace);
    }
    this.waferGroup.add(waferDisc, waferSeam);
    this.vaultRoot.add(this.waferGroup);

    // 3. Upper & Lower Separable Metallic Vault Caps
    const capGeo = this.track(new THREE.CylinderGeometry(0.75, 1.28, 0.34, 8));
    const seamCollarGeo = this.track(new THREE.CylinderGeometry(1.3, 1.3, 0.05, 8));

    const topCap = new THREE.Mesh(capGeo, this.materials.polishedChrome);
    topCap.position.y = 0.28;
    const topSeam = new THREE.Mesh(seamCollarGeo, this.carbonSeamMat);
    topSeam.position.y = 0.12;
    this.topHousing.add(topCap, topSeam);

    const botCap = new THREE.Mesh(capGeo, this.materials.polishedChrome);
    botCap.rotation.x = Math.PI;
    botCap.position.y = -0.28;
    const botSeam = new THREE.Mesh(seamCollarGeo, this.carbonSeamMat);
    botSeam.position.y = -0.12;
    this.bottomHousing.add(botCap, botSeam);

    this.vaultRoot.add(this.topHousing, this.bottomHousing);

    // 4. Four Quadrant Armor Shields that expand radially on scroll
    const plateGeo = this.track(new THREE.BoxGeometry(0.76, 0.92, 0.22));
    const accentGeo = this.track(new THREE.BoxGeometry(0.14, 0.72, 0.25));
    const goldEdgeGeo = this.track(new THREE.BoxGeometry(0.8, 0.06, 0.24));
    for (let i = 0; i < 4; i++) {
      const qGroup = new THREE.Group();
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const plate = new THREE.Mesh(plateGeo, this.materials.brushedTitanium);
      const seam = new THREE.Mesh(accentGeo, this.materials.armorNavy);
      const goldTrim = new THREE.Mesh(goldEdgeGeo, this.materials.champagneGold);
      goldTrim.position.y = 0.44;
      qGroup.add(plate, seam, goldTrim);
      qGroup.userData = { angle };
      this.quadrantPlates.push(qGroup);
      this.vaultRoot.add(qGroup);
    }

    // 5. Outer Mechanical Gold-Rimmed Halo & Pedestal Ring
    const haloRing = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(2.05, 0.052, 16, this.profile.ringSegments)),
      this.materials.champagneGold
    );
    haloRing.rotation.x = Math.PI / 2.6;
    this.outerHalo.add(haloRing);

    const baseRing = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(2.2, 2.38, 0.12, 40)),
      this.materials.monolithStone
    );
    baseRing.position.y = -1.65;
    const baseSeam = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(2.22, 0.018, 8, 40)),
      this.carbonSeamMat
    );
    baseSeam.rotation.x = Math.PI / 2;
    baseSeam.position.y = -1.59;
    const contactDisc = new THREE.Mesh(
      this.track(new THREE.CircleGeometry(2.55, 40)),
      this.materials.contactShadow
    );
    contactDisc.rotation.x = -Math.PI / 2;
    contactDisc.position.y = -1.72;
    this.vaultRoot.add(this.outerHalo, baseRing, baseSeam, contactDisc);
  }

  setScrollProgress(progress: number): void {
    const clamped = Math.max(0, Math.min(1, progress));
    this.scrollProgress = clamped;
    if (this.isVisible && !this.disposed) {
      this.renderAtProgress(clamped);
    }
  }

  private renderAtProgress(progress: number): void {
    // Calm controlled assembly reveal secondary to the hero logo journey
    this.vaultRoot.rotation.y = -0.25 + progress * Math.PI * 0.72;
    this.waferGroup.rotation.y = progress * Math.PI * 0.45;
    this.outerHalo.rotation.z = progress * Math.PI * 0.4;

    const lift = 0.1 + progress * 0.46;
    this.topHousing.position.y = lift;
    this.bottomHousing.position.y = -lift;

    const radialExpand = 1.26 + progress * 0.36;
    for (const qGroup of this.quadrantPlates) {
      const angle = (qGroup.userData['angle'] as number) || 0;
      qGroup.position.set(
        Math.cos(angle) * radialExpand,
        0,
        Math.sin(angle) * radialExpand
      );
      qGroup.lookAt(0, 0, 0);
    }

    this.innerCoreMat.emissiveIntensity = 0.7 + progress * 1.25;
    this.coreGlowLight.intensity = 1.6 + progress * 3.0;
    this.innerEmeraldGroup.rotation.y = -progress * Math.PI * 0.85;

    this.camera.position.set(
      -0.25 + progress * 0.5,
      1.32 - progress * 0.3,
      6.3 - progress * 0.4
    );
    this.camera.lookAt(0, -0.08, 0);

    this.renderer.render(this.scene, this.camera);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 260);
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
    this.carbonSeamMat.dispose();
    this.innerCoreMat.dispose();
    this.materials.disposeAll();
    this.lightEnvTexture.dispose();
    this.darkEnvTexture.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
