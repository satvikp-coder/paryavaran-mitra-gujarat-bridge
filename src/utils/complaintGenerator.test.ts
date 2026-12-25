import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getAuthorityById, getDistrictById, getIssueById } from './routingEngine';
import {
  buildMailtoUrl,
  buildWhatsAppShareUrl,
  generateComplaintLetter,
  getSampleDescription,
  isUneditedSample,
  supportsEpaSec19Notice,
} from './complaintGenerator';
import {
  createTrackedCaseFromDraft,
  generateReferenceCode,
  readTrackedCases,
  saveTrackedCase,
  TRACKED_CASES_STORAGE_KEY,
} from './caseTracker';
import { loadAllData } from './testData';
import type { ComplaintFormValues } from '../types/app';

await loadAllData();

const BASE_VALUES: ComplaintFormValues = {
  applicantName: 'Rameshbhai Patel',
  applicantContact: '+91 98250 12345',
  isAnonymous: false,
  districtId: 'gj-panchmahal',
  talukaId: 'halol',
  villageOrLandmark: 'Ranjitnagar, near primary school',
  surveyOrPlotNo: 'Plot 1403',
  incidentDate: '2026-12-20',
  incidentTimeOrPattern: 'Daily 11 PM – 4 AM',
  issueCategoryId: 'industrial-pollution',
  authorityId: 'pan-gpcb-ro',
  description: 'Dark smoke and chemical wastewater discharged into village stream.',
  priorRefNo: 'GPCB-INW-2026-88',
  selectedEvidence: ['Timestamped smoke photo', 'Discharge pipe video'],
  includeEpaSec19Notice: false,
  letterLanguage: 'en',
};

const SAMPLE_ISSUES = Object.fromEntries(
  ['industrial-pollution', 'water-body-damage', 'noise-pollution', 'tree-forest-wildlife', 'village-civic-infra', 'gauchar-encroachment', 'waste-open-burning'].map((id) => [id, true])
);

test('generates crisp English formal application with statutory Acts and inward stamp box', () => {
  const district = getDistrictById('gj-panchmahal')!;
  const authority = getAuthorityById('pan-gpcb-ro')!;
  const issue = getIssueById('industrial-pollution')!;

  const letter = generateComplaintLetter(BASE_VALUES, district, authority, issue);
  assert.ok(letter.toBlock.includes('GPCB Regional Office (Godhra)'));
  assert.ok(letter.bodyText.includes('Water Act 1974 S.33A'));
  assert.ok(letter.bodyText.includes('Rameshbhai Patel'));
  assert.ok(letter.bodyText.includes('GPCB-INW-2026-88'));
  assert.ok(letter.bodyText.includes('Timestamped smoke photo'));
  assert.ok(letter.inwardBoxText.includes('INWARD STAMP BOX'));
  assert.equal(letter.suggestedEscalationDays, 7);
});

test('generates formal Gujarati administrative application with required headings', () => {
  const district = getDistrictById('gj-panchmahal')!;
  const authority = getAuthorityById('pan-gpcb-ro')!;
  const issue = getIssueById('industrial-pollution')!;

  const letter = generateComplaintLetter(
    { ...BASE_VALUES, letterLanguage: 'gu' },
    district,
    authority,
    issue
  );
  assert.ok(letter.toBlock.startsWith('પ્રતિ,'));
  assert.ok(letter.ccBlock.includes('નકલ રવાના'));
  assert.ok(letter.bodyText.includes('વિષય:'));
  assert.ok(letter.bodyText.includes('હકીકત:'));
  assert.ok(letter.bodyText.includes('બિડાણ'));
  assert.ok(letter.bodyText.includes('માંગણી:'));
  assert.ok(letter.inwardBoxText.includes('પહોંચ / ઇનવર્ડ નંબર બોક્સ'));
});

test('generates stacked bilingual Gujarati + English application', () => {
  const district = getDistrictById('gj-panchmahal')!;
  const authority = getAuthorityById('pan-gpcb-ro')!;
  const issue = getIssueById('industrial-pollution')!;

  const letter = generateComplaintLetter(
    { ...BASE_VALUES, letterLanguage: 'bilingual' },
    district,
    authority,
    issue
  );
  assert.ok(letter.toBlock.includes('પ્રતિ,'));
  assert.ok(letter.toBlock.includes('To,'));
  assert.ok(letter.bodyText.includes('૧. હકીકત:'));
  assert.ok(letter.bodyText.includes('1. FACTS OF THE INCIDENT:'));
});

test('appends EPA 1986 Section 19 60-day prior notice clause when toggled on', () => {
  const district = getDistrictById('gj-panchmahal')!;
  const authority = getAuthorityById('pan-gpcb-ro')!;
  const issue = getIssueById('industrial-pollution')!;

  const letter = generateComplaintLetter(
    { ...BASE_VALUES, letterLanguage: 'bilingual', includeEpaSec19Notice: true },
    district,
    authority,
    issue
  );
  assert.ok(letter.bodyText.includes('sixty (60) days notice under Section 19(b) in Form IV'));
  assert.ok(letter.bodyText.includes('૬૦ દિવસની નોટિસ ફોર્મ IV'));
  assert.ok(letter.bodyText.includes('by registered post acknowledgement due'));
  assert.ok(letter.legalActsCited.includes('EPA 1986 Section 19 (60-Day Notice)'));
  assert.equal(supportsEpaSec19Notice('industrial-pollution'), true);
  assert.equal(supportsEpaSec19Notice('noise-pollution'), false);
});

test('anonymous mode hides personal applicant name and contact cleanly', () => {
  const district = getDistrictById('gj-panchmahal')!;
  const authority = getAuthorityById('pan-gpcb-ro')!;
  const issue = getIssueById('industrial-pollution')!;

  const letter = generateComplaintLetter(
    { ...BASE_VALUES, isAnonymous: true },
    district,
    authority,
    issue
  );
  assert.equal(letter.bodyText.includes('Rameshbhai Patel'), false);
  assert.equal(letter.bodyText.includes('+91 98250 12345'), false);
  assert.ok(letter.bodyText.includes('Anonymous Representation'));
});

test('buildMailtoUrl and buildWhatsAppShareUrl safely encode and cap length', () => {
  const district = getDistrictById('gj-panchmahal')!;
  const authority = getAuthorityById('pan-gpcb-ro')!;
  const issue = getIssueById('industrial-pollution')!;
  const longLetter = generateComplaintLetter(
    { ...BASE_VALUES, letterLanguage: 'bilingual', description: 'A'.repeat(2400) },
    district,
    authority,
    issue
  );

  const mailto = buildMailtoUrl(authority, longLetter);
  assert.ok(mailto.startsWith('mailto:ro-gpcb-godh@gujarat.gov.in?'));
  assert.ok(mailto.length <= 1900);
  assert.ok(decodeURIComponent(mailto).includes('Please paste the full letter here'));

  const wa = buildWhatsAppShareUrl(longLetter, '+91 83200 02000');
  assert.ok(wa.startsWith('https://wa.me/918320002000?text='));
  assert.ok(getSampleDescription('water-body-damage', 'gu').length > 20);
});

test('caseTracker creates PM-YYYY-XXXX references and saves/reads from localStorage', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
  };

  try {
    const district = getDistrictById('gj-panchmahal')!;
    const authority = getAuthorityById('pan-gpcb-ro')!;
    const issue = getIssueById('industrial-pollution')!;
    const letter = generateComplaintLetter(BASE_VALUES, district, authority, issue);

    const fixedNow = new Date('2026-12-23T00:00:00.000Z');
    assert.match(generateReferenceCode(fixedNow), /^PM-2026-\d{4}$/);

    const record = createTrackedCaseFromDraft(BASE_VALUES, district, authority, issue, letter, fixedNow);
    assert.match(record.referenceCode, /^PM-2026-\d{4}$/);
    assert.equal(record.nextEscalationDate, '2026-12-30');
    assert.equal(record.status, 'drafted');

    saveTrackedCase(record);
    const loaded = readTrackedCases();
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].referenceCode, record.referenceCode);
    assert.equal(store.has(TRACKED_CASES_STORAGE_KEY), true);
  } finally {
    (globalThis as unknown as { window?: unknown }).window = prevWindow;
  }
});

test('a blank description yields a placeholder, never sample allegations', () => {
  const district = getDistrictById('gj-panchmahal')!;
  const authority = getAuthorityById('pan-gpcb-ro')!;
  for (const issueId of Object.keys(SAMPLE_ISSUES)) {
    const issue = getIssueById(issueId)!;
    for (const lang of ['en', 'gu', 'bilingual'] as const) {
      const letter = generateComplaintLetter(
        { ...BASE_VALUES, issueCategoryId: issueId, letterLanguage: lang, description: '   ' },
        district,
        authority,
        issue
      );
      if (lang !== 'gu') assert.ok(letter.fullPlainText.includes('[Describe the exact incident, location, and impact here]'));
      if (lang !== 'en') assert.ok(letter.fullPlainText.includes('[અહીં ઘટના, સ્થળ અને અસરની વિગત લખો]'));
      for (const sampleLang of ['en', 'gu'] as const) {
        assert.ok(!letter.fullPlainText.includes(getSampleDescription(issueId, sampleLang)), `${issueId} ${lang}`);
      }
    }
  }
});

test('no view builds a wa.me link to a Paryavaran Mitra number', () => {
  const studio = readFileSync(new URL('../views/ComplaintStudioView.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(studio, /buildWhatsAppShareUrl\([^)]*PM_DESK|wa\.me\/91(97148|94271)/);
});

test('unedited example text is recognised for every issue and language until edited', () => {
  for (const issueId of Object.keys(SAMPLE_ISSUES)) {
    for (const lang of ['en', 'gu', 'hi'] as const) {
      const sample = getSampleDescription(issueId, lang);
      assert.ok(isUneditedSample(sample) && isUneditedSample(`  ${sample}\n`), `${issueId} ${lang}`);
      assert.ok(!isUneditedSample(`${sample} Near the bus stand.`), `${issueId} ${lang}`);
    }
  }
  assert.ok(!isUneditedSample(''));
});
