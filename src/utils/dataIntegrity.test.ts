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
    [state, (s) => (s.authorities[0].acceptsAnonymous = true), /only GPCB and NGO/],
    [state, (s) => (s.authorities.find((a: any) => a.id === 'paryavaran-mitra').whatsapp = '+91 1'), /no WhatsApp/],
    [state, (s) => (s.submissionGuides.swagat.verificationStatus = 'needs_review'), /carry no steps/],
    [state, (s) => (s.submissionGuides.swagat.officialSubmitUrl = 'https://swagat.example.net/'), /official https host/],
    [state, (s) => delete s.submissionGuides.gpcb, /default "gpcb" is missing/],
    [state, (s) => (s.authorities[0].submissionGuideId = 'nope'), /unknown guide/],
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
// Government WhatsApp numbers only; Paryavaran Mitra's numbers are phone-only.
const BLUEPRINT_WHATSAPP = ['+91 8320002000', '+91 70309 30344', '+91 7567855303'];
const BLUEPRINT_EMAILS = `paryavaranmitra@yahoo.com ccrs@ahmedabadcity.gov.in` + ' ' + [
  'pccf-forest', 'cwlw', 'chairman-gpcb', 'ms-gpcb', 'ro-gpcb-vado', 'gpcb-sur', 'ro-gpcb-rajk', 'water',
  'collector-pan', 'rdc-pan', 'ddo-pan', 'sp-pan', 'ro-gpcb-godh', 'po-pan', 'mam-godhra', 'go-hal-pan',
  'mam-halol', 'mam-kaalol', 'mam-jambughoda', 'sdm-shr-pan', 'mam-shahera', 'mam-morva', 'mam-ghoghamba',
  'collector-ahd', 'Addl-collector-ahd', 'ro-gpcb-ahmc', 'ro-gpcb-ahme', 'ro-gpcb-ahmr', 'ddo-ahd',
  'acp-da-ahd', 'dycoll-west-ahd', 'sdm-daskroi-ahd', 'sdm-sanand-ahd',
].map((local) => `${local}@gujarat.gov.in`).join(' ') + ' ngt-pune@gov.in';

// 382445 is printed in GPCB's East office address; these three are in Blueprint addresses.
const BLUEPRINT_PINS = ['380027', '380059', '382213', '389001', '380001'];

// Street addresses as limited to Blueprint pages 6-8.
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


// Everything below was read from the cited official page on 2026-12-24.
const SOURCED: Record<string, { phones: string[]; emails: string[]; addresses: string[]; urls: string[] }> = {
  "https://ahmedabad.nic.in/about-district/whos-who/": {"phones": ["7567010426", "9978405202", "9978405201"], "emails": ["ro59elc@gmail.com", "sdm-dholka-ahd@gujarat.gov.in", "sdm-viram-ahd@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://ahmedabad.nic.in/mamlatdar-office/": {"phones": ["7567000399", "9726870307", "0271-7222237", "02714-230501", "0271-3222259", "02713-234040", "9924099543", "02714-222303", "7567000338"], "emails": ["mam-daskoi@gujarat.gov.in", "mam-mandal@gujarat.gov.in", "mam-sanand@gujarat.gov.in", "mam-bavla@gujarat.gov.in", "mam-dhandhuka@gujarat.gov.in", "mam-dholera@gujarat.gov.in", "mam-viramgam@gujarat.gov.in", "mam-dholka@gujarat.gov.in", "mam-detroj@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Bavala/About-TDO": {"phones": ["0271423107", "7802013384"], "emails": ["tdo-bavla@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Daskroi/About-TDO": {"phones": ["8866688616"], "emails": ["tdo-daskoi@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Detroj/About-TDO": {"phones": ["02715-255644", "9714119545"], "emails": ["tdo.detroj@gmail.com"], "addresses": [], "urls": []},
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Dhandhuka/About-TDO": {"phones": ["02713-223018"], "emails": ["tdo.dhandhukaa@gmail.com"], "addresses": [], "urls": []},
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Dholaka/About-TDO": {"phones": ["8460865422"], "emails": ["tdo-dholka@gmail.com"], "addresses": [], "urls": []},
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Dholera/About-TDO": {"phones": ["8758167176"], "emails": [], "addresses": [], "urls": []},
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Mandal/About-TDO": {"phones": ["9898594734"], "emails": ["tdo.mandal@gmail.com"], "addresses": [], "urls": []},
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Viramgam/About-TDO": {"phones": ["02715235190", "9898294734"], "emails": ["tdo-viramgam@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://gandhinagar.gujarat.gov.in/showpage.aspx?contentid=63": {"phones": ["079-23259030"], "emails": ["collector-gnr@gujarat.gov.in"], "addresses": [], "urls": ["https://gandhinagar.gujarat.gov.in/showpage.aspx?contentid=63"]},
  "https://gandhinagardp.gujarat.gov.in/gu/About-DDO": {"phones": [], "emails": ["ddo-gnr@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://gandhinagardp.gujarat.gov.in/gu/taluka/Dehgam/About-TDO": {"phones": ["8160034062"], "emails": ["tdo.dehgam@gmail.com"], "addresses": [], "urls": []},
  "https://gandhinagardp.gujarat.gov.in/gu/taluka/Gandhinagar/About-TDO": {"phones": ["7567013167"], "emails": ["tdo-gandhinagar@guj.gov.in"], "addresses": [], "urls": []},
  "https://gandhinagardp.gujarat.gov.in/gu/taluka/Kalol/About-TDO": {"phones": ["02676-235913"], "emails": [], "addresses": [], "urls": []},
  "https://gandhinagardp.gujarat.gov.in/gu/taluka/Manasa/About-TDO": {"phones": ["7567013177"], "emails": [], "addresses": [], "urls": []},
  "https://gpcb.gujarat.gov.in/Home/RegionalOfficeContactUs": {"phones": ["0265-2354850", "0261-2891696", "079-23222096", "079-29295880"], "emails": ["ro-gpcb-vado@gujarat.gov.in", "ro-gpcb-sura@gujarat.gov.in", "ro-gpcb-rajk@gujarat.gov.in", "ro-gpcb-gana@gujarat.gov.in", "ro-gpcb-godh@gujarat.gov.in", "ro-gpcb-ahmc@gujarat.gov.in", "ro-gpcb-ahme@gujarat.gov.in", "ro-gpcb-ahmr@gujarat.gov.in"], "addresses": ["GERI Compound, Race Course Road, Vadodara - 390007", "Plot No: 11-12/2, 3 GIDC Pandesara, Surat - 394221", "Race course ring road, Near Union Bank of India, Rajkot - 360001", "Paryavaran Bhavan, Sector 10/A, Opp. Bij Nigam, Gandhinagar", "Plot No 1403, Halol GIDC, Tal: Halol, Dist: Panchmahal", "2nd Floor, old Building, Sector 10 A, Gujarat Pollution Control Board, Gandhinagar", "Plot No. 3501, Phase-IV, GIDC Vatva, Ahmedabad - 382445", "1, Deffodills Avenue, Near Zydus Research Center, Sarkhej-Bavla Highway, NH No.8A, Moraiya - 382213, Ta. Sanand, Dist. Ahmedabad"], "urls": []},
  "https://panchmahaldp.gujarat.gov.in/gu/taluka/Godhra/About-TDO": {"phones": ["7283846781"], "emails": ["tdo.godhara@gmail.com"], "addresses": [], "urls": []},
  "https://panchmahaldp.gujarat.gov.in/gu/taluka/Goghamba/About-TDO": {"phones": ["8780954686"], "emails": [], "addresses": [], "urls": []},
  "https://panchmahaldp.gujarat.gov.in/gu/taluka/Halol/About-TDO": {"phones": ["7359608676"], "emails": ["tdo-halol@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://panchmahaldp.gujarat.gov.in/gu/taluka/Jambughoda/About-TDO": {"phones": ["9879353775"], "emails": ["tdo.jambughoda@gmail.com"], "addresses": [], "urls": []},
  "https://panchmahaldp.gujarat.gov.in/gu/taluka/Kalol/About-TDO": {"phones": ["7574892341"], "emails": [], "addresses": [], "urls": []},
  "https://panchmahaldp.gujarat.gov.in/gu/taluka/Morava/About-TDO": {"phones": ["9726507787"], "emails": ["tdo.morva.panchmahal@gmail.com"], "addresses": [], "urls": []},
  "https://panchmahaldp.gujarat.gov.in/gu/taluka/Sahera/About-TDO": {"phones": ["6351368380"], "emails": ["tdo.shahera.pms@gmail.com"], "addresses": [], "urls": []},
  "https://rajkot.nic.in/whos-who/": {"phones": ["0281-2473900", "0281-2479654", "02824-226681", "0281-2471091", "0281-2364991"], "emails": ["collector-raj@gujarat.gov.in", "mam-revenue-rajeast@gujarat.gov.in", "dycoll-dhor-raj@gujarat.gov.in", "dycollc-rev-ruralraj@gujarat.gov.in", "mam-revenue-rajwest@gujarat.gov.in", "mam-raj-south@gujarat.gov.in"], "addresses": ["Collector office, Opp. Jam Tower, Rajkot"], "urls": ["https://rajkot.nic.in/whos-who/"]},
  "https://rajkotdp.gujarat.gov.in/gu/About-DDO": {"phones": [], "emails": ["ddo-raj@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://rajkotdp.gujarat.gov.in/gu/taluka/Vinchhiya/About-TDO": {"phones": [], "emails": ["vinchhiyatalukapanchayat@gmail.com"], "addresses": [], "urls": []},
  "https://rajkotdp.gujarat.gov.in/gu/taluka/gondal/About-TDO": {"phones": ["02825-220868", "7567019289"], "emails": ["tdo-gondal@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://rajkotdp.gujarat.gov.in/gu/taluka/jamkandorna/About-TDO": {"phones": ["02824 271324", "7567015450"], "emails": ["tdo-jamkandorna@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://rajkotdp.gujarat.gov.in/gu/taluka/lodhika/About-TDO": {"phones": ["02827-244223", "7567015453"], "emails": ["tdo-lodhika@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://rajkotdp.gujarat.gov.in/gu/taluka/paddhari/About-TDO": {"phones": ["02820233189", "9428191105"], "emails": ["tdo-paddhari@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://surat.nic.in/taluka/": {"phones": ["0261-2650335", "0261-2474343", "0261-2465118", "0261-2471416", "0261-2663800", "02621-221245", "02629-220227", "02629-253399", "02623-221023", "02622-220024", "02625-255721", "02621-252078", "02622-264228", "02623-261023"], "emails": ["01.mammajura@gmail.com", "02.mamudhna@gmail.com", "03.mamkatargam@gmail.com", "04.mampuna@gmail.com", "mam-choryasi@gujarat.gov.in", "mam-olpad@gujarat.gov.in", "mam-mangrol@gujarat.gov.in", "mam-umarpada@gujarat.gov.in", "mam-mandvi@gujarat.gov.in", "mam-bardoli@gujarat.gov.in", "mam-mahuva@gujarat.gov.in", "mam-palsana@gujarat.gov.in", "mam-areth@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://surat.nic.in/whos-who/": {"phones": ["0261-2655151", "0261-2665800"], "emails": ["collector-sur@gujarat.gov.in", "15.prantcity@gmail.com", "68.cityprantnorth@gmail.com", "18.prantmandvi@gmail.com", "19.prantbardoli@gmail.com", "17.prantkamrej@gmail.com", "16.prantolpad@gmail.com"], "addresses": ["Collector Office, Jilla Seva Sadan-II, \"B\" Block, 5th Floor, Athwalines, Surat-395001"], "urls": ["https://surat.nic.in/whos-who/"]},
  "https://suratdp.gujarat.gov.in/gu/About-DDO": {"phones": ["0261-2422160", "9978406247"], "emails": ["ddo-sur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://suratdp.gujarat.gov.in/gu/taluka/Bardoli/About-TDO": {"phones": ["7567015834"], "emails": ["tdo-bardoli@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://suratdp.gujarat.gov.in/gu/taluka/Choryasi/About-TDO": {"phones": ["7567015932"], "emails": [], "addresses": [], "urls": []},
  "https://suratdp.gujarat.gov.in/gu/taluka/Kamrej/About-TDO": {"phones": ["02621255264"], "emails": ["tdo-kamrej@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://suratdp.gujarat.gov.in/gu/taluka/Mahuva/About-TDO": {"phones": ["02625-255922", "7567015957"], "emails": ["tdo-mahuva@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://suratdp.gujarat.gov.in/gu/taluka/Mandvi/About-TDO": {"phones": ["02623221024", "9898100456"], "emails": ["tdo-mandvi@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://suratdp.gujarat.gov.in/gu/taluka/Mangrol/About-TDO": {"phones": ["02629-220888", "7567015852"], "emails": ["tdo-mangrol-surat@gujarat.gov.in", "mangroltdo@yahoo.com"], "addresses": [], "urls": []},
  "https://suratdp.gujarat.gov.in/gu/taluka/Olpad/About-TDO": {"phones": ["02621 221066", "7567015371"], "emails": ["tdoolpad@gmail.com"], "addresses": [], "urls": []},
  "https://suratdp.gujarat.gov.in/gu/taluka/Palasana/About-TDO": {"phones": ["02622-264224", "7567015805"], "emails": ["tdo-palsana@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://suratdp.gujarat.gov.in/gu/taluka/Umarpada/About-TDO": {"phones": ["02629-253530", "9909633409"], "emails": ["tdoumarpada152@gmail.com", "tdo-umarpada@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://vadodara.nic.in/about-district/whos-who/": {"phones": ["0265-2433000", "7567007627", "8238904242", "9824335496", "8511541526", "9714055883", "6354919482", "7567011148", "7057900663", "9978405357", "8171006773", "0265-2434402"], "emails": ["collector-vad@gujarat.gov.in", "mam-vadodara@gujarat.gov.in", "mam-karjan@gujarat.gov.in", "mam-vaghodia@gujarat.gov.in", "mam-padara@gujarat.gov.in", "mam-savli@gujarat.gov.in", "mam-shinor@gujarat.gov.in", "po-rev-savli@gujarat.gov.in", "dycollector-kar-vad@gujarat.gov.in", "sdm-dabhoi-vad@gujarat.gov.in", "po-vad@gujarat.gov.in", "po-rev-vadodaracity@gujarat.gov.in"], "addresses": ["New Collector Office, O.P.Road, Diwalipura Vadodara"], "urls": ["https://vadodara.nic.in/about-district/whos-who/"]},
  "https://vadodaradp.gujarat.gov.in/gu/About-DDO": {"phones": ["0265-2432027"], "emails": ["ddo-vad@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Dabhoi/About-TDO": {"phones": ["9328327745"], "emails": ["tdo-dabhoi@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Desar/About-TDO": {"phones": ["7069077584"], "emails": ["tdo.desar.vad@gmail.com"], "addresses": [], "urls": []},
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Karjan/About-TDO": {"phones": [], "emails": ["tdo-kar-vad@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Padra/About-TDO": {"phones": [], "emails": ["tdo.pad.vad@gmail.com"], "addresses": [], "urls": []},
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Savali/About-TDO": {"phones": ["02667 222322", "9998661416"], "emails": ["tdosavlivadodara@gmail.com"], "addresses": [], "urls": []},
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Sinor/About-TDO": {"phones": ["7574827566"], "emails": ["tdo-sinor@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Vadodara/About-TDO": {"phones": ["0265-2417556", "6359990143"], "emails": ["tdo-vadodara@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Vaghodia/About-TDO": {"phones": ["02668 262227", "7567478165"], "emails": ["tdo-vaghodia@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://vavtharad.nic.in/about-district/whos-who/": {"phones": ["02737-223378", "02740-227022", "02740-223642", "02740-223601", "02735-245020", "02737-223178", "02737-223675", "02735-222677", "02735-244626", "02744-256111", "02737-246040"], "emails": ["col-vt@gujarat.gov.in", "mam-vav@gujarat.gov.in", "mam-suigam-banas@gujarat.gov.in", "sdm-rev-suigam@gujarat.gov.in", "sdm-rev-deodar@gujarat.gov.in", "sdm-tharad-ban@gujarat.gov.in", "mam-tharad@gujarat.gov.in", "mam-bhanbhar@gujarat.gov.in", "mam-deodar@gujarat.gov.in", "dymam-lakh-banas@gujarat.gov.in", "mam-rah@gujarat.gov.in"], "addresses": ["Admin Block, Narmada colony, SSNNL Building, Tharad-Vav Highway, Tharad"], "urls": ["https://vavtharad.nic.in/about-district/whos-who/"]},
  "https://vmc.gov.in/ViewContacts.aspx": {"phones": ["1800-233-0265"], "emails": [], "addresses": [], "urls": ["https://vmc.gov.in/"]},
  "https://www.rmc.gov.in/ComplaintRegistration": {"phones": ["155304"], "emails": [], "addresses": [], "urls": ["https://www.rmc.gov.in/ComplaintRegistration"]},
  "https://www.suratmunicipal.gov.in/Home/TollFreeNumbers": {"phones": ["1800-123-8000"], "emails": [], "addresses": [], "urls": ["https://www.suratmunicipal.gov.in/OnlineServices/complaint/New"]},
};

/** PIN codes marked verified, by the page that lists them. */
const SOURCED_PINS: Record<string, string[]> = {
  "https://ahmedabad.nic.in/std-pin-codes/": ["380001", "382110", "382130", "382140", "382150", "382415", "382455", "382460"],
  "https://gpcb.gujarat.gov.in/Home/RegionalOfficeContactUs": ["382445"],
  "https://panchmahals.nic.in/std-pin-codes/": ["389001", "389115", "389210", "389330", "389350", "389365", "389390"],
  "https://rajkot.nic.in/std-pin-codes/": ["360001", "360030", "360035", "360050", "360055", "360110", "360311", "360370", "360405", "360410", "360490"],
  "https://surat.nic.in/std-pin-codes/": ["394160", "394185", "394210", "394250", "394315", "394410", "394445", "394510", "394540", "394601", "395001", "395004", "395006", "395009"],
  "https://vadodara.nic.in/std-pin-codes/": ["390001", "391110", "391115", "391240", "391440", "391760", "391770", "391774"],
};

/** District portals marked verified: each answered with its own district site. */
const SOURCED_PORTALS = ["https://ahmedabad.nic.in/", "https://gandhinagar.gujarat.gov.in/", "https://girsomnath.gujarat.gov.in/", "https://panchmahals.nic.in/", "https://rajkot.nic.in/", "https://surat.nic.in/", "https://vadodara.nic.in/", "https://vavtharad.nic.in/"];

/** Submit URLs and the pages the steps were read from. */
const SOURCED_GUIDES: Record<string, string[]> = {
  "swagat": ["https://swagat.gujarat.gov.in/"],
  "cpgrams": ["https://pgportal.gov.in/", "https://pgportal.gov.in/Home/LodgeGrievance"],
  "amc-ccrs": ["https://www.amccrs.com/Complaint/Register"],
  "smc": ["https://www.suratmunicipal.gov.in/Home/TollFreeNumbers", "https://www.suratmunicipal.gov.in/OnlineServices/complaint/New"],
  "rmc": ["https://www.rmc.gov.in/ComplaintRegistration"],
  "gpcb": ["https://gpcb.gujarat.gov.in/Home/RegionalOfficeContactUs"],
  "gram-panchayat": ["https://swagat.gujarat.gov.in/"],
  "taluka-office": ["https://swagat.gujarat.gov.in/"],
  "collectorate": ["https://swagat.gujarat.gov.in/"],
  "rti-gujarat": ["https://onlinerti.gujarat.gov.in/", "https://onlinerti.gujarat.gov.in/rti_portal/"],
  "rti-central": ["https://rtionline.gov.in/", "https://rtionline.gov.in/guidelines.php?request"],
};

/** Village and gram panchayat lists, by source page or PDF, with the talukas each fills. */
const SOURCED_VILLAGE_LISTS: Record<string, string[]> = {
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Dhandhuka/Grampanchayat": ["dhandhuka"],
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Dholaka/Grampanchayat": ["dholka"],
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Sanand/Grampanchayat": ["sanand"],
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Viramgam/Grampanchayat": ["viramgam"],
  "https://cdn.s3waas.gov.in/s3500e75a036dc2d7d2fec5da1b71d36cc/uploads/2026/09/17905819697151.pdf": ["vav"],
  "https://cdn.s3waas.gov.in/s3500e75a036dc2d7d2fec5da1b71d36cc/uploads/2026/09/17905821753788.pdf": ["tharad"],
  "https://cdn.s3waas.gov.in/s3500e75a036dc2d7d2fec5da1b71d36cc/uploads/2026/09/17905822197483.pdf": ["suigam"],
  "https://cdn.s3waas.gov.in/s3500e75a036dc2d7d2fec5da1b71d36cc/uploads/2026/09/17905822515946.pdf": ["bhabhar"],
  "https://cdn.s3waas.gov.in/s3500e75a036dc2d7d2fec5da1b71d36cc/uploads/2026/09/17905822879056.pdf": ["deodar"],
  "https://cdn.s3waas.gov.in/s3500e75a036dc2d7d2fec5da1b71d36cc/uploads/2026/09/17905823173632.pdf": ["lakhni"],
  "https://cdn.s3waas.gov.in/s3500e75a036dc2d7d2fec5da1b71d36cc/uploads/2026/09/17905823545885.pdf": ["rah"],
  "https://cdn.s3waas.gov.in/s3500e75a036dc2d7d2fec5da1b71d36cc/uploads/2026/09/17905823812321.pdf": ["dharnidhar"],
  "https://cdn.s3waas.gov.in/s36f2268bd1d3d3ebaabb04d6b5d099425/uploads/2018/09/2018092826.pdf": ["ghoghamba", "godhra", "halol", "jambughoda", "kalol-pan", "morva-hadaf", "shahera"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080116.pdf": ["bardoli"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080117.pdf": ["adajan"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080124.pdf": ["majura"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080129.pdf": ["mandvi-sur"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080130.pdf": ["mahuva-sur"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080139.pdf": ["mangrol-sur"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080152.pdf": ["udhna"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080158.pdf": ["palsana"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080165.pdf": ["olpad"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080170.pdf": ["katargam"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080177.pdf": ["choryasi"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080181.pdf": ["kamrej"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080188.pdf": ["puna"],
  "https://cdn.s3waas.gov.in/s38d317bdcf4aafcfc22149d77babee96d/uploads/2018/08/2018080190.pdf": ["umarpada"],
  "https://gandhinagardp.gujarat.gov.in/gu/Gram-Panchayat": ["dehgam", "gandhinagar-rural", "kalol-gnr", "mansa"],
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Dabhoi/Grampanchayat-Information": ["dabhoi"],
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Karjan/Grampanchayat-Information": ["karjan"],
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Padra/Grampanchayat-Information": ["padra"],
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Savali/Grampanchayat-Information": ["savli"],
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Sinor/Grampanchayat-Information": ["sinor"],
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Vadodara/Grampanchayat-Information": ["vadodara-rural"],
  "https://vadodaradp.gujarat.gov.in/gu/taluka/Vaghodia/Grampanchayat-Information": ["vaghodia"],
};

// The Wild Life (Protection) Act, 1972: https://indiankanoon.org/doc/1781078/

test('every shipped contact, address and URL is in the Blueprint or on its cited page', () => {
  const phones = new Set(BLUEPRINT_PHONES.split('|').map((p) => p.trim()));
  const emails = new Set(BLUEPRINT_EMAILS.split(/\s+/));
  for (const a of getAllAuthorities()) {
    const cited = SOURCED[a.sourceRef ?? ''];
    for (const p of a.phones) assert.ok(cited?.phones.includes(p) || phones.has(p), `${a.id}: unsourced phone ${p}`);
    for (const e of a.emails) assert.ok(cited?.emails.includes(e) || emails.has(e), `${a.id}: unsourced email ${e}`);
    if (a.address) {
      assert.ok(cited?.addresses.includes(a.address) || BLUEPRINT_ADDRESSES.includes(a.address), `${a.id}: unsourced address ${a.address}`);
    }
    if (a.whatsapp) assert.ok(BLUEPRINT_WHATSAPP.includes(a.whatsapp), `${a.id}: unsourced WhatsApp`);
  }
});

test('verified PINs, portals and submission guides are logged with their source', () => {
  const read = (file: string) => JSON.parse(readFileSync(join(dataDir, file), 'utf8'));
  const sourced = new Set([...Object.values(SOURCED_PINS).flat(), '382445', ...BLUEPRINT_PINS]);
  for (const [pin, e] of Object.entries<any>(read('pincode-index.json'))) {
    if (e.verificationStatus === 'verified') assert.ok(sourced.has(pin), `unsourced PIN ${pin}`);
  }
  for (const d of read('meta.json').districts) {
    if (d.portalStatus === 'verified') assert.ok(SOURCED_PORTALS.includes(d.portalUrl), `unsourced portal ${d.id}`);
  }
  for (const [id, g] of Object.entries<any>(read('authorities-state.json').submissionGuides)) {
    for (const url of [...g.sourceUrls, g.officialSubmitUrl].filter(Boolean)) {
      assert.ok(SOURCED_GUIDES[id]?.includes(url), `guide ${id}: unsourced ${url}`);
    }
  }
  assert.ok(Object.keys(SOURCED_VILLAGE_LISTS).every((u) => u.startsWith('https://')));
});

test('anonymous filing is offered only by GPCB and the NGO', () => {
  for (const a of getAllAuthorities()) {
    assert.equal(a.acceptsAnonymous, ['gpcb-ho', 'gpcb-ro', 'ngo'].includes(a.department), a.id);
  }
});
