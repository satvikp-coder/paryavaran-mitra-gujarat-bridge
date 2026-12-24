import test from 'node:test';
import assert from 'node:assert/strict';
import { getCore, getDistrictData } from './dataLoader';
import { buildGapRows, formatGapListCsv } from './gapReport';
import { loadAllData } from './testData';

await loadAllData();
const core = getCore()!;
const districts = core.meta.districts.map((d) => getDistrictData(d.id)!);

test('the gap list names every district without an SP office and every needs_review authority', () => {
  const rows = buildGapRows(core, districts);
  const missing = districts.filter((d) => !d.authorities.some((a) => a.department === 'sp-police'));
  assert.equal(rows.filter((r) => r[0] === 'missing_sp_office').length, missing.length);
  const pending = [...core.stateAuthorities, ...districts.flatMap((d) => d.authorities)].filter((a) => a.verificationStatus === 'needs_review');
  assert.deepEqual(rows.filter((r) => r[0] === 'authority_needs_review').map((r) => r[3]).sort(), pending.map((a) => a.id).sort());
});

test('cells that a spreadsheet would run as formulas are neutralised', () => {
  const csv = formatGapListCsv([['=HYPERLINK("x")', '+1', '-2', '@SUM(A1)', 'a,b', 'ok', '', '']]);
  assert.match(csv, /"'=HYPERLINK\(""x""\)",'\+1,'-2,'@SUM\(A1\),"a,b",ok,,/);
});
