import * as THREE from 'three';

/** Number of points that describe the path the logo has travelled. */
export const TRAIL_SAMPLES = 33;
/** Outer radius of the medallion (bezel included) in medallion-local units. */
const EDGE_RADIUS = 1.72;
/** Radius of the artwork face; anything beyond it is gold bezel. */
const ART_RADIUS = 1.62;

/**
 * Shared GLSL: returns the dissolve progress (0..1) at which a point of the medallion breaks away.
 * The front starts at the top, slightly to the right, and works towards the bottom, with noise so that
 * the edge crumbles instead of wiping. The solid mesh and the dust both use it, so a grain
 * always appears exactly where the metal just vanished.
 */
const BREAKAWAY_GLSL = /* glsl */ `
  float dustHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float dustNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(dustHash(i), dustHash(i + vec2(1.0, 0.0)), f.x),
      mix(dustHash(i + vec2(0.0, 1.0)), dustHash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float breakawayAt(vec2 p) {
    float along = dot(p, vec2(0.6, 0.8)) / ${EDGE_RADIUS.toFixed(2)};
    float sweep = 0.5 - 0.5 * along;
    float crumble = dustNoise(p * 3.2 + 7.0) * 0.55 + dustNoise(p * 11.0 + 31.0) * 0.3 + dustNoise(p * 34.0) * 0.15;
    return 0.03 + sweep * 0.4 + crumble * 0.24;
  }
`;

const DUST_VERTEX = /* glsl */ `
  attribute vec3 dustColor;
  attribute vec4 seed;
  uniform float uProgress;
  uniform float uPointPx;
  uniform vec2 uTrail[${TRAIL_SAMPLES}];
  uniform float uUnitPx;
  varying vec3 vColor;
  varying float vAlpha;
  ${BREAKAWAY_GLSL}
  // Where the logo was (px, y down) when it had dissolved this far
  vec2 trailAt(float d) {
    float f = clamp(d, 0.0, 1.0) * ${(TRAIL_SAMPLES - 1).toFixed(1)};
    int i = min(int(f), ${TRAIL_SAMPLES - 2});
    return mix(uTrail[i], uTrail[i + 1], f - float(i));
  }
  void main() {
    float born = breakawayAt(position.xy);
    float life = clamp((uProgress - born) / (0.24 + seed.x * 0.09), 0.0, 1.0);

    vec2 birthplace = trailAt(born);
    // Grains blow away behind the logo, whichever way it was heading, and always upwards
    float wake = clamp((birthplace.x - trailAt(born + 0.05).x) / (uUnitPx * 0.6), -1.0, 1.0);
    float pull = life * life * (0.55 + 0.45 * life);
    vec3 p = position;
    float reach = 0.9 + seed.y * 2.3;
    p.xy += vec2(0.8 * wake, 0.62) * reach * pull;
    p.y += 0.5 * pull * pull * reach;
    float swirl = seed.z * 6.2832 + life * 3.4;
    p.xy += vec2(cos(swirl), sin(swirl)) * (0.04 + 0.3 * seed.w) * life;
    // The medallion moves on while loose grains hang back along the curve it came from
    vec2 back = (birthplace - trailAt(uProgress)) / uUnitPx;
    p.xy += vec2(back.x, -back.y) * (0.3 + 0.55 * seed.y) * smoothstep(0.0, 0.5, life);
    p.z += (seed.z - 0.35) * 1.1 * life;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float grain = seed.w > 0.965 ? 2.6 : 0.75 + seed.x * 0.75;
    gl_PointSize = max(1.0, uPointPx * grain * (1.0 - 0.55 * life));
    vAlpha = step(0.0001, life) * (1.0 - smoothstep(0.55, 1.0, life));
    if (vAlpha <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColor = dustColor;
  }
`;

const DUST_FRAGMENT = /* glsl */ `
  uniform float uLift;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    gl_FragColor = vec4(vColor * uLift + vec3(0.02, 0.05, 0.09) * (uLift - 1.0), vAlpha);
    #include <colorspace_fragment>
  }
`;

/**
 * Turns the solid medallion into fine dust that trails behind it and drifts up, driven only by the
 * progress it is given, so scrolling back up puts the logo together again.
 */
export class LogoDisintegration {
  private readonly progress = { value: 0 };
  private readonly medallionInverse = { value: new THREE.Matrix4() };
  private readonly trail = Array.from({ length: TRAIL_SAMPLES }, () => new THREE.Vector2());
  private readonly dustMaterial: THREE.ShaderMaterial;
  private dust: THREE.Points | null = null;

  constructor(
    private readonly medallion: THREE.Group,
    private readonly gridSize: number
  ) {
    this.dustMaterial = new THREE.ShaderMaterial({
      vertexShader: DUST_VERTEX,
      fragmentShader: DUST_FRAGMENT,
      uniforms: {
        uProgress: this.progress,
        uPointPx: { value: 2 },
        uTrail: { value: this.trail },
        uUnitPx: { value: 100 },
        uLift: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
    });

    const patched = new Set<THREE.Material>();
    medallion.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      for (const material of [node.material].flat() as THREE.Material[]) {
        if (patched.has(material)) continue;
        patched.add(material);
        this.patchMaterial(material);
      }
    });
  }

  /** Builds the dust from the logo's own pixels so every grain keeps the colour it had. */
  setLogoImage(image: CanvasImageSource): void {
    if (this.dust) return;
    const n = this.gridSize;
    const canvas = document.createElement('canvas');
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, n, n);
    const pixels = ctx.getImageData(0, 0, n, n).data;

    const positions: number[] = [];
    const colors: number[] = [];
    const seeds: number[] = [];
    const color = new THREE.Color();
    const step = (EDGE_RADIUS * 2) / n;

    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        const x = -EDGE_RADIUS + (col + Math.random()) * step;
        const y = EDGE_RADIUS - (row + Math.random()) * step;
        const r = Math.hypot(x, y);
        if (r > EDGE_RADIUS) continue;

        const u = Math.min(n - 1, Math.max(0, Math.floor((x / ART_RADIUS / 2 + 0.5) * n)));
        const v = Math.min(n - 1, Math.max(0, Math.floor((0.5 - y / ART_RADIUS / 2) * n)));
        const i = (v * n + u) * 4;
        if (r > ART_RADIUS) {
          color.set(Math.random() < 0.7 ? 0xd9b243 : 0xb8891f);
        } else if (pixels[i + 3] < 60) {
          color.set(0x152a49);
        } else {
          color.setRGB(pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255, THREE.SRGBColorSpace);
        }

        positions.push(x, y, 0.1);
        colors.push(color.r, color.g, color.b);
        seeds.push(Math.random(), Math.random(), Math.random(), Math.random());
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('dustColor', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 4));

    this.dust = new THREE.Points(geometry, this.dustMaterial);
    this.dust.frustumCulled = false;
    this.dust.visible = false;
    this.medallion.add(this.dust);
  }

  setTheme(mode: 'light' | 'dark'): void {
    // Navy grains need extra light to stay readable on the dark page
    this.dustMaterial.uniforms['uLift'].value = mode === 'dark' ? 1.7 : 1;
  }

  setTrailPoint(index: number, xPx: number, yPx: number): void {
    this.trail[index].set(xPx, yPx);
  }

  /**
   * @param diameterPx rendered medallion diameter in device pixels
   * @param unitPx size of one medallion unit in CSS pixels, the unit of the trail points
   */
  update(progress: number, diameterPx: number, unitPx: number): void {
    this.dustMaterial.uniforms['uUnitPx'].value = unitPx;
    this.progress.value = progress;
    this.dustMaterial.uniforms['uPointPx'].value = (diameterPx / this.gridSize) * 1.25;
    this.medallion.updateWorldMatrix(true, false);
    this.medallionInverse.value.copy(this.medallion.matrixWorld).invert();
    if (this.dust) this.dust.visible = progress > 0.001 && progress < 0.999;
  }

  dispose(): void {
    this.dust?.geometry.dispose();
    this.dust?.removeFromParent();
    this.dust = null;
    this.dustMaterial.dispose();
  }

  private patchMaterial(material: THREE.Material): void {
    material.onBeforeCompile = (shader) => {
      shader.uniforms['uDissolve'] = this.progress;
      shader.uniforms['uMedallionInverse'] = this.medallionInverse;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform mat4 uMedallionInverse;\nvarying vec2 vMedallionXY;'
        )
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvMedallionXY = (uMedallionInverse * modelMatrix * vec4(transformed, 1.0)).xy;'
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nuniform float uDissolve;\nvarying vec2 vMedallionXY;\n${BREAKAWAY_GLSL}`
        )
        .replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nif (uDissolve > 0.001 && uDissolve > breakawayAt(vMedallionXY)) discard;'
        );
    };
    material.customProgramCacheKey = () => 'logo-disintegration';
    material.needsUpdate = true;
  }
}
