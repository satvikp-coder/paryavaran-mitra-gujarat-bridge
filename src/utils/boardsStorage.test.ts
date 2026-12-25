import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deleteTrackedCase,
  exportTrackedCasesJson,
  getEscalationCountdown,
  importTrackedCasesJson,
  readTrackedCases,
  saveTrackedCase,
  updateTrackedCase,
} from './caseTracker';
import {
  deleteStaleReport,
  formatStaleReportsForSheetsCsv,
  readStaleReports,
  saveStaleReport,
} from './staleReports';
import type { TrackedCaseRecord } from '../types/app';

function withMockLocalStorage<T>(fn: (store: Map<string, string>) => T): T {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  try {
    return fn(store);
  } finally {
    (globalThis as unknown as { window?: unknown }).window = prevWindow;
  }
}

const SAMPLE_CASE: TrackedCaseRecord = {
  id: 'case-101',
  referenceCode: 'PM-2026-1001',
  createdAt: '2026-12-01T10:00:00.000Z',
  nextEscalationDate: '2026-12-20',
  status: 'drafted',
  districtId: 'gj-panchmahal',
  talukaId: 'halol',
  villageOrLandmark: 'Ranjitnagar',
  issueCategoryId: 'industrial-pollution',
  authorityId: 'pan-gpcb-ro',
  authorityName: 'GPCB Regional Office (Godhra)',
  subject: 'Industrial discharge complaint',
  letterLanguage: 'bilingual',
  letterText: 'Sample formal legal letter body.',
};

test('updateTrackedCase and deleteTrackedCase mutate localStorage cleanly', () => {
  withMockLocalStorage(() => {
    saveTrackedCase(SAMPLE_CASE);
    const updated = updateTrackedCase('case-101', {
      status: 'filed',
      userInwardNo: '  SWG-2026-441  ',
      notes: 'Stamped receipt collected',
    });
    assert.equal(updated.length, 1);
    assert.equal(updated[0].status, 'filed');
    assert.equal(updated[0].userInwardNo, 'SWG-2026-441');
    assert.equal(updated[0].notes, 'Stamped receipt collected');

    const cleared = deleteTrackedCase('case-101');
    assert.equal(cleared.length, 0);
    assert.equal(readTrackedCases().length, 0);
  });
});

test('exportTrackedCasesJson and importTrackedCasesJson validate schema and dedupe IDs', () => {
  withMockLocalStorage(() => {
    saveTrackedCase(SAMPLE_CASE);
    const exported = exportTrackedCasesJson(new Date('2026-12-23T00:00:00.000Z'));
    const parsed = JSON.parse(exported);
    assert.equal(parsed.schemaVersion, 1);
    assert.equal(parsed.exportedAt, '2026-12-23T00:00:00.000Z');
    assert.equal(parsed.cases.length, 1);

    // Re-importing same case adds 0 duplicates
    const dupResult = importTrackedCasesJson(exported);
    assert.equal(dupResult.added, 0);
    assert.equal(dupResult.total, 1);

    // Importing a backup with 1 duplicate + 1 new case merges cleanly
    const secondCase: TrackedCaseRecord = {
      ...SAMPLE_CASE,
      id: 'case-102',
      referenceCode: 'PM-2026-1002',
      status: 'escalated',
    };
    const merged = importTrackedCasesJson(
      JSON.stringify({ schemaVersion: 1, cases: [SAMPLE_CASE, secondCase] })
    );
    assert.equal(merged.added, 1);
    assert.equal(merged.total, 2);

    // Invalid JSON throws a clean error
    assert.throws(() => importTrackedCasesJson('{not-json'), /Invalid JSON/);
    assert.throws(() => importTrackedCasesJson('{"wrong":true}'), /Backup format/);
  });
});

test('getEscalationCountdown accurately flags upcoming vs overdue dates', () => {
  const fixedNow = new Date('2026-12-23T12:00:00.000Z');
  const upcoming = getEscalationCountdown('2026-12-30', fixedNow);
  assert.equal(upcoming.daysRemaining, 7);
  assert.equal(upcoming.isOverdue, false);

  const dueToday = getEscalationCountdown('2026-12-23', fixedNow);
  assert.equal(dueToday.daysRemaining, 0);
  assert.equal(dueToday.isOverdue, true);

  const overdue = getEscalationCountdown('2026-12-20', fixedNow);
  assert.equal(overdue.daysRemaining, -3);
  assert.equal(overdue.isOverdue, true);
});

test('deleteStaleReport and formatStaleReportsForSheetsCsv handle CSV escaping properly', () => {
  withMockLocalStorage(() => {
    const r1 = saveStaleReport({
      authorityId: 'pan-gpcb-ro',
      authorityName: 'GPCB Regional Office, Godhra',
      issueType: 'wrong_phone',
      note: 'Updated desk "extension" line\nCall mornings',
    })!;
    const r2 = saveStaleReport({
      authorityId: 'ahm-collector',
      authorityName: 'District Collector Ahmedabad',
      issueType: 'transferred',
      note: 'New officer joined',
    })!;

    assert.equal(readStaleReports().length, 2);
    const csv = formatStaleReportsForSheetsCsv([r1, r2]);
    assert.ok(csv.startsWith('Report ID,Authority ID,Authority Name,Issue Type,Note,Reported At'));
    assert.ok(csv.includes('"GPCB Regional Office, Godhra"'));
    assert.ok(csv.includes('"Updated desk ""extension"" line\nCall mornings"'));

    const remaining = deleteStaleReport(r1.id);
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].id, r2.id);
  });
});

test('CSV export keeps spreadsheet formulas inert', () => {
  const csv = formatStaleReportsForSheetsCsv(
    ['=HYPERLINK("x")', '+1', '-1', '@SUM(A1)', ' =1'].map((note, i) => ({
      id: `r${i}`,
      authorityId: 'a',
      authorityName: 'n',
      issueType: 'wrong_phone' as const,
      note,
      createdAt: '2026-12-23',
    }))
  );
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
  for (const cell of [",'+1,", ",'-1,", ",'@SUM(A1),", ",' =1,"]) assert.ok(csv.includes(cell), cell);
});
