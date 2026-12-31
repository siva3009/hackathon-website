export type RenderTier = 'high' | 'compact' | 'reduced';

export interface RenderProfile {
  readonly tier: RenderTier;
  readonly maxDpr: number;
  readonly particleCount: number;
  readonly ringSegments: number;
  readonly enableMechanicalFins: boolean;
  readonly continuousOrbit: boolean;
}

export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function getRenderProfile(
  isCompactViewport: boolean,
  prefersReducedMotion: boolean
): RenderProfile {
  if (prefersReducedMotion) {
    return {
      tier: 'reduced',
      maxDpr: 1.25,
      particleCount: 45,
      ringSegments: 48,
      enableMechanicalFins: false,
      continuousOrbit: false,
    };
  }
  if (isCompactViewport) {
    return {
      tier: 'compact',
      maxDpr: 1.5,
      particleCount: 90,
      ringSegments: 56,
      enableMechanicalFins: true,
      continuousOrbit: true,
    };
  }
  return {
    tier: 'high',
    maxDpr: 2,
    particleCount: 220,
    ringSegments: 84,
    enableMechanicalFins: true,
    continuousOrbit: true,
  };
}
