import { canAddEpaSec19Notice } from './complaintGenerator';
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComplaintLetter, getSampleDescription } from './complaintGenerator';
import { getDistrictById, getIssueById, getIssueCategories, resolveEscalationLadder } from './routingEngine';
import { loadAllData } from './testData';
import type { ComplaintFormValues } from '../types/app';

await loadAllData();

/** Proper names and codes that are written in Latin letters in Gujarati correspondence too. */
const LATIN_OK = /\b(GPCB|ERSS|GIDC|PCCF|NWRWS|SWAGAT|CPGRAMS|NGT|TDO|DDO|SDM|DJ|CMO|DARPG|SP|ACP|RFO|DCF|PCCF|AMC|VMC|SMC|RMC|JMC|JuMC|SNMC|CCRS|ATR|RTI|IV|A|B)\b/g;

test('the Gujarati letter carries no English sentences, whatever language the form was filled in', () => {
  const district = getDistrictById('gj-panchmahal')!;
  for (const issue of getIssueCategories()) {
    const authorities = resolveEscalationLadder(district.id, issue.id, 'ghoghamba')!.tiers.flatMap((t) => t.authorities);
    for (const authority of authorities) {
      const values: ComplaintFormValues = {
        applicantName: '', applicantContact: '', isAnonymous: false, districtId: district.id, talukaId: 'ghoghamba',
        villageOrLandmark: '', surveyOrPlotNo: '', incidentDate: '', incidentTimeOrPattern: '', issueCategoryId: issue.id,
        authorityId: authority.id, description: getSampleDescription(issue.id, 'gu'), priorRefNo: '',
        selectedEvidence: issue.evidenceChecklist.map((e) => e.en), includeEpaSec19Notice: true, letterLanguage: 'gu',
      };
      // Official postal addresses and mailboxes are quoted as published.
      const text = generateComplaintLetter(values, district, authority, issue)
        .fullPlainText.split('\n')
        .filter((line) => line !== authority.address && !line.includes('@'))
        .join('\n')
        .replace(LATIN_OK, '');
      assert.deepEqual(text.match(/[A-Za-z]{2,}/g) ?? [], [], `${issue.id} ${authority.id}`);
    }
  }
});

test('a cleared incident date is left blank, not filled with today', () => {
  const issue = getIssueCategories()[0];
  const district = getDistrictById('gj-panchmahal')!;
  const letter = generateComplaintLetter(
    { applicantName: '', applicantContact: '', isAnonymous: true, districtId: district.id, talukaId: 'halol', villageOrLandmark: '',
      surveyOrPlotNo: '', incidentDate: '', incidentTimeOrPattern: '', issueCategoryId: issue.id, authorityId: '', description: 'x',
      priorRefNo: '', selectedEvidence: [], includeEpaSec19Notice: false, letterLanguage: 'en' },
    district, resolveEscalationLadder(district.id, issue.id, 'halol')!.tiers[1].authorities[0], issue,
  );
  assert.match(letter.bodyText, /____-__-__/);
});

test('a Section 19 notice appears only on a named letter to GPCB', () => {
  assert.equal(canAddEpaSec19Notice('industrial-pollution', 'gpcb-ro', false), true);
  assert.equal(canAddEpaSec19Notice('industrial-pollution', 'gpcb-ro', true), false);
  assert.equal(canAddEpaSec19Notice('water-body-damage', 'gram-panchayat', false), false);
});

test('a village-works letter does not cite the RTI Act as a law that was broken', () => {
  const district = getDistrictById('gj-panchmahal')!;
  const issue = getIssueById('village-civic-infra')!;
  const authority = resolveEscalationLadder(district.id, issue.id, 'ghoghamba')!.tiers[0].authorities[0];
  const letter = generateComplaintLetter(
    { applicantName: '', applicantContact: '', isAnonymous: false, districtId: district.id, talukaId: 'ghoghamba', villageOrLandmark: '',
      surveyOrPlotNo: '', incidentDate: '', incidentTimeOrPattern: '', issueCategoryId: issue.id, authorityId: authority.id,
      description: 'Drain broken for a month.', priorRefNo: '', selectedEvidence: [], includeEpaSec19Notice: false, letterLanguage: 'bilingual' },
    district, authority, issue
  );
  assert.ok(letter.bodyText.includes('Gujarat Panchayats Act 1993'));
  assert.ok(!/RTI Act|માહિતી અધિકાર/.test(letter.bodyText));
});
