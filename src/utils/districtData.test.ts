import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

/** Regressions from the statewide data audit: defects the collectors produced once. */
const dir = new URL('../../public/data/districts/', import.meta.url);
const districts = readdirSync(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
const authorities = districts.flatMap((d) => d.authorities);
const byId = (id: string) => authorities.find((a) => a.id === id);
const taluka = (id: string) => districts.flatMap((d) => d.talukas).find((t) => t.id === id);
const villages = (id: string): string[] => taluka(id).villagesOrWards.map((v: { name: { en: string } }) => v.name.en);

test('officers are filed under their own taluka', () => {
  assert.equal(byId('val-sdm-dharampur')?.emails[0], 'prant-dharampur@gujarat.gov.in');
  assert.equal(byId('jun-mam-junagadh')?.emails[0], 'mam-junagadh@gujarat.gov.in');
  assert.equal(byId('jam-sdm-jodiya')?.officeName, 'Prant Office, Dhrol');
  assert.ok(byId('jam-sdm-jodiya')!.phones.length > 0);
});

test('no mailbox is shared by taluka offices of two districts, and no typo domain is kept', () => {
  const holders = new Map<string, Set<string>>();
  for (const a of authorities.filter((x) => x.department === 'mamlatdar' || x.department === 'tdo')) {
    for (const mail of a.emails) holders.set(mail, (holders.get(mail) ?? new Set()).add(a.districtId));
  }
  assert.deepEqual([...holders].filter(([, d]) => d.size > 1).map(([m]) => m), []);
  assert.deepEqual(authorities.flatMap((a) => a.emails).filter((m: string) => m.endsWith('.govt.in')), []);
  assert.deepEqual(byId('jam-tdo-kalavad')?.emails ?? [], []);
  assert.ok(!byId('ahm-tdo-bavla')!.phones.includes('0271423107'));
});

test('village lists keep their taluka and hold no headers or municipalities', () => {
  assert.ok(villages('maliya-miyana').includes('Vadharva'));
  assert.ok(villages('dasada').includes('Vaghada'));
  const all = districts.flatMap((d) => d.talukas).flatMap((t) => t.villagesOrWards).map((v: { name: { gu: string; en: string } }) => v.name);
  assert.deepEqual(all.filter((n) => /પં\.\s*સ|નગરપાલ|\(M\)$/.test(`${n.gu} ${n.en}`) || /^(mobail|mobile|name)/i.test(n.en)), []);
});

test('values the statewide audit rejected stay withheld', () => {
  const values = authorities.flatMap((a) => [...a.phones, ...a.emails]);
  for (const bad of ['9408608316', '8780058133', '02428278300', '02754-233321', '02637233544', '02831-22131',
    'mam-abdada@gujarat.gov.in', 'mam-mangrol@gujarat.gov.in']) {
    assert.ok(!values.includes(bad), bad);
  }
  assert.equal(byId('val-mam-valsad')?.verificationStatus, 'needs_review');
  assert.equal(byId('val-mam-valsad-city')?.verificationStatus, 'needs_review');
});
