import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAuthorityForClipboard,
  getAllAuthorities,
  getGuideById,
  resolveSubmissionGuide,
  getDistrictById,
  getDistricts,
  getIgodPortalUrl,
  getIssueCategories,
  getOrderedDistricts,
  lookupByPincode,
  needsOfficeChoice,
  defaultTalukaId,
  resolveEscalationLadder,
} from './routingEngine';
import { getCore, getDistrictData } from './dataLoader';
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
  assert.equal(ahmedabad.talukas.length, 12);
  assert.ok(ahmedabad.talukas.some((t) => t.id === 'amc-urban'));
});

test('PIN code lookup resolves verified pilot PINs and rejects invalid/unmapped PINs', () => {
  assert.equal(lookupByPincode('389001')?.taluka.id, 'godhra');
  assert.equal(lookupByPincode('389350')?.taluka.id, 'halol');
  assert.equal(lookupByPincode('380001')?.district.id, 'gj-ahmedabad');
  assert.equal(lookupByPincode('380059')?.taluka.id, 'amc-urban');
  assert.equal(lookupByPincode('382445')?.taluka.id, 'ahd-east');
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
  assert.ok(level1Ids.includes('police-112'));
  assert.ok(level1Ids.includes('gj-panchmahal-gram-panchayat'));

  const level2Ids = res.tiers[1].authorities.map((a) => a.id);
  assert.deepEqual(level2Ids, ['pan-gpcb-ro']);

  const level3Ids = res.tiers[2].authorities.map((a) => a.id);
  assert.ok(level3Ids.includes('gpcb-ho'));
  assert.ok(level3Ids.includes('swagat-cmo'));
  assert.ok(level3Ids.includes('ngt-wzb'));
  assert.ok(level3Ids.includes('paryavaran-mitra'));
});

test('Ahmedabad noise pollution resolves Dial 112 and ACP Noise Nodal Officer', () => {
  const res = resolveEscalationLadder('gj-ahmedabad', 'noise-pollution', 'amc-urban');
  assert.ok(res);
  assert.ok(res.tiers[0].authorities.some((a) => a.id === 'police-112'));
  assert.ok(res.tiers[1].authorities.some((a) => a.id === 'ahd-noise-nodal'));
});

test('districts without listed offices generate clean official Collectorate fallback with IGOD link', (t) => {
  // All 34 districts now list offices, so one is emptied to exercise the fallback.
  const data = getDistrictData('gj-amreli')!;
  const meta = getCore()!.meta.districts.find((d) => d.id === 'gj-amreli')!;
  const { authorities } = data;
  const { hasAuthorities } = meta;
  data.authorities = [];
  meta.hasAuthorities = false;
  t.after(() => {
    data.authorities = authorities;
    meta.hasAuthorities = hasAuthorities;
  });
  const res = resolveEscalationLadder('gj-amreli', 'water-body-damage')!;
  assert.ok(res);
  assert.equal(res.isFallbackDistrict, true);

  const fallback = res.tiers[1].authorities.find((a) => a.id === 'gj-amreli-collector-fallback');
  assert.ok(fallback);
  assert.equal(fallback.portalUrl, getDistrictById('gj-amreli')?.portalUrl);
  assert.equal(fallback.verificationStatus, 'needs_review');
  assert.ok(fallback.filingWindowNote?.en.includes(IGOD_GUJARAT_PORTAL_URL));
  assert.equal(fallback.phones.length, 0);
  assert.equal(resolveSubmissionGuide(fallback), undefined);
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
      res?.tiers[1].authorities.filter((a) => a.department === 'gpcb-ro').map((a) => a.id),
      [`gpcb-ro-${city}`]
    );
  }
});

test('Vav-Tharad uses its own portal and Collector, never Banaskantha’s', () => {
  assert.equal(getDistrictById('gj-vav-tharad')?.portalUrl, 'https://vavtharad.nic.in/');
  const res = resolveEscalationLadder('gj-vav-tharad', 'water-body-damage', 'tharad');
  const ids = res!.tiers[1].authorities.map((a) => a.id);
  assert.ok(ids.includes('vav-collector'), ids.join());
  assert.ok(ids.includes('gpcb-ho'));
});

test('rural talukas never get a city civic desk or a neighbour’s officer', () => {
  for (const district of getDistricts().filter((d) => d.hasAuthorities)) {
    for (const taluka of district.talukas.filter((t) => t.type === 'rural')) {
      for (const issue of ISSUE_CATEGORIES) {
        for (const a of resolveEscalationLadder(district.id, issue.id, taluka.id)!.tiers.flatMap((t) => t.authorities)) {
          // Wadhwan is the Surendranagar Municipal Corporation's own town.
          if (taluka.id !== 'wadhwan') assert.notEqual(a.department, 'municipal', `${taluka.id} ${a.id}`);
          if (['mamlatdar', 'sdm', 'tdo'].includes(a.department) && a.talukaId) assert.equal(a.talukaId, taluka.id);
        }
      }
    }
  }
});

test('rural Ahmedabad goes to the Rural GPCB office, with no city noise officer', () => {
  for (const taluka of getDistrictById('gj-ahmedabad')!.talukas.filter((t) => t.type === 'rural')) {
    const air = resolveEscalationLadder('gj-ahmedabad', 'industrial-pollution', taluka.id)!;
    assert.deepEqual(air.tiers[1].authorities.map((a) => a.id), ['ahd-gpcb-rural'], taluka.id);
    const noise = resolveEscalationLadder('gj-ahmedabad', 'noise-pollution', taluka.id)!;
    assert.ok(!noise.tiers[1].authorities.some((a) => a.id === 'ahd-noise-nodal'), taluka.id);
  }
});

test('noise complaints always have a police desk for a written letter', () => {
  for (const district of getDistricts()) {
    const res = resolveEscalationLadder(district.id, 'noise-pollution')!;
    assert.ok(res.tiers[1].authorities.some((a) => ['noise-police', 'sp-police'].includes(a.department)), district.id);
  }
});

test('transliterated village names have no mid-word capitals', () => {
  for (const d of getDistricts()) {
    for (const v of d.talukas.flatMap((t) => t.villagesOrWards)) {
      if (v.verificationStatus === 'needs_review' && v.name.gu !== v.name.en) {
        assert.doesNotMatch(v.name.en, /[a-z][A-Z]|[\u0A80-\u0AFF]/, `${d.id} ${v.id}`);
      }
    }
  }
});

test('submission guides resolve by department, with Gujarat and Central RTI kept apart', () => {
  const by = (id: string) => resolveSubmissionGuide(getAllAuthorities().find((a) => a.id === id)!);
  assert.equal(by('swagat-cmo')?.officialSubmitUrl, 'https://swagat.gujarat.gov.in/');
  assert.equal(by('cpgrams')?.loginRequirement, 'required');
  assert.equal(by('ahd-amc-ccrs')?.officialSubmitUrl, 'https://www.amccrs.com/Complaint/Register');
  assert.equal(by('pan-mam-halol')?.mode, 'in_person');
  assert.equal(by('police-112'), undefined);
  assert.equal(by('vad-vmc'), undefined); // no AMC guide inherited by another city
  assert.ok(getGuideById('rti-gujarat')?.steps[0].en.includes('₹20'));
  assert.ok(getGuideById('rti-central')?.steps[0].en.includes('₹10'));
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
  const gpcb = res.tiers[1].authorities.find((a) => a.id === 'pan-gpcb-ro');
  assert.ok(gpcb);
  const formatted = formatAuthorityForClipboard(gpcb, 'en');
  assert.ok(formatted.includes('GPCB Regional Office (Godhra)'));
  assert.ok(formatted.includes('Halol GIDC'));
  assert.ok(formatted.includes('ro-gpcb-godh@gujarat.gov.in'));
});

test('Kutch and Bharuch map only an office\'s own town; elsewhere both offices are offered', () => {
  const offices = (district: string, issue: string, taluka: string, dept: string) =>
    resolveEscalationLadder(district, issue, taluka)!
      .tiers.flatMap((t) => t.authorities)
      .filter((a) => a.department === dept)
      .map((a) => a.id)
      .sort();
  assert.deepEqual(offices('gj-kutch', 'industrial-pollution', 'bhuj', 'gpcb-ro'), ['kut-gpcb-ro-west']);
  assert.deepEqual(offices('gj-kutch', 'noise-pollution', 'gandhidham', 'sp-police'), ['kut-sp-east']);
  assert.equal(offices('gj-kutch', 'industrial-pollution', 'rapar', 'gpcb-ro').length, 2);
  assert.equal(offices('gj-bharuch', 'industrial-pollution', 'jhagadia', 'gpcb-ro').length, 2);
  assert.deepEqual(offices('gj-bharuch', 'industrial-pollution', 'ankleshwar', 'gpcb-ro'), ['bha-gpcb-ro-ankleshwar']);
});

test('a city taluka without a municipal record still gets a contact-free municipal desk', () => {
  const desks = resolveEscalationLadder('gj-anand', 'village-civic-infra', 'anand-city')!
    .tiers[0].authorities.filter((a) => a.department === 'municipal');
  assert.equal(desks.length, 1);
  assert.deepEqual([desks[0].phones, desks[0].emails], [[], []]);
});

test('a dual-office district forces a choice only where no office town settles it', () => {
  const offered = (district: string, taluka: string | undefined, issue = 'industrial-pollution') =>
    resolveEscalationLadder(district, issue, taluka)!.tiers.flatMap((t) => t.authorities);
  const mustChoose = (district: string, taluka: string | undefined, dept: string, issue?: string) => {
    const list = offered(district, taluka, issue);
    return needsOfficeChoice(list.find((a) => a.department === dept)!, list);
  };
  assert.equal(mustChoose('gj-kutch', 'rapar', 'gpcb-ro'), true);
  assert.equal(mustChoose('gj-kutch', undefined, 'gpcb-ro'), true);
  assert.equal(mustChoose('gj-kutch', 'mundra', 'gpcb-ro'), false);
  assert.equal(offered('gj-kutch', 'mundra').find((a) => a.department === 'gpcb-ro')!.id, 'kut-gpcb-ro-east');
  assert.equal(mustChoose('gj-kutch', 'mundra', 'sp-police', 'noise-pollution'), true);
  assert.equal(mustChoose('gj-bharuch', 'jhagadia', 'gpcb-ro'), true);
  assert.equal(mustChoose('gj-bharuch', 'ankleshwar', 'gpcb-ro'), false);
  assert.equal(mustChoose('gj-ahmedabad', undefined, 'gpcb-ro'), true);
  assert.equal(mustChoose('gj-rajkot', 'raj-city', 'mamlatdar', 'gauchar-encroachment'), true);
  assert.equal(defaultTalukaId(getDistrictById('gj-kutch')), '');
  assert.equal(defaultTalukaId(getDistrictById('gj-valsad')), '');
  assert.equal(defaultTalukaId(getDistrictById('gj-surat')), '');
});

test('Wadhwan offers the Surendranagar Municipal Corporation alongside the Gram Panchayat', () => {
  const ids = resolveEscalationLadder('gj-surendranagar', 'waste-open-burning', 'wadhwan')!.tiers.flatMap((t) => t.authorities.map((a) => a.id));
  assert.ok(ids.includes('snr-snmc'));
});
