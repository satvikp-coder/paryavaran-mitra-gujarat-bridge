import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDeviceCapability } from './deviceCapability';
import {
  buildEnvironmentalMotes,
  buildLandmarkNodes,
  easeOutQuint,
  projectPoint,
  sampleGujaratElevation,
  sampleRiverPath,
} from './topography';

test('evaluateDeviceCapability selects 3d on capable hardware and static on constrained devices', () => {
  const strong = evaluateDeviceCapability({
    deviceMemory: 8,
    hardwareConcurrency: 8,
    prefersReducedMotion: false,
    saveData: false,
    effectiveType: '4g',
    webglAvailable: true,
    webglRenderer: 'Apple M2 GPU',
  });
  assert.equal(strong.recommendedMode, '3d');
  assert.equal(strong.reason, null);

  assert.equal(evaluateDeviceCapability({ deviceMemory: 4, webglAvailable: true }).reason, 'low-memory');
  assert.equal(evaluateDeviceCapability({ hardwareConcurrency: 4, webglAvailable: true }).reason, 'low-cores');
  assert.equal(evaluateDeviceCapability({ prefersReducedMotion: true, webglAvailable: true }).reason, 'reduced-motion');
  assert.equal(evaluateDeviceCapability({ saveData: true, webglAvailable: true }).reason, 'save-data');
  assert.equal(evaluateDeviceCapability({ effectiveType: '3g', webglAvailable: true }).reason, 'slow-network');
  assert.equal(evaluateDeviceCapability({ webglAvailable: false }).reason, 'no-webgl');
  assert.equal(
    evaluateDeviceCapability({ webglAvailable: true, webglRenderer: 'ANGLE (Google SwiftShader)' }).reason,
    'software-renderer'
  );
});

test('dark-emerald topography math returns finite coordinates, river paths, and deterministic motes', () => {
  assert.equal(easeOutQuint(0), 0);
  assert.equal(easeOutQuint(1), 1);
  assert.ok(easeOutQuint(0.5) > 0.9);

  const z = sampleGujaratElevation(0.72, 0.34, 1.2);
  assert.ok(Number.isFinite(z) && z > 0);

  const rp = sampleRiverPath(0.5, 2.0);
  assert.ok(Number.isFinite(rp.ny) && Number.isFinite(rp.z));

  const pt = projectPoint(0.72, 0.34, z, 1440, 860, -0.34, 0.56);
  assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y) && pt.depth > 0);

  assert.ok(buildLandmarkNodes().length >= 3);
  const motes = buildEnvironmentalMotes(24);
  assert.equal(motes.length, 24);
  assert.ok(motes.some((m) => m.kind === 'leaf'));
  assert.ok(motes.some((m) => m.kind === 'mote'));
});
