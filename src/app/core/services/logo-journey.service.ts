import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class LogoJourneyService {
  /** True only when the unified WebGL 3D medallion stage is actively rendered. */
  readonly emblem3dActive = signal(false);

  /** True once the single official circular logo texture has uploaded cleanly. */
  readonly emblemTextureReady = signal(false);

  setWebglState(active: boolean, textureReady = this.emblemTextureReady()): void {
    this.emblem3dActive.set(active);
    this.emblemTextureReady.set(textureReady);
  }
}
