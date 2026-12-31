import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export class DoomsdayCharacterController {
  private mixer: THREE.AnimationMixer | null = null;
  private actions = new Map<string, THREE.AnimationAction>();
  private activeAction: THREE.AnimationAction | null = null;
  private characterRoot = new THREE.Group();
  private loadedModel: THREE.Object3D | null = null;
  private triggers: ScrollTrigger[] = [];

  constructor(private scene: THREE.Scene) {
    this.scene.add(this.characterRoot);
  }

  public async load(glbUrl: string, targetHeight = 2.0): Promise<void> {
    const loader = new GLTFLoader();
    const gltf: GLTF = await loader.loadAsync(glbUrl);
    const model = gltf.scene;

    // Normalize scale & center ground origin at (0, 0, 0)
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const scaleFactor = size.y > 0 ? targetHeight / size.y : 1.0;
    model.scale.setScalar(scaleFactor);
    model.position.set(-center.x * scaleFactor, -box.min.y * scaleFactor, -center.z * scaleFactor);

    this.characterRoot.add(model);
    this.loadedModel = model;

    // Initialize AnimationMixer & map all 12 exported clips
    this.mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) {
      const action = this.mixer.clipAction(clip);
      const oneShot = ['Turn_Left', 'Turn_Right', 'Arms_Crossed', 'Hand_Gesture', 'Throne_Sit', 'Stand_Up', 'Presentation'].includes(clip.name);
      if (oneShot) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      this.actions.set(clip.name, action);
    }

    this.playClip('Idle', 0.0);
    this.bindScrollChoreography();
  }

  public playClip(name: string, fadeDuration = 0.35): void {
    const next = this.actions.get(name);
    if (!next || next === this.activeAction) return;

    next.reset().play();
    if (this.activeAction && fadeDuration > 0) {
      this.activeAction.crossFadeTo(next, fadeDuration, true);
    }
    this.activeAction = next;
  }

  private bindScrollChoreography(): void {
    // Example: Hero (right) -> About (left) -> Domains (inspect) -> Registration (presentation) -> Footer (final)
    const stages = [
      { selector: '#hero', x: 1.35, rotY: -0.35, clip: 'Idle' },
      { selector: '#about', x: -1.35, rotY: 0.40, clip: 'Walk', settleClip: 'Arms_Crossed' },
      { selector: '#domains', x: 1.15, rotY: -0.55, clip: 'Inspect_Technology' },
      { selector: '#prize-pool', x: -1.10, rotY: 0.30, clip: 'Throne_Sit' },
      { selector: '#registration', x: 1.25, rotY: -0.45, clip: 'Presentation' },
      { selector: '#footer', x: 0.0, rotY: 0.0, clip: 'Final_Pose' },
    ];

    for (const stage of stages) {
      const el = document.querySelector(stage.selector);
      if (!el) continue;

      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top 65%',
        end: 'bottom 35%',
        onEnter: () => {
          this.playClip(stage.clip);
          gsap.to(this.characterRoot.position, {
            x: stage.x,
            duration: 1.1,
            ease: 'power2.inOut',
            onComplete: () => {
              if (stage.settleClip) this.playClip(stage.settleClip);
            }
          });
          gsap.to(this.characterRoot.rotation, { y: stage.rotY, duration: 0.9, ease: 'power2.out' });
        },
        onEnterBack: () => {
          this.playClip(stage.clip);
          gsap.to(this.characterRoot.position, { x: stage.x, duration: 1.1, ease: 'power2.inOut' });
          gsap.to(this.characterRoot.rotation, { y: stage.rotY, duration: 0.9, ease: 'power2.out' });
        }
      });
      this.triggers.push(st);
    }
  }

  public update(deltaSeconds: number): void {
    this.mixer?.update(deltaSeconds);
  }

  public dispose(): void {
    this.triggers.forEach(t => t.kill());
    this.triggers = [];
    this.mixer?.stopAllAction();

    if (this.loadedModel) {
      this.loadedModel.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of materials) {
            if (!mat) continue;
            Object.values(mat).forEach((val) => {
              if (val instanceof THREE.Texture) val.dispose();
            });
            mat.dispose();
          }
        }
      });
      this.characterRoot.remove(this.loadedModel);
    }
    this.scene.remove(this.characterRoot);
  }
}

