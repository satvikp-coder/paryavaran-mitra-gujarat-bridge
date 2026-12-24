import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateData } from '../../scripts/validate-data';
import { getAllAuthorities } from './routingEngine';
import { DATA_DIR, loadAllData } from './testData';

const dataDir = fileURLToPath(DATA_DIR);
await loadAllData();

/** Runs the validator on a copy of the data with one file altered. */
function validateTampered(file: string, mutate: (data: any) => void): string[] {
  const dir = mkdtempSync(join(tmpdir(), 'pm-data-'));
  try {
    cpSync(dataDir, dir, { recursive: true });
    const path = join(dir, file);
    const data = JSON.parse(readFileSync(path, 'utf8'));
    mutate(data);
    writeFileSync(path, JSON.stringify(data));
    return validateData(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('shipped data passes validation', () => {
  assert.deepEqual(validateData(dataDir), []);
});

test('validator rejects broken or fabricated-looking data', () => {
  const state = 'authorities-state.json';
  const cases: Array<[string, (data: any) => void, RegExp]> = [
    ['meta.json', (m) => m.districts.pop(), /expected 34 districts/],
    ['meta.json', (m) => (m.districts[1].id = m.districts[0].id), /duplicate district id/],
    ['meta.json', (m) => (m.districts[0].name.hi = ' '), /missing "hi"/],
    [state, (s) => (s.authorities[0].lastVerifiedDate = '2026-04'), /lastVerifiedDate/],
    [state, (s) => (s.authorities[0].emails = ['nope']), /bad email/],
    [state, (s) => (s.authorities[0].portalUrl = 'http://x.gov.in'), /must be https/],
    [state, (s) => (s.authorities[0].officeName = 'TBD'), /placeholder token/],
    [state, (s) => (s.authorities[0].emails = ['a@example.com']), /placeholder token/],
    [state, (s) => (s.authorities[0].verificationStatus = 'ok'), /verificationStatus/],
    ['pincode-index.json', (p) => (p['389001'].talukaId = 'nowhere'), /unknown talukaId/],
    ['pincode-index.json', (p) => (p['389001'].districtId = 'gj-nowhere'), /unknown districtId/],
  ];
  for (const [file, mutate, expected] of cases) {
    const errors = validateTampered(file, mutate);
    assert.ok(errors.some((e) => expected.test(e)), `${file} ${expected}: got ${errors.join('; ')}`);
  }
});

// Hand-transcribed from the Blueprint pages 6-8. A contact not listed here must not be shipped
// without being added deliberately, with its source.
const BLUEPRINT_PHONES = `112|1926|079-232-54123|079-23232152|079-23222425|079-23262603|0265-2354850|0261-2442696|
0281-2474524|079-23257201|+91 7923250073|+91 7923250074|011-23386447|011-23401479|020-26056020|020-26140448|
+91 97148 39280|+91 94271 73787|+91 79 4895 0365|02672-242800|02672-242450|02672-253377|02672-242504|
02672-245869|02672-245996|02672-242942|02672-242939|02672-221066|02676-220277|02672-235339|02676-241231|
02670-226228|02670-226028|02678-244617|079-27551681|1077|155303|079-27556631|079-29295880|9825105886|
079-25506487|7567008965|9978405200|7567009038`;
// +91 97148 39280 is a Blueprint phone; that it is on WhatsApp is carried from the export, unconfirmed.
const BLUEPRINT_WHATSAPP = ['+91 8320002000', '+91 70309 30344', '+91 7567855303', '+91 97148 39280'];
const BLUEPRINT_EMAILS = `paryavaranmitra@yahoo.com ccrs@ahmedabadcity.gov.in` + ' ' + [
  'pccf-forest', 'cwlw', 'chairman-gpcb', 'ms-gpcb', 'ro-gpcb-vado', 'gpcb-sur', 'ro-gpcb-rajk', 'water',
  'collector-pan', 'rdc-pan', 'ddo-pan', 'sp-pan', 'ro-gpcb-godh', 'po-pan', 'mam-godhra', 'go-hal-pan',
  'mam-halol', 'mam-kaalol', 'mam-jambughoda', 'sdm-shr-pan', 'mam-shahera', 'mam-morva', 'mam-ghoghamba',
  'collector-ahd', 'Addl-collector-ahd', 'ro-gpcb-ahmc', 'ro-gpcb-ahme', 'ro-gpcb-ahmr', 'ddo-ahd',
  'acp-da-ahd', 'dycoll-west-ahd', 'sdm-daskroi-ahd', 'sdm-sanand-ahd',
].map((local) => `${local}@gujarat.gov.in`).join(' ') + ' ngt-pune@gov.in';

test('every shipped contact appears in the Blueprint', () => {
  const phones = new Set(BLUEPRINT_PHONES.split('|').map((p) => p.trim()));
  const emails = new Set(BLUEPRINT_EMAILS.split(/\s+/));
  for (const a of getAllAuthorities()) {
    for (const phone of a.phones) assert.ok(phones.has(phone), `${a.id}: unsourced phone ${phone}`);
    for (const email of a.emails) assert.ok(emails.has(email), `${a.id}: unsourced email ${email}`);
    if (a.whatsapp) assert.ok(BLUEPRINT_WHATSAPP.includes(a.whatsapp), `${a.id}: unsourced WhatsApp`);
  }
});

// Every street address shipped, as limited to Blueprint pages 6-8.
const BLUEPRINT_ADDRESSES = [
  'Statewide 24×7 integrated emergency dispatch, Gujarat',
  'Aranya Bhavan, Block A/B, 1st Flr, Sector 10/A, Gandhinagar - 382010',
  'Paryavaran Bhavan, Sector 10/A, Opp. Bij Nigam, Gandhinagar - 382010',
  'CMO, Sachivalaya, Gandhinagar',
  'DARPG, New Delhi',
  'New Admin Bldg, B-Wing, 1st Flr, Opp. Council Hall, Camp, Pune - 411001',
  '502, Raj Avenue, Bhaikakanagar, Thaltej, Ahmedabad - 380059',
  'GERI Compound, Race Course Rd - 390007',
  'Race Course Ring Rd, Rajkot - 360001',
  'Sardar Bhavan, Sachivalaya, Gandhinagar',
  'Jilla Seva Sadan-1, Civil Lines Rd, Godhra - 389001',
  'District Panchayat & SP Office, Godhra',
  '20 Haideri Soc., Civil Lines, Godhra',
  'Taluka Seva Sadan, Opp. District Court, Godhra',
  'Prant & Mamlatdar Office, Halol',
  'Mamlatdar Office, Kalol',
  'Mamlatdar Office, Jambughoda',
  'Prant & Mamlatdar Office, Shehra',
  'Mamlatdar Office, Morva Hadaf',
  'Mamlatdar Office, Ghoghamba',
  'Near Subhash Bridge Circle, RTO, Ashram Rd, Old Wadaj - 380027',
  'Danapith Rd, Khadia, Ahmedabad - 380001',
  'Plot 3501, Ph-IV, GIDC Vatva, Ahmedabad - 382445',
  'Moraiya, Sanand - 382213',
];

test('every shipped address appears in the Blueprint', () => {
  for (const a of getAllAuthorities()) {
    if (a.address) assert.ok(BLUEPRINT_ADDRESSES.includes(a.address), `${a.id}: unsourced address ${a.address}`);
  }
});
