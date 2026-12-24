import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, printedOn, rowError } from '../../scripts/sync-from-sheets';

const good = { record_id: 'pan-collector', field: 'phones', value: '02672-242800', source_url: 'https://panchmahals.nic.in/', verified_by: 'PM-07', verified_on: '2026-01-05' };

test('sheet rows are parsed with quoted commas', () => {
  const rows = parseCsv('record_id,field,value,source_url,verified_by,verified_on\r\nx,address,"Road 1, Godhra",https://a.gov.in/,B,2026-01-01\r\n');
  assert.equal(rows[0].value, 'Road 1, Godhra');
  assert.throws(() => parseCsv('record_id,value\nx,y'), /no "field" column/);
});

test('rows without an official source or with malformed values are refused', () => {
  assert.equal(rowError(good), null);
  for (const bad of [
    { source_url: 'https://example.com/' }, { value: 'Ramesh 9876543210' }, { source_url: 'http://panchmahals.nic.in/' }, { value: '02672-2428' },
    { field: 'sourceRef' }, { verified_by: '' }, { verified_by: 'Asha Patel' }, { verified_on: '2999-01-01' }, { field: 'emails', value: 'not-an-email' },
  ]) {
    assert.notEqual(rowError({ ...good, ...bad }), null, JSON.stringify(bad));
  }
});

test('a value counts only when the source page prints it', () => {
  const page = '<p>Phone: 02672 - 242800</p><p>collector-pan[at]gujarat[dot]gov[dot]in</p><!-- 02672-111111 -->';
  assert.equal(printedOn(page, 'phones', '02672-242800'), true);
  assert.equal(printedOn(page, 'emails', 'collector-pan@gujarat.gov.in'), true);
  assert.equal(printedOn(page, 'phones', '02672-24280'), false);
  assert.equal(printedOn(page, 'phones', '02672-111111'), false);
  assert.equal(printedOn(page, 'emails', 'pan@gujarat.gov.in'), false);
});
