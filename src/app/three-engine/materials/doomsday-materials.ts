import * as THREE from 'three';

export interface DoomsdayMaterialSet {
  readonly sapphireCrystal: THREE.MeshPhysicalMaterial;
  readonly innerEnergyCore: THREE.MeshStandardMaterial;
  readonly energyChannel: THREE.MeshStandardMaterial;
  readonly champagneGold: THREE.MeshStandardMaterial;
  readonly antiqueGoldRim: THREE.MeshStandardMaterial;
  readonly polishedChrome: THREE.MeshStandardMaterial;
  readonly brushedTitanium: THREE.MeshStandardMaterial;
  readonly armorNavy: THREE.MeshStandardMaterial;
  readonly graphiteHardware: THREE.MeshStandardMaterial;
  readonly carbonSeam: THREE.MeshStandardMaterial;
  readonly contactShadow: THREE.MeshBasicMaterial;
  readonly monolithStone: THREE.MeshStandardMaterial;
  readonly platinumDeck: THREE.MeshStandardMaterial;
  readonly wireframeCage: THREE.MeshBasicMaterial;
  readonly circuitLine: THREE.LineBasicMaterial;
  readonly particlePoints: THREE.PointsMaterial;
  disposeAll(): void;
}

/**
 * Physically based Project Royal Doomsday material palette.
 * Designed for the circular Metallic Gold × Midnight Navy × Electric Blue emblem
 * and shared architectural Three.js stages.
 */
export function createDoomsdayMaterials(): DoomsdayMaterialSet {
  const sapphireCrystal = new THREE.MeshPhysicalMaterial({
    color: 0x152a49,
    emissive: 0x0b1326,
    emissiveIntensity: 0.4,
    metalness: 0.25,
    roughness: 0.08,
    transparent: true,
    opacity: 0.92,
    ior: 1.85,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.8,
    flatShading: true,
  });

  const innerEnergyCore = new THREE.MeshStandardMaterial({
    color: 0x48c9e8,
    emissive: 0x168bff,
    emissiveIntensity: 1.5,
    roughness: 0.16,
    metalness: 0.12,
  });

  const energyChannel = new THREE.MeshStandardMaterial({
    color: 0x168bff,
    emissive: 0x48c9e8,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.24,
  });

  const champagneGold = new THREE.MeshStandardMaterial({
    color: 0xd9b243,
    emissive: 0x78550d,
    emissiveIntensity: 0.16,
    metalness: 0.92,
    roughness: 0.19,
    envMapIntensity: 1.55,
  });

  const antiqueGoldRim = new THREE.MeshStandardMaterial({
    color: 0xb8891f,
    emissive: 0x5c3e08,
    emissiveIntensity: 0.14,
    metalness: 0.9,
    roughness: 0.22,
    envMapIntensity: 1.5,
  });

  const polishedChrome = new THREE.MeshStandardMaterial({
    color: 0xf1f4f8,
    emissive: 0x152a49,
    emissiveIntensity: 0.04,
    metalness: 0.94,
    roughness: 0.12,
    envMapIntensity: 1.5,
  });

  const brushedTitanium = new THREE.MeshStandardMaterial({
    color: 0xb8c7d9,
    emissive: 0x0b1326,
    emissiveIntensity: 0.05,
    metalness: 0.88,
    roughness: 0.22,
    envMapIntensity: 1.35,
  });

  const armorNavy = new THREE.MeshStandardMaterial({
    color: 0x0b1326,
    emissive: 0x152a49,
    emissiveIntensity: 0.22,
    metalness: 0.72,
    roughness: 0.28,
    envMapIntensity: 1.25,
  });

  const graphiteHardware = new THREE.MeshStandardMaterial({
    color: 0x343a40,
    metalness: 0.78,
    roughness: 0.34,
    envMapIntensity: 1.15,
  });

  const carbonSeam = new THREE.MeshStandardMaterial({
    color: 0x171717,
    metalness: 0.76,
    roughness: 0.36,
    envMapIntensity: 1.05,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    color: 0x0b1326,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });

  const monolithStone = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x152a49,
    emissiveIntensity: 0.03,
    metalness: 0.38,
    roughness: 0.42,
    envMapIntensity: 1.05,
  });

  const platinumDeck = new THREE.MeshStandardMaterial({
    color: 0xf1f4f8,
    emissive: 0x168bff,
    emissiveIntensity: 0.03,
    metalness: 0.48,
    roughness: 0.3,
    envMapIntensity: 1.08,
  });

  const wireframeCage = new THREE.MeshBasicMaterial({
    color: 0x48c9e8,
    wireframe: true,
    transparent: true,
    opacity: 0.26,
  });

  const circuitLine = new THREE.LineBasicMaterial({
    color: 0x152a49,
    transparent: true,
    opacity: 0.16,
  });

  const particlePoints = new THREE.PointsMaterial({
    color: 0xd4af37,
    size: 0.048,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  const all: Array<{ dispose: () => void }> = [
    sapphireCrystal,
    innerEnergyCore,
    energyChannel,
    champagneGold,
    antiqueGoldRim,
    polishedChrome,
    brushedTitanium,
    armorNavy,
    graphiteHardware,
    carbonSeam,
    contactShadow,
    monolithStone,
    platinumDeck,
    wireframeCage,
    circuitLine,
    particlePoints,
  ];

  return {
    sapphireCrystal,
    innerEnergyCore,
    energyChannel,
    champagneGold,
    antiqueGoldRim,
    polishedChrome,
    brushedTitanium,
    armorNavy,
    graphiteHardware,
    carbonSeam,
    contactShadow,
    monolithStone,
    platinumDeck,
    wireframeCage,
    circuitLine,
    particlePoints,
    disposeAll(): void {
      for (const m of all) m.dispose();
    },
  };
}
