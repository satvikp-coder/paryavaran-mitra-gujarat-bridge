import type { DeviceCapabilityReport, FallbackReason, HeroRenderMode } from '../types/app';

export interface CapabilityProbeInput {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  prefersReducedMotion?: boolean;
  saveData?: boolean;
  effectiveType?: string;
  webglAvailable?: boolean;
  webglRenderer?: string | null;
}

const SOFTWARE_RENDERER_PATTERN = /swiftshader|llvmpipe|software|subzero|basic render/i;
const SLOW_NETWORK_TYPES = new Set(['slow-2g', '2g', '3g']);

export function evaluateDeviceCapability(
  input: CapabilityProbeInput
): DeviceCapabilityReport {
  const reducedMotion = Boolean(input.prefersReducedMotion);
  const saveData = Boolean(input.saveData);
  let reason: FallbackReason = null;

  if (reducedMotion) {
    reason = 'reduced-motion';
  } else if (saveData) {
    reason = 'save-data';
  } else if (input.effectiveType && SLOW_NETWORK_TYPES.has(input.effectiveType.toLowerCase())) {
    reason = 'slow-network';
  } else if (typeof input.deviceMemory === 'number' && input.deviceMemory <= 4) {
    reason = 'low-memory';
  } else if (typeof input.hardwareConcurrency === 'number' && input.hardwareConcurrency <= 4) {
    reason = 'low-cores';
  } else if (input.webglAvailable === false) {
    reason = 'no-webgl';
  } else if (input.webglRenderer && SOFTWARE_RENDERER_PATTERN.test(input.webglRenderer)) {
    reason = 'software-renderer';
  }

  const recommendedMode: HeroRenderMode = reason === null ? '3d' : 'static';

  return {
    recommendedMode,
    reason,
    deviceMemory: input.deviceMemory,
    hardwareConcurrency: input.hardwareConcurrency,
    reducedMotion,
    saveData,
    effectiveType: input.effectiveType,
    webglRenderer: input.webglRenderer ?? undefined,
  };
}

export function probeBrowserCapabilities(): DeviceCapabilityReport {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return evaluateDeviceCapability({ webglAvailable: false });
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { effectiveType?: string; saveData?: boolean };
  };

  let webglAvailable = false;
  let webglRenderer: string | null = null;

  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      (testCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (testCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (gl) {
      webglAvailable = true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        const renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
        webglRenderer = typeof renderer === 'string' ? renderer : null;
      }
      const loseExt = gl.getExtension('WEBGL_lose_context');
      loseExt?.loseContext();
    }
  } catch {
    webglAvailable = false;
  }

  const prefersReducedMotion =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  return evaluateDeviceCapability({
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    prefersReducedMotion,
    saveData: nav.connection?.saveData,
    effectiveType: nav.connection?.effectiveType,
    webglAvailable,
    webglRenderer,
  });
}
