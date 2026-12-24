export interface ProjectedPoint {
  x: number;
  y: number;
  depth: number;
}

export interface LandmarkNode {
  nx: number;
  ny: number;
  elev: number;
  accent: boolean;
  phase: number;
}

export interface EnvironmentalMote {
  x: number;
  y: number;
  z: number;
  size: number;
  speed: number;
  swayAmp: number;
  phase: number;
  kind: 'mote' | 'leaf';
}

export function easeOutQuint(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 5);
}

/**
 * Deterministic elevation field inspired by Gujarat's river basins (Mahi / Narmada)
 * rising eastward toward Pavagadh / Panchmahal highlands.
 */
export function sampleGujaratElevation(nx: number, ny: number, timeSec: number): number {
  const riverCenterY = 0.56 + 0.14 * Math.sin(nx * Math.PI * 1.45 - 0.5);
  const distToRiver = Math.abs(ny - riverCenterY);
  const valleyCarve = Math.exp(-(distToRiver * distToRiver) / 0.022) * 0.42;

  const ridgeEast = Math.exp(-((nx - 0.72) ** 2 / 0.12 + (ny - 0.34) ** 2 / 0.14)) * 0.95;
  const ridgeSouth = Math.exp(-((nx - 0.46) ** 2 / 0.18 + (ny - 0.78) ** 2 / 0.12)) * 0.62;
  const wave =
    0.16 * Math.sin(nx * 5.2 + timeSec * 0.45) * Math.cos(ny * 4.1 - timeSec * 0.32) +
    0.09 * Math.sin((nx + ny) * 6.5 - timeSec * 0.55);

  return Math.max(0, ridgeEast + ridgeSouth + wave - valleyCarve + 0.18);
}

export function sampleRiverPath(t: number, timeSec: number): { nx: number; ny: number; z: number } {
  const nx = Math.max(0, Math.min(1, t));
  const ny =
    0.56 +
    0.14 * Math.sin(nx * Math.PI * 1.45 - 0.5) +
    0.015 * Math.sin(nx * 10 - timeSec * 1.1);
  const z = sampleGujaratElevation(nx, ny, timeSec) * 0.35 + 0.02;
  return { nx, ny, z };
}

export function projectPoint(
  nx: number,
  ny: number,
  z: number,
  width: number,
  height: number,
  yaw: number,
  pitch: number
): ProjectedPoint {
  const wx = (nx - 0.52) * 2.15;
  const wy = (ny - 0.5) * 1.65;
  const wz = z * 0.95;

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const rx = wx * cosY - wy * sinY;
  const ry = wx * sinY + wy * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const py = ry * cosP - wz * sinP;
  const pz = ry * sinP + wz * cosP;

  const camDist = 3.2;
  const depth = camDist + py * 0.85;
  const scale = Math.min(width * 0.62, height * 0.96) / Math.max(1.2, depth);

  return {
    x: width * 0.64 + rx * scale,
    y: height * 0.58 - pz * scale * 1.05 + py * scale * 0.16,
    depth,
  };
}

export function buildLandmarkNodes(): LandmarkNode[] {
  return [
    { nx: 0.72, ny: 0.34, elev: 0.95, accent: true, phase: 0 },
    { nx: 0.52, ny: 0.54, elev: 0.48, accent: false, phase: 1.8 },
    { nx: 0.86, ny: 0.46, elev: 0.68, accent: true, phase: 3.1 },
    { nx: 0.38, ny: 0.68, elev: 0.34, accent: false, phase: 4.5 },
  ];
}

export function buildEnvironmentalMotes(count: number = 32): EnvironmentalMote[] {
  const motes: EnvironmentalMote[] = [];
  for (let i = 0; i < count; i += 1) {
    const seed = (i + 1) * 1.6180339;
    const frac = (v: number) => v - Math.floor(v);
    motes.push({
      x: frac(seed * 7.3),
      y: frac(seed * 11.7),
      z: 0.15 + frac(seed * 5.9) * 0.85,
      size: i % 4 === 0 ? 3.2 + frac(seed * 3.1) * 3 : 1.4 + frac(seed * 2.3) * 2.2,
      speed: 0.012 + frac(seed * 4.7) * 0.022,
      swayAmp: 0.01 + frac(seed * 8.1) * 0.025,
      phase: frac(seed * 6.3) * Math.PI * 2,
      kind: i % 4 === 0 ? 'leaf' : 'mote',
    });
  }
  return motes;
}
