import test from 'node:test';
import assert from 'node:assert/strict';
import { rowError } from '../../scripts/sync-from-sheets';
import {
  buildMailto,
  buildWhatsAppShareUrl,
  clipText,
  generateComplaintLetter,
  MAILTO_LIMIT,
  safeEncode,
} from './complaintGenerator';
import {
  importTrackedCasesJson,
  MAX_IMPORT_CASES,
  readTrackedCases,
  saveTrackedCase,
  TRACKED_CASES_STORAGE_KEY,
} from './caseTracker';
import { readStaleReports, saveStaleReport, STALE_REPORTS_STORAGE_KEY } from './staleReports';
import { configureDataLoader, getCore, getDistrictData, loadCore, resetDataLoader } from './dataLoader';
import { getAuthorityById, getDistrictById, getIssueById } from './routingEngine';
import { loadAllData } from './testData';
import type { AuthorityRecord, ComplaintFormValues, TrackedCaseRecord } from '../types/app';

await loadAllData();
const core = getCore()!;
const records: AuthorityRecord[] = [
  ...core.stateAuthorities,
  ...core.meta.districts.flatMap((d) => getDistrictData(d.id)!.authorities),
];

function withStorage<T>(run: (store: Map<string, string>) => T, refuseWrites = false): T {
  const store = new Map<string, string>();
  const holder = globalThis as unknown as { window?: unknown };
  const before = holder.window;
  holder.window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (refuseWrites) throw new Error('QuotaExceededError');
        store.set(k, v);
      },
    },
  };
  try {
    return run(store);
  } finally {
    holder.window = before;
  }
}

const sample: TrackedCaseRecord = {
  id: 'case-1',
  referenceCode: 'PM-2026-1000',
  createdAt: '2026-01-01T00:00:00.000Z',
  nextEscalationDate: '2026-01-16',
  status: 'drafted',
  districtId: 'gj-panchmahal',
  villageOrLandmark: 'Ranjitnagar',
  issueCategoryId: 'industrial-pollution',
  authorityId: 'pan-gpcb-ro',
  authorityName: 'GPCB',
  subject: 'Subject',
  letterLanguage: 'en',
  letterText: 'Letter',
};

function letter(description: string) {
  const values: ComplaintFormValues = {
    applicantName: '', applicantContact: '', isAnonymous: false, districtId: 'gj-panchmahal', talukaId: 'ghoghamba',
    villageOrLandmark: '', surveyOrPlotNo: '', incidentDate: '', incidentTimeOrPattern: '',
    issueCategoryId: 'industrial-pollution', authorityId: 'pan-gpcb-ro', description, priorRefNo: '',
    selectedEvidence: [], includeEpaSec19Notice: false, letterLanguage: 'bilingual',
  };
  return generateComplaintLetter(values, getDistrictById('gj-panchmahal')!, getAuthorityById('pan-gpcb-ro')!, getIssueById('industrial-pollution')!);
}

test('a .gipl.in page cannot verify a contact', () => {
  const row = { record_id: 'pan-sp', field: 'verificationStatus', value: 'verified', verified_by: 'PM-07', verified_on: '2026-01-05' };
  assert.match(rowError({ ...row, source_url: 'https://sppanchmahal.gipl.in/address' })!, /official/);
  assert.equal(rowError({ ...row, source_url: 'https://panchmahals.nic.in/police/' }), null);
});

test('removed contacts stay removed, and no unconfirmed mobile number is offered', () => {
  const flat = JSON.stringify(records).replace(/(\d)[ ()-]+(?=\d)/g, '$1');
  for (const gone of ['9825105886', 'acp-da-ahd@', '01123386447', '01123401479']) assert.ok(!flat.includes(gone), gone);
  for (const r of records.filter((a) => a.verificationStatus === 'needs_review')) {
    for (const phone of r.phones) assert.doesNotMatch(phone.replace(/\D/g, ''), /^(91)?[6-9]\d{9}$/, `${r.id} ${phone}`);
  }
  assert.match(records.find((r) => r.id === 'cpgrams')!.portalUrl!, /^https:\/\/pgportal\.gov\.in\//);
});

test('every listed number is something a phone dialer accepts', () => {
  for (const r of records) {
    for (const phone of r.phones) {
      const dial = phone.replace(/[^\d+]/g, '');
      assert.match(dial, /^(\+91\d{10}|0\d{9,10}|[1-9]\d{2,5}|1800\d{6,7}|[6-9]\d{9})$/, `${r.id}: "${phone}"`);
    }
  }
});

test('email links stay short enough for phone mail apps and never cut a letter silently', () => {
  const office = getAuthorityById('pan-gpcb-ro')!;
  const long = buildMailto(office, letter('ગામના તળાવમાં ગંદું પાણી. '.repeat(400)));
  assert.equal(long.needsPaste, true);
  assert.ok(long.url.length <= MAILTO_LIMIT, String(long.url.length));
  const short = buildMailto(office, { ...letter('x'), subject: 'Water', fullPlainText: 'Short letter' });
  assert.deepEqual([short.needsPaste, decodeURIComponent(short.url).includes('Short letter')], [false, true]);
});

test('an emoji at any cut point cannot crash link building', () => {
  for (let pad = 0; pad < 4; pad += 1) {
    const text = 'a'.repeat(pad) + '🌊'.repeat(1500);
    assert.doesNotThrow(() => buildWhatsAppShareUrl({ ...letter('x'), subject: text, bodyText: text }));
  }
  assert.doesNotThrow(() => safeEncode('broken \uD83C pair'));
  assert.equal(clipText('ab🌊', 3), 'ab');
});

test('damaged stored cases are skipped instead of breaking the tracker', () => {
  withStorage((store) => {
    for (const raw of ['{', 'null', '42', '"x"', '{}', '[null,1,"a",{"id":1}]']) {
      store.set(TRACKED_CASES_STORAGE_KEY, raw);
      store.set(STALE_REPORTS_STORAGE_KEY, raw);
      assert.deepEqual(readTrackedCases(), [], raw);
      assert.deepEqual(readStaleReports(), [], raw);
    }
    store.set(TRACKED_CASES_STORAGE_KEY, JSON.stringify([{ ...sample, notes: { a: 1 }, userInwardNo: 7 }]));
    assert.deepEqual([readTrackedCases()[0].notes, readTrackedCases()[0].userInwardNo], [undefined, undefined]);
  });
});

test('imports ignore hostile keys and duplicates, and refuse oversized or wrong files', () => {
  withStorage(() => {
    const hostile = `{"cases":[${JSON.stringify(sample).slice(0, -1)},"__proto__":{"polluted":1},"constructor":{"x":1}},${JSON.stringify(sample)}]}`;
    assert.deepEqual(importTrackedCasesJson(hostile), { added: 1, total: 1 });
    assert.equal(({} as { polluted?: number }).polluted, undefined);
    assert.deepEqual(Object.keys(readTrackedCases()[0]).includes('constructor'), false);
    for (const bad of ['', '{', '{"cases":1}', '{"cases":[{}]}']) assert.throws(() => importTrackedCasesJson(bad), bad);
    const huge = Array.from({ length: MAX_IMPORT_CASES + 1 }, (_, i) => ({ ...sample, id: `c${i}` }));
    assert.throws(() => importTrackedCasesJson(JSON.stringify(huge)), /more than/);
  });
});

test('a browser that refuses to store says so instead of claiming success', () => {
  withStorage(() => {
    assert.throws(() => saveTrackedCase(sample), /would not save/);
    assert.throws(() => importTrackedCasesJson(JSON.stringify([sample])), /would not save/);
    assert.equal(saveStaleReport({ authorityId: 'a', authorityName: 'n', issueType: 'wrong_phone', note: '' }), null);
  }, true);
});

test('a damaged saved copy of a data file is dropped and fetched again', async (t) => {
  const holder = globalThis as unknown as { caches?: unknown };
  let damaged = true;
  holder.caches = {
    keys: async () => ['pm-shell-x'],
    open: async () => ({ delete: async () => { const had = damaged; damaged = false; return had; } }),
  };
  t.after(() => { delete holder.caches; resetDataLoader(); });
  const real = core;
  resetDataLoader();
  const files: Record<string, unknown> = {
    'meta.json': real.meta,
    'authorities-state.json': { authorities: real.stateAuthorities },
    'issues.json': { issues: real.issues },
    'pincode-index.json': real.pincodes,
  };
  configureDataLoader({
    retryDelaysMs: [],
    fetcher: async (url) => {
      const name = url.split('/').pop()!.split('?')[0];
      return new Response(name === 'meta.json' && damaged ? '{"bro' : JSON.stringify(files[name]), {
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal((await loadCore()).meta.districts.length, 34);
});

test('a slow download that times out keeps the saved copy', async (t) => {
  const holder = globalThis as unknown as { caches?: unknown };
  let deleted = 0;
  holder.caches = { keys: async () => ['pm-shell-x'], open: async () => ({ delete: async () => { deleted += 1; return true; } }) };
  t.after(() => { delete holder.caches; resetDataLoader(); });
  resetDataLoader();
  configureDataLoader({
    retryDelaysMs: [],
    timeoutMs: 20,
    fetcher: async (_url, init) =>
      ({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => new Promise((_, reject) => init!.signal!.addEventListener('abort', () => reject(new Error('aborted')))),
      }) as unknown as Response,
  });
  await assert.rejects(loadCore(), /Network error/);
  assert.equal(deleted, 0);
});
