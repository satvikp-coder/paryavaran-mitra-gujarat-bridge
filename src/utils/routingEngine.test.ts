import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAuthorityForClipboard,
  getDistrictById,
  getDistricts,
  getIgodPortalUrl,
  getIssueCategories,
  getOrderedDistricts,
  lookupByPincode,
  resolveEscalationLadder,
} from './routingEngine';
import { loadAllData } from './testData';

await loadAllData();
const GUJARAT_DISTRICTS = getDistricts();
const ISSUE_CATEGORIES = getIssueCategories();
const IGOD_GUJARAT_PORTAL_URL = getIgodPortalUrl();

test('includes all 34 Gujarat districts with unique IDs and Vav-Tharad marked newly formed', () => {
  assert.equal(GUJARAT_DISTRICTS.length, 34);
  const ids = new Set(GUJARAT_DISTRICTS.map((d) => d.id));
  assert.equal(ids.size, 34);

  const vav = getDistrictById('gj-vav-tharad');
  assert.ok(vav);
  assert.equal(vav.isNewlyFormed, true);
  assert.equal(vav.isPilot, false);

  const ordered = getOrderedDistricts();
  assert.equal(ordered[0].isPilot, true);
  assert.equal(ordered[1].isPilot, true);
  assert.equal(ordered[2].isPilot, false);
});

test('pilot districts include complete taluka/zone sets', () => {
  const panchmahal = getDistrictById('gj-panchmahal');
  assert.ok(panchmahal);
  assert.equal(panchmahal.isPilot, true);
  assert.equal(panchmahal.talukas.length, 7);

  const ahmedabad = getDistrictById('gj-ahmedabad');
  assert.ok(ahmedabad);
  assert.equal(ahmedabad.isPilot, true);
  assert.equal(ahmedabad.talukas.length, 8);
  assert.ok(ahmedabad.talukas.some((t) => t.id === 'amc-urban'));
});

test('PIN code lookup resolves verified pilot PINs and rejects invalid/unmapped PINs', () => {
  assert.equal(lookupByPincode('389001')?.taluka.id, 'godhra');
  assert.equal(lookupByPincode('389350')?.taluka.id, 'halol');
  assert.equal(lookupByPincode('380001')?.district.id, 'gj-ahmedabad');
  assert.equal(lookupByPincode('380059')?.taluka.id, 'amc-urban');
  assert.equal(lookupByPincode('382445')?.taluka.id, 'amc-urban');
  assert.equal(lookupByPincode('382213')?.taluka.id, 'sanand');

  assert.equal(lookupByPincode('12345'), null);
  assert.equal(lookupByPincode('999999'), null);
});

test('Panchmahal industrial pollution resolves verified GPCB RO Godhra, Collector, and state escalation', () => {
  const res = resolveEscalationLadder('gj-panchmahal', 'industrial-pollution', 'halol');
  assert.ok(res);
  assert.equal(res.isFallbackDistrict, false);
  assert.equal(res.tiers.length, 3);

  const level1Ids = res.tiers[0].authorities.map((a) => a.id);
  assert.ok(level1Ids.includes('pan-gpcb-ro'));
  assert.ok(level1Ids.includes('police-112'));

  const level2Ids = res.tiers[1].authorities.map((a) => a.id);
  assert.ok(level2Ids.includes('pan-collector'));
  assert.ok(level2Ids.includes('pan-sdm-halol'));
  assert.ok(level2Ids.includes('pan-mam-halol'));

  const level3Ids = res.tiers[2].authorities.map((a) => a.id);
  assert.ok(level3Ids.includes('gpcb-ho'));
  assert.ok(level3Ids.includes('swagat-cmo'));
  assert.ok(level3Ids.includes('ngt-wzb'));
  assert.ok(level3Ids.includes('paryavaran-mitra'));
});

test('Ahmedabad noise pollution resolves Dial 112 and ACP Noise Nodal Officer', () => {
  const res = resolveEscalationLadder('gj-ahmedabad', 'noise-pollution', 'amc-urban');
  assert.ok(res);
  const level1Ids = res.tiers[0].authorities.map((a) => a.id);
  assert.ok(level1Ids.includes('police-112'));
  assert.ok(level1Ids.includes('ahd-noise-nodal'));
});

test('non-pilot districts generate clean official Collectorate fallback with IGOD link', () => {
  const res = resolveEscalationLadder('gj-surat', 'water-body-damage');
  assert.ok(res);
  assert.equal(res.isFallbackDistrict, true);

  const level2 = res.tiers[1].authorities;
  const fallback = level2.find((a) => a.id === 'gj-surat-collector-fallback');
  assert.ok(fallback);
  assert.equal(fallback.portalUrl, 'https://surat.nic.in/');
  assert.equal(fallback.verificationStatus, 'needs_review');
  assert.ok(fallback.filingWindowNote?.en.includes(IGOD_GUJARAT_PORTAL_URL));
  assert.equal(fallback.phones.length, 0);

  const level3Ids = res.tiers[2].authorities.map((a) => a.id);
  assert.ok(level3Ids.includes('gpcb-ho'));
  assert.ok(level3Ids.includes('paryavaran-mitra'));
});

test('all 7 issue categories define trilingual copy, 3 tiers, Acts, evidence checklist, and anonymity advice', () => {
  assert.equal(ISSUE_CATEGORIES.length, 7);
  for (const issue of ISSUE_CATEGORIES) {
    assert.ok(issue.title.en && issue.title.gu && issue.title.hi);
    assert.ok(issue.shortDesc.en && issue.shortDesc.gu && issue.shortDesc.hi);
    assert.ok(issue.acts.length >= 2);
    assert.ok(issue.evidenceChecklist.length >= 3);
    assert.ok(issue.anonymityAdvice.en && issue.anonymityAdvice.gu && issue.anonymityAdvice.hi);
    assert.deepEqual(
      issue.tiers.map((t) => t.level),
      [1, 2, 3]
    );
  }
});

test('Vadodara, Surat and Rajkot resolve their own GPCB regional office', () => {
  for (const city of ['vadodara', 'surat', 'rajkot']) {
    const res = resolveEscalationLadder(`gj-${city}`, 'industrial-pollution');
    assert.deepEqual(
      res?.tiers[0].authorities.filter((a) => a.department === 'gpcb-ro').map((a) => a.id),
      [`gpcb-ro-${city}`]
    );
  }
});

test('Vav-Tharad has no borrowed portal; its fallback card points at IGOD', () => {
  assert.equal(getDistrictById('gj-vav-tharad')?.portalUrl, null);
  const res = resolveEscalationLadder('gj-vav-tharad', 'village-civic-infra');
  const fallback = res?.tiers[1].authorities.find((a) => a.id === 'gj-vav-tharad-collector-fallback');
  assert.equal(fallback?.portalUrl, IGOD_GUJARAT_PORTAL_URL);
  assert.equal(fallback?.lastVerifiedDate, null);
});

test('Ahmedabad never offers another zone’s SDM', () => {
  for (const taluka of getDistrictById('gj-ahmedabad')!.talukas) {
    const res = resolveEscalationLadder('gj-ahmedabad', 'gauchar-encroachment', taluka.id);
    for (const a of res!.tiers.flatMap((t) => t.authorities)) {
      if (a.department === 'sdm') assert.equal(a.talukaId, taluka.id);
    }
  }
});

test('helplines are never cited as Acts', () => {
  for (const issue of ISSUE_CATEGORIES) {
    assert.ok(issue.acts.every((act) => !/helpline|CCRS/i.test(act)), issue.id);
  }
});

test('formatAuthorityForClipboard includes name, phone, email, and address', () => {
  const res = resolveEscalationLadder('gj-panchmahal', 'industrial-pollution', 'halol');
  assert.ok(res);
  const gpcb = res.tiers[0].authorities.find((a) => a.id === 'pan-gpcb-ro');
  assert.ok(gpcb);
  const formatted = formatAuthorityForClipboard(gpcb, 'en');
  assert.ok(formatted.includes('GPCB Regional Office (Godhra)'));
  assert.ok(formatted.includes('02672-245869'));
  assert.ok(formatted.includes('ro-gpcb-godh@gujarat.gov.in'));
});
