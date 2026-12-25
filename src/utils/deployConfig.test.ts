import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('every response carries the security headers', () => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const all = config.headers.find((h: { source: string }) => h.source === '/(.*)');
  const keys = all.headers.map((h: { key: string }) => h.key);
  for (const key of ['X-Content-Type-Options', 'Referrer-Policy', 'X-Frame-Options', 'Permissions-Policy']) {
    assert.ok(keys.includes(key), key);
  }
});

test('the RTI route names both official portals, their fees and the BPL exemption', () => {
  const issues = readFileSync('public/data/issues.json', 'utf8');
  for (const text of ['onlinerti.gujarat.gov.in', 'rtionline.gov.in', 'no fee for BPL applicants']) assert.ok(issues.includes(text), text);
});
