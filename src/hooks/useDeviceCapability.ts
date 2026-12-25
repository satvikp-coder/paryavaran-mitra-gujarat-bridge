import { useEffect, useState } from 'react';
import type {
  DeviceCapabilityReport,
  HeroModePreference,
  HeroRenderMode,
} from '../types/app';
import { evaluateDeviceCapability, probeBrowserCapabilities } from '../utils/deviceCapability';

const OVERRIDE_KEY = 'pm_hero_mode_override_v1';

function readStoredPreference(): HeroModePreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(OVERRIDE_KEY);
    if (raw === '3d' || raw === 'static') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'auto';
}

export interface UseDeviceCapabilityResult {
  report: DeviceCapabilityReport;
  activeMode: HeroRenderMode;
  isAutoSelected: boolean;
  setModeOverride: (mode: HeroRenderMode) => void;
  markCanvasError: () => void;
}

export function useDeviceCapability(): UseDeviceCapabilityResult {
  // The first render must match the pre-rendered page, so the device is examined just after it.
  const [report, setReport] = useState<DeviceCapabilityReport>(() =>
    evaluateDeviceCapability({ webglAvailable: false })
  );
  const [preference, setPreference] = useState<HeroModePreference>('auto');
  const [canvasFailed, setCanvasFailed] = useState(false);

  useEffect(() => {
    setReport(probeBrowserCapabilities());
    setPreference(readStoredPreference());
  }, []);

  const setModeOverride = (mode: HeroRenderMode) => {
    setCanvasFailed(false);
    setPreference(mode);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(OVERRIDE_KEY, mode);
      } catch {
        // Ignore storage errors
      }
    }
  };

  const activeMode: HeroRenderMode = canvasFailed
    ? 'static'
    : preference === 'auto'
      ? report.recommendedMode
      : preference;

  return {
    report,
    activeMode,
    isAutoSelected: preference === 'auto',
    setModeOverride,
    markCanvasError: () => setCanvasFailed(true),
  };
}
