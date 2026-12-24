import test from 'node:test';
import assert from 'node:assert/strict';
import {
  configureDataLoader,
  getCore,
  getDistrictData,
  loadCore,
  loadDistrict,
  resetDataLoader,
} from './dataLoader';
import { diskFetcher } from './testData';

function countingFetcher(failures: Record<string, Array<'network' | 'html' | 'truncated' | 500 | 404>> = {}) {
  const calls: string[] = [];
  const fetcher = async (url: string) => {
    const file = url.replace(/^.*?data\//, '').replace(/\?.*$/, '');
    calls.push(file);
    const failure = failures[file]?.shift();
    if (failure === 'network') throw new TypeError('offline');
    if (failure === 'html') return new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } });
    if (failure === 'truncated') return new Response('{"id":');
    if (failure) return new Response('', { status: failure });
    return diskFetcher(url);
  };
  return { calls, fetcher };
}

function setup(failures?: Parameters<typeof countingFetcher>[0]) {
  const counting = countingFetcher(failures);
  resetDataLoader();
  configureDataLoader({ fetcher: counting.fetcher, retryDelaysMs: [0, 0] });
  return counting;
}

test('core files are fetched once and no district file is pulled with them', async () => {
  const { calls } = setup();
  await Promise.all([loadCore(), loadCore()]);
  await loadCore();
  assert.deepEqual([...calls].sort(), [
    'authorities-state.json',
    'issues.json',
    'meta.json',
    'pincode-index.json',
  ]);
  assert.equal(getCore()?.meta.districts.length, 34);
});

test('a district file is lazy-loaded once, and only that district', async () => {
  const { calls } = setup();
  await Promise.all([loadDistrict('gj-panchmahal'), loadDistrict('gj-panchmahal')]);
  await loadDistrict('gj-panchmahal');
  assert.deepEqual(
    calls.filter((c) => c.startsWith('districts/')),
    ['districts/gj-panchmahal.json']
  );
  assert.equal(getDistrictData('gj-panchmahal')?.talukas.length, 7);
  assert.equal(getDistrictData('gj-ahmedabad'), undefined);
});

test('network errors, 5xx and cut-off downloads are retried', async () => {
  const { calls } = setup({ 'districts/gj-surat.json': ['network', 'truncated'], 'meta.json': [500] });
  const data = await loadDistrict('gj-surat');
  assert.equal(data.id, 'gj-surat');
  assert.equal(calls.filter((c) => c === 'districts/gj-surat.json').length, 3);
});

test('a failed load is not cached, so a later retry succeeds', async () => {
  setup({ 'districts/gj-surat.json': ['network', 'network', 'network'] });
  await assert.rejects(loadDistrict('gj-surat'));
  assert.equal(getDistrictData('gj-surat'), undefined);
  assert.equal((await loadDistrict('gj-surat')).id, 'gj-surat');
});

test('404 and HTML fallbacks fail at once without retrying', async () => {
  for (const failure of [404, 'html'] as const) {
    const { calls } = setup({ 'districts/gj-surat.json': [failure] });
    await assert.rejects(loadDistrict('gj-surat'));
    assert.equal(calls.filter((c) => c === 'districts/gj-surat.json').length, 1);
  }
});

test('a stalled request times out and is retried', async () => {
  resetDataLoader();
  let stalled = 0;
  configureDataLoader({
    retryDelaysMs: [0],
    timeoutMs: 20,
    fetcher: (url, init) => {
      if (url.includes('meta.json') && stalled++ === 0) {
        return new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
      }
      return diskFetcher(url);
    },
  });
  await loadCore();
  assert.equal(stalled, 2);
});

test('an unknown or hostile district id never becomes a request path', async () => {
  const { calls } = setup();
  await assert.rejects(loadDistrict('../../secrets'));
  assert.ok(calls.every((c) => !c.includes('secrets')));
});
