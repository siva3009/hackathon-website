import * as THREE from 'three';

/**
 * Generates a studio environment map using PMREMGenerator for either
 * Royal Light (bright platinum softboxes) or Royal Dark (midnight navy with
 * enhanced directional champagne-gold & electric-blue metallic reflections).
 */
export function createRoyalDoomsdayEnvironment(
  renderer: THREE.WebGLRenderer,
  mode: 'light' | 'dark' = 'light'
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(mode === 'dark' ? 0x080f1c : 0xf1f4f8);

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const addPanel = (
    w: number,
    h: number,
    colorHex: number,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number]
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
    disposableGeos.push(geo);
    disposableMats.push(mat);
  };

  if (mode === 'dark') {
    addPanel(14, 14, 0xdbeafe, 1.45, [0, 10, 0], [0, 0, 0]);
    addPanel(10, 6, 0xffffff, 1.35, [6, 6, 6], [0, 0, 0]);
    addPanel(10, 6, 0xb8c7d9, 1.05, [-7, 5, 5], [0, 0, 0]);
    addPanel(8, 12, 0x168bff, 2.35, [-9, 1, -2], [0, 0, 0]);
    addPanel(8, 10, 0x48c9e8, 2.1, [8, -1, -6], [0, 0, 0]);
    addPanel(12, 4, 0xf4d67b, 2.4, [0, 5, -7], [0, 0, 0]);
    addPanel(10, 3.5, 0xd4af37, 1.85, [0, -6, 4], [0, 0, 0]);
    addPanel(20, 20, 0x121e30, 0.9, [0, -9, 0], [0, 0, 0]);
  } else {
    addPanel(14, 14, 0xffffff, 2.2, [0, 10, 0], [0, 0, 0]);
    addPanel(10, 6, 0xffffff, 1.8, [6, 6, 6], [0, 0, 0]);
    addPanel(10, 6, 0xe2e8f0, 1.4, [-7, 5, 5], [0, 0, 0]);
    addPanel(8, 12, 0x168bff, 1.75, [-9, 1, -2], [0, 0, 0]);
    addPanel(8, 10, 0x48c9e8, 1.5, [8, -1, -6], [0, 0, 0]);
    addPanel(12, 3.5, 0xf4d67b, 1.65, [0, 5, -7], [0, 0, 0]);
    addPanel(10, 3, 0x152a49, 1.2, [0, -6, 4], [0, 0, 0]);
    addPanel(20, 20, 0xb8c7d9, 1.0, [0, -9, 0], [0, 0, 0]);
  }

  const target = pmrem.fromScene(envScene, 0.035);

  for (const g of disposableGeos) g.dispose();
  for (const m of disposableMats) m.dispose();
  pmrem.dispose();

  return target.texture;
}

export const createPlatinumEmeraldEnvironment = createRoyalDoomsdayEnvironment;
