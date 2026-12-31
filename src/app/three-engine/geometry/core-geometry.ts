import * as THREE from 'three';
import { DoomsdayMaterialSet } from '../materials/doomsday-materials';
import { RenderProfile } from '../utilities/webgl-capabilities';

export interface LogoMedallionAssembly {
  readonly root: THREE.Group;
  readonly medallionGroup: THREE.Group;
  readonly contactShadowMesh: THREE.Mesh;
  readonly haloRing: THREE.Mesh;
  readonly backdropGroup: THREE.Group;
  readonly circuitDeck: THREE.Group;
  readonly particles: THREE.Points;
  readonly frontArtMaterial: THREE.MeshPhysicalMaterial;
  setLogoTexture(texture: THREE.Texture): void;
  setBackdropFade(alpha: number): void;
  dispose(): void;
}

/**
 * Constructs the procedural 3D Prince iSOLVE circular metallic medallion
 * using only the single supplied official logo texture:
 * - Outer LatheGeometry chamfered metallic gold bezel (thickness ~6.2% of diameter)
 * - Recessed carbon-black (#171717) waist seam + titanium/gold index detents
 * - Controlled electric blue recessed perimeter filament
 * - UV-mapped authentic front artwork face (preserving colors & transparency, zero square box)
 * - Non-mirrored Midnight Navy & Metallic Gold architectural rear face
 * - Restrained Hero atmospheric backdrop & moving ground contact shadow
 */
export function buildLogoMedallionAssembly(
  materials: DoomsdayMaterialSet,
  profile: RenderProfile
): LogoMedallionAssembly {
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const root = new THREE.Group();
  const medallionGroup = new THREE.Group();
  root.add(medallionGroup);

  const radius = 1.66;
  const halfDepth = 0.105; // Total thickness ~0.21 (~6.3% of 3.32 diameter)
  const bezelSegments = profile.tier === 'high' ? 112 : 72;

  // 1. Beveled Metallic Gold Outer Bezel (points ordered back -> front for outward FrontSide normals)
  const bezelPoints: THREE.Vector2[] = [
    new THREE.Vector2(radius * 0.965, -halfDepth * 0.86),
    new THREE.Vector2(radius * 0.992, -halfDepth),
    new THREE.Vector2(radius * 1.022, -halfDepth * 0.7),
    new THREE.Vector2(radius * 1.035, -halfDepth * 0.34),
    new THREE.Vector2(radius * 1.015, -halfDepth * 0.18),
    new THREE.Vector2(radius * 1.015, halfDepth * 0.18),
    new THREE.Vector2(radius * 1.035, halfDepth * 0.34),
    new THREE.Vector2(radius * 1.022, halfDepth * 0.7),
    new THREE.Vector2(radius * 0.992, halfDepth),
    new THREE.Vector2(radius * 0.965, halfDepth * 0.86),
  ];

  const bezelGeo = trackGeo(new THREE.LatheGeometry(bezelPoints, bezelSegments));
  bezelGeo.rotateX(Math.PI / 2);
  const bezelMesh = new THREE.Mesh(bezelGeo, materials.champagneGold);
  medallionGroup.add(bezelMesh);

  // Inner chamfered gold step ring framing outer perimeter without overlapping typography
  const innerLipGeo = trackGeo(new THREE.TorusGeometry(radius * 0.985, 0.014, 14, bezelSegments));
  const frontLip = new THREE.Mesh(innerLipGeo, materials.antiqueGoldRim);
  frontLip.position.z = halfDepth * 0.9;
  medallionGroup.add(frontLip);

  // Subtle Carbon Black (#171717) recessed waist channel around thin side thickness
  const waistChannelGeo = trackGeo(
    new THREE.CylinderGeometry(radius * 1.016, radius * 1.016, halfDepth * 0.34, bezelSegments, 1, true)
  );
  waistChannelGeo.rotateX(Math.PI / 2);
  const waistChannel = new THREE.Mesh(waistChannelGeo, materials.carbonSeam);
  medallionGroup.add(waistChannel);

  // Subtle Electric Blue center perimeter filament inside waist groove
  const blueRimFilamentGeo = trackGeo(new THREE.TorusGeometry(radius * 1.018, 0.0085, 8, bezelSegments));
  const blueRimFilament = new THREE.Mesh(blueRimFilamentGeo, materials.energyChannel);
  medallionGroup.add(blueRimFilament);

  // Fine engraved titanium / gold index studs along the side edge
  if (profile.enableMechanicalFins) {
    const notchCount = 24;
    const notchGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.032, halfDepth * 0.62));
    for (let i = 0; i < notchCount; i++) {
      const a = (i / notchCount) * Math.PI * 2;
      const notch = new THREE.Mesh(
        notchGeo,
        i % 3 === 0 ? materials.champagneGold : materials.brushedTitanium
      );
      notch.position.set(Math.cos(a) * (radius * 1.028), Math.sin(a) * (radius * 1.028), 0);
      notch.rotation.z = a;
      medallionGroup.add(notch);
    }
  }

  // 2. Solid Midnight Navy Recessed Core Disc (prevents light bleed behind transparent artwork)
  const corePlateGeo = trackGeo(new THREE.CylinderGeometry(radius * 0.982, radius * 0.982, halfDepth * 1.66, 72));
  corePlateGeo.rotateX(Math.PI / 2);
  const corePlate = new THREE.Mesh(corePlateGeo, materials.armorNavy);
  medallionGroup.add(corePlate);

  // 3. Authentic UV-Mapped Official Front Logo Face (single supplied WebP artwork)
  const frontArtGeo = trackGeo(new THREE.CircleGeometry(radius * 0.988, 96));
  const frontArtMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.08,
      metalness: 0.06,
      roughness: 0.24,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.95,
    })
  );
  const frontArtMesh = new THREE.Mesh(frontArtGeo, frontArtMaterial);
  frontArtMesh.position.z = halfDepth * 0.87;
  medallionGroup.add(frontArtMesh);

  // 4. Tasteful Non-Mirrored Midnight Navy & Gold Rear Emblem Surface
  const rearGroup = new THREE.Group();
  rearGroup.rotation.y = Math.PI;
  rearGroup.position.z = -halfDepth * 0.85;

  const rearPlateGeo = trackGeo(new THREE.CircleGeometry(radius * 0.95, 72));
  rearGroup.add(new THREE.Mesh(rearPlateGeo, materials.armorNavy));

  for (const [rFactor, thickness, mat] of [
    [0.88, 0.018, materials.antiqueGoldRim],
    [0.68, 0.014, materials.energyChannel],
    [0.44, 0.016, materials.champagneGold],
  ] as const) {
    const ringGeo = trackGeo(new THREE.TorusGeometry(radius * rFactor, thickness, 10, 72));
    rearGroup.add(new THREE.Mesh(ringGeo, mat));
  }

  const rearCrestGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 0.028, 6));
  rearCrestGeo.rotateX(Math.PI / 2);
  const rearCrest = new THREE.Mesh(rearCrestGeo, materials.brushedTitanium);
  rearCrest.position.z = 0.015;
  rearGroup.add(rearCrest);

  const rearGemGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 0));
  const rearGem = new THREE.Mesh(rearGemGeo, materials.champagneGold);
  rearGem.scale.set(1, 1, 0.45);
  rearGem.position.z = 0.036;
  rearGroup.add(rearGem);

  const spokeGeo = trackGeo(new THREE.BoxGeometry(0.02, radius * 0.4, 0.012));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, materials.antiqueGoldRim);
    spoke.position.set(Math.cos(a) * radius * 0.66, Math.sin(a) * radius * 0.66, 0.01);
    spoke.rotation.z = a - Math.PI / 2;
    rearGroup.add(spoke);
  }
  medallionGroup.add(rearGroup);

  // Subtle recessed architectural halo ring locked to medallionGroup (never covering artwork)
  const haloRingGeo = trackGeo(new THREE.TorusGeometry(radius * 1.12, 0.0095, 10, 88));
  const haloRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x168bff,
      transparent: true,
      opacity: 0.24,
    })
  );
  const haloRing = new THREE.Mesh(haloRingGeo, haloRingMat);
  haloRing.position.z = -0.24;
  medallionGroup.add(haloRing);

  // Soft Ground Contact Shadow beneath medallion (moves coherently underneath X & scales with perspective)
  const shadowGeo = trackGeo(new THREE.CircleGeometry(1.58, 48));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x0b1326,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })
  );
  const contactShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadowMesh.rotation.x = -Math.PI / 2;
  contactShadowMesh.scale.set(1, 0.3, 1);
  contactShadowMesh.position.set(0, -1.78, -0.15);
  root.add(contactShadowMesh);

  // 5. Compact Hero Visual-Region Backdrop (strictly bounded under Hero 3D emblem — never overlaps text)
  const backdropGroup = new THREE.Group();
  backdropGroup.position.set(0, -1.9, -2.6);
  root.add(backdropGroup);

  const circuitDeck = new THREE.Group();
  circuitDeck.rotation.x = -Math.PI / 2;

  for (const r of [1.55, 1.95, 2.38]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
    }
    circuitDeck.add(new THREE.Line(trackGeo(new THREE.BufferGeometry().setFromPoints(pts)), materials.circuitLine));
  }

  const spokeVertices: number[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    spokeVertices.push(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0, Math.cos(a) * 2.42, Math.sin(a) * 2.42, 0);
  }
  const spokeBuf = trackGeo(new THREE.BufferGeometry());
  spokeBuf.setAttribute('position', new THREE.Float32BufferAttribute(spokeVertices, 3));
  circuitDeck.add(new THREE.LineSegments(spokeBuf, materials.circuitLine));
  backdropGroup.add(circuitDeck);

  // Sparse golden dust particles localized tightly inside backdropGroup (never behind left text)
  const pCount = Math.min(profile.particleCount, 55);
  const pPositions = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const r = 1.65 + Math.random() * 1.35;
    const theta = Math.random() * Math.PI * 2;
    pPositions[i * 3] = Math.cos(theta) * r;
    pPositions[i * 3 + 1] = Math.random() * 2.4;
    pPositions[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
  }
  const particleGeo = trackGeo(new THREE.BufferGeometry());
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const particles = new THREE.Points(particleGeo, materials.particlePoints);
  backdropGroup.add(particles);

  return {
    root,
    medallionGroup,
    contactShadowMesh,
    haloRing,
    backdropGroup,
    circuitDeck,
    particles,
    frontArtMaterial,
    setLogoTexture(texture: THREE.Texture): void {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      // Preserve authentic circular logo proportion cleanly nested under bezel inner lip
      texture.center.set(0.5, 0.5);
      texture.repeat.set(0.992, 0.992);
      frontArtMaterial.map = texture;
      frontArtMaterial.needsUpdate = true;
    },
    setBackdropFade(alpha: number): void {
      const clamped = Math.max(0, Math.min(1, alpha));
      materials.circuitLine.opacity = 0.09 * clamped;
      materials.particlePoints.opacity = 0.42 * clamped;
      haloRingMat.opacity = 0.24 * Math.max(0.35, clamped);
    },
    dispose(): void {
      if (frontArtMaterial.map) {
        frontArtMaterial.map.dispose();
        frontArtMaterial.map = null;
      }
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
    },
  };
}
