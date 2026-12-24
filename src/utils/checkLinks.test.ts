import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, collectLinks } from '../../scripts/check-links';

test('link statuses are grouped for volunteers', () => {
  assert.deepEqual([200, 302, 403, 429, 404, 500].map(classify), ['OK', 'Redirect', 'Timeout/Blocked', 'Timeout/Blocked', '404/Error', '404/Error']);
});

test('only unique HTTPS portal and submit links are collected', () => {
  const links = collectLinks([
    { portalUrl: 'https://a.gov.in/', nested: [{ officialSubmitUrl: 'https://b.gov.in/' }] },
    { portalUrl: 'https://a.gov.in/', sourceRef: 'https://c.gov.in/' },
    { portalUrl: 'http://d.gov.in/' },
  ]);
  assert.deepEqual([...links], ['https://a.gov.in/', 'https://b.gov.in/']);
});
