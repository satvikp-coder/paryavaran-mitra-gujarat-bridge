import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComplaintLetter, getSampleDescription, isUneditedSample } from './complaintGenerator';
import { departmentLabel, hasDepartmentLabel } from './departmentLabels';
import { getCore, getDistrictData } from './dataLoader';
import { getDistrictById, getIssueById, getOrderedDistricts, resolveEscalationLadder } from './routingEngine';
import { hasTypedText, mergeSelection } from './studioDraft';
import { loadAllData } from './testData';
import { hasVerificationNote, verificationNoteText } from './verificationNotes';
import type { ComplaintFormValues } from '../types/app';

await loadAllData();

const everyAuthority = () => [
  ...getCore()!.stateAuthorities,
  ...getOrderedDistricts().flatMap((d) => getDistrictData(d.id)!.authorities),
];

test('the Section 19 notice is cited only when the citizen turns it on', () => {
  const district = getDistrictById('gj-kutch')!;
  const issue = getIssueById('industrial-pollution')!;
  const authority = resolveEscalationLadder(district.id, issue.id, 'bhuj')!.tiers.flatMap((t) => t.authorities).find((a) => a.department === 'gpcb-ro')!;
  const values: ComplaintFormValues = {
    applicantName: 'A', applicantContact: '1', isAnonymous: false, districtId: district.id, talukaId: 'bhuj', villageOrLandmark: '',
    surveyOrPlotNo: '', incidentDate: '', incidentTimeOrPattern: '', issueCategoryId: issue.id, authorityId: authority.id,
    description: 'Smoke every night.', priorRefNo: '', selectedEvidence: [], includeEpaSec19Notice: false, letterLanguage: 'bilingual',
  };
  const off = generateComplaintLetter(values, district, authority, issue);
  assert.doesNotMatch(off.fullPlainText, /S\.19|Section 19|કલમ ૧૯/);
  assert.doesNotMatch(off.legalActsCited.join(' '), /19 \(|S\.19|Section 19/);
  assert.match(off.fullPlainText, /Water Act 1974 S\.33A; Air Act 1981 S\.31A\./);
  const on = generateComplaintLetter({ ...values, includeEpaSec19Notice: true }, district, authority, issue);
  assert.match(on.fullPlainText, /EPA 1986 S\.19 \(60-day notice\)/);
  assert.match(on.fullPlainText, /કલમ ૧૯/);
});

test('punctuation, spacing or a few characters do not turn an example into a complaint', () => {
  for (const lang of ['en', 'gu', 'hi'] as const) {
    const sample = getSampleDescription('industrial-pollution', lang);
    for (const tweak of [`${sample}.`, `${sample} !!`, sample.replace(/[.।,]/g, ''), `  ${sample.toUpperCase()}  `, `${sample} ok`]) {
      assert.equal(isUneditedSample(tweak), true, `${lang}: ${tweak.slice(-20)}`);
    }
    assert.equal(isUneditedSample(`${sample} Seen near the Ranjitnagar bus stand.`), false, lang);
  }
  assert.equal(isUneditedSample(''), false);
  assert.equal(isUneditedSample('Black smoke from the chimney.'), false);
});

test('every office code and every verification note has wording for citizens', () => {
  for (const a of everyAuthority()) {
    assert.ok(hasDepartmentLabel(a.department), a.department);
    if (!a.verificationNote) continue;
    assert.ok(hasVerificationNote(a.verificationNote), `${a.id}: ${a.verificationNote}`);
    for (const lang of ['en', 'gu', 'hi'] as const) {
      assert.doesNotMatch(verificationNoteText(a.verificationNote, lang), /blueprint|needs_review/i);
    }
  }
  assert.doesNotMatch(verificationNoteText('TODO from the Blueprint', 'en'), /Blueprint/);
  assert.notEqual(departmentLabel('gpcb-ro', 'gu'), 'gpcb-ro');
});

test('a new place drops the chosen office; the same place keeps it', () => {
  const chosen = { districtId: 'gj-kutch', talukaId: 'bhuj', issueCategoryId: 'industrial-pollution', authorityId: 'kut-gpcb-ro-west' };
  assert.equal(mergeSelection(chosen, { districtId: 'gj-kutch', talukaId: 'bhuj' }), chosen);
  assert.equal(mergeSelection(chosen, { villageName: 'Madhapar' }).authorityId, 'kut-gpcb-ro-west');
  assert.equal(mergeSelection(chosen, { talukaId: 'nakhatrana' }).authorityId, undefined);
});

test('any typed field, not only the description, counts as a letter in progress', () => {
  const blank = Object.fromEntries(['applicantName', 'applicantContact', 'villageOrLandmark', 'surveyOrPlotNo',
    'incidentDate', 'incidentTimeOrPattern', 'description', 'priorRefNo'].map((k) => [k, ''])) as unknown as ComplaintFormValues;
  assert.equal(hasTypedText(null), false);
  assert.equal(hasTypedText(blank), false);
  assert.equal(hasTypedText({ ...blank, surveyOrPlotNo: '42' }), true);
  assert.equal(hasTypedText({ ...blank, applicantName: 'A' }), true);
});
