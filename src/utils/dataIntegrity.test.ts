import test from 'node:test';
import volunteerSources from './volunteerSources.json';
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
const BLUEPRINT_PHONES = `112|1926|079-23254123|079-23232152|079-23222425|079-23262603|0265-2354850|0261-2442696|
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
  "https://ahmedabaddp.gujarat.gov.in/gu/taluka/Bavala/About-TDO": {"phones": ["7802013384"], "emails": ["tdo-bavla@gujarat.gov.in"], "addresses": [], "urls": []},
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
  "https://gpcb.gujarat.gov.in/Home/RegionalOfficeContactUs": {"phones": ["0265-2354850", "0261-2891696", "079-23222096", "079-29295880", "02692-266194", "02742-251300", "02642-246333", "02646-222933", "0268-2551427", "02836-230828", "02832-250620", "02762-258106", "02772-229273", "079-27556631", "0278-2566108", "0288-2752366", "02822-228001", "02637-247649", "0286-2220050", "02752-242121", "0260-2432089", "0260-2786044"], "emails": ["ro-gpcb-vado@gujarat.gov.in", "ro-gpcb-sura@gujarat.gov.in", "ro-gpcb-rajk@gujarat.gov.in", "ro-gpcb-gana@gujarat.gov.in", "ro-gpcb-godh@gujarat.gov.in", "ro-gpcb-ahmc@gujarat.gov.in", "ro-gpcb-ahme@gujarat.gov.in", "ro-gpcb-ahmr@gujarat.gov.in", "ro-gpcb-anan@gujarat.gov.in", "ro-gpcb-pala@gujarat.gov.in", "ro-gpcb-bhar@gujarat.gov.in", "ro-gpcb-ankl@gujarat.gov.in", "ro-gpcb-nadi@gujarat.gov.in", "ro-gpcb-kute@gujarat.gov.in", "ro-gpcb-kutw@gujarat.gov.in", "ro-gpcb-mehs@gujarat.gov.in", "ro-gpcb-himm@gujarat.gov.in", "ro-gpcb-bhav@gujarat.gov.in", "ro-gpcb-jamn@gujarat.gov.in", "ro-gpcb-juna@gujarat.gov.in", "ro-gpcb-morb@gujarat.gov.in", "ro-gpcb-navs@gujarat.gov.in", "ro-gpcb-porb@gujarat.gov.in", "ro-gpcb-sure@gujarat.gov.in", "ro-gpcb-vapi@gujarat.gov.in", "ro-gpcb-sari@gujarat.gov.in"], "addresses": ["GERI Compound, Race Course Road, Vadodara - 390007", "Plot No: 11-12/2, 3 GIDC Pandesara, Surat - 394221", "Race course ring road, Near Union Bank of India, Rajkot - 360001", "Paryavaran Bhavan, Sector 10/A, Opp. Bij Nigam, Gandhinagar", "Plot No 1403, Halol GIDC, Tal: Halol, Dist: Panchmahal", "2nd Floor, old Building, Sector 10 A, Gujarat Pollution Control Board, Gandhinagar", "Plot No. 3501, Phase-IV, GIDC Vatva, Ahmedabad - 382445", "1, Deffodills Avenue, Near Zydus Research Center, Sarkhej-Bavla Highway, NH No.8A, Moraiya - 382213, Ta. Sanand, Dist. Ahmedabad", "2nd Floor Bardanwala Complex, Dr. Cook Road Anand 388001", "Jorava Palace, Jilla Seva Sadan-2, 3rd Floor, Room No- 20 to 24, Palanpur, Dist- Banaskantha- 385001", "Plot No D –2 /P /21/1 At Gidc Dahej 2 Industrial Estate Ta Vagra Dist. Bharuch 392130", "Plot No. 5009/4, GIDC Estate Ankleshwar, - 393002, Dist. Bharuch", "201-203, B-Block, Sardar Patel Bhavan, Nadiad, Ta-Nadiad, Dist-Kheda", "Gujarat Pollution Control Board, Kutch East, Room No. 215-216-217, Deendayal Port Authority Administrative Building, Sector 8, Gandhidham-370205, Kutch-Gujarat", "Katira Complex-1, Manglam Char Rasta, Sanskar Nagar, Bhuj, Kutch-370001", "Plot No. H/3-A, GIDC–1 Nr. FCI Godown, Modhera Road, MEHSANA – 384002", "33/34, “Adarsh Bunglows”, Polytechnic Road, Motipura, Himmatnagar – 383001, Dist. Sabarkantha", "Swastik Complex, First Floor, Plot No. 1616/1617, Near Vir Mokhdaji Circle, Ghogha Road, Bhavnagar-364001", "Sardar Patel Commercial Complex, Rameshwar Nagar Kasturba Gandhi Vikas Gruh Marg, Bedi Bandar Road Jamnagar- 361 008", "Pankaj Bunglows, Opp.Saint Anne’s Church, Station Road, Junagadh", "Plot No. 116, Street No. 4/A, Rafaleshwar GIDC, At- Rafaleshwar Ta. & Dist. Morbi-363642", "Aum Galaxy, 3rd Floor Near Motinagar-3, Agrawal College Road, Navsari-396 445", "1st floor, Sandip Complex, Narsang Tekri, Porbandar, 360577", "Plot No. 118, Phase-II Wadhwan GIDC, Wadhwan", "Plot No. C-5/124, N. H. No. 8, G.I.D.C., Vapi-396195", "Plot No. 2114/2, Chemical Zone, GIDC – Sarigam – 396155, Taluka – Umbergaon, District – Valsad"], "urls": []},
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
  "https://anand.nic.in/about-district/whos-who/": {"phones": ["02692-262271", "02692-264045", "02696-224430", "02697-224953", "02698-221021"], "emails": ["collector-and@gujarat.gov.in", "po-and@gujarat.gov.in", "sdm-rev-brs@gujarat.gov.in", "sdm-pet-and@gujarat.gov.in", "sdm-rev-khambhat@gujarat.gov.in"], "addresses": ["Collector Office, New Seva Sadan, Near Ganesh Crossing, Anand - 388001.", "Prant Office, Ta. Borsad, Dist. Anand", "Prant Office, Ta. Petlad, Dist. Anand", "Prant Office, Ta. Khambhat, Dist. Anand"], "urls": ["https://anand.nic.in/about-district/whos-who/"]},
  "https://anand.nic.in/taluka/": {"phones": ["02692-260091", "02692-260264", "02696-282322", "02696-220048", "02698-221343", "02697-224373", "02697-233300", "02698-255015", "02692-277900"], "emails": ["mam-anand@gujarat.gov.in", "mam-anand-gramya@gujarat.gov.in", "mam-anklav@gujarat.gov.in", "mam-borsad@gujarat.gov.in", "mam-khambhat@gujarat.gov.in", "mam-petlad@gujarat.gov.in", "mam-sojitra@gujarat.gov.in", "mam-tarapur@gujarat.gov.in", "mam-umreth@gujarat.gov.in"], "addresses": ["Mamlatdar Office, Anand, District Seva Sadan, Near Ganesh Chokadi, Anand", "Mamlatdar Office, District Seva Sadan, Near Ganesh Chokadi, Dist. Anand", "Mamlatdar Office, Ta. Akalav, Dist. Anand", "Mamlatdar Office, Ta. Borsad, Dist. Anand", "Mamlatdar Office, Ta. Khambhat, Dist. Anand", "Mamlatdar Office, Ta. Petlad, Dist. Anand", "Mamlatdar Office, Ta. Sojitra, Dist. Anand", "Mamlatdar Office, Ta. Tarapur, Dist. Anand", "Mamlatdar Office, Ta. Umreth, Dist. Anand"], "urls": []},
  "https://ananddp.gujarat.gov.in/gu/About-DDO": {"phones": ["02692-264110", "9978406228"], "emails": ["ddo-and@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://ananddp.gujarat.gov.in/gu/taluka/Aanklav/About-TDO": {"phones": ["02696 282879", "9619111059"], "emails": ["tdo-anklav@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://ananddp.gujarat.gov.in/gu/taluka/Anand/About-TDO": {"phones": ["02692241950"], "emails": ["tdo.anand@gmail.com"], "addresses": [], "urls": []},
  "https://ananddp.gujarat.gov.in/gu/taluka/Borshad/About-TDO": {"phones": [], "emails": ["tdo.borsad@gmail.com"], "addresses": [], "urls": []},
  "https://ananddp.gujarat.gov.in/gu/taluka/Khambhat/About-TDO": {"phones": ["02698-221345", "7567012328"], "emails": ["tDO-KHAMBHAT@GUJARAT.GOV.IN"], "addresses": [], "urls": []},
  "https://ananddp.gujarat.gov.in/gu/taluka/Petlad/About-TDO": {"phones": ["7046103711"], "emails": ["tdo-petalad@gmail.com"], "addresses": [], "urls": []},
  "https://ananddp.gujarat.gov.in/gu/taluka/Tarapur/About-TDO": {"phones": ["02698 255343", "7567012110"], "emails": ["tdo-tarapur@gujarat.gov.in", "tdo.tarapur@gmail.com"], "addresses": [], "urls": []},
  "https://ananddp.gujarat.gov.in/gu/taluka/Umreth/About-TDO": {"phones": ["7575015552"], "emails": ["tdo.umreth@gmail.com"], "addresses": [], "urls": []},
  "https://arvalli.nic.in/about-district/whos-who/": {"phones": ["02774-250200", "02774-240744", "02774-248888", "02774-250175", "02779-220426"], "emails": ["collector-arv@gujarat.gov.in", "ddo-arv@gujarat.gov.in", "sp-arv@gujarat.gov.in", "sdm-mod-sab@gujarat.gov.in", "sdm-bayad-arv@gujarat.gov.in"], "addresses": ["Jilla Seva Sadan Shamalaji Road,Modasa,Arvalli-383315", "Jilla Seva Sadan, Shamalaji Road,Modasa,Arvalli-383315", "SP office, ITI Area, Malpur Road , Modasa, Arvalli-383315", "Prant Office, Demai Road, Bayad, Arvalli-383325"], "urls": ["https://arvalli.nic.in/about-district/whos-who/"]},
  "https://arvalli.nic.in/taluka/": {"phones": ["02774-250225", "02773-223041", "02773-244328", "02774-223932", "02779-220006", "02771-234524", "02771-299101", "02779-299488"], "emails": ["mam-modasa@gujarat.gov.in", "mam-malpur@gujarat.gov.in", "mam-meghraj@gujarat.gov.in", "mam-dhansura@gujarat.gov.in", "mam-bayad@gujarat.gov.in", "mam-bhiloda@gujarat.gov.in", "mam-shamlaji@gujarat.gov.in", "mam-sathamba@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://arvallidp.gujarat.gov.in/gu/taluka/Bhiloda/About-TDO": {"phones": ["9409415652"], "emails": [], "addresses": [], "urls": []},
  "https://arvallidp.gujarat.gov.in/gu/taluka/Dhansura/About-TDO": {"phones": [], "emails": ["tdo.dhansura10@gmail.com"], "addresses": [], "urls": []},
  "https://arvallidp.gujarat.gov.in/gu/taluka/Modasa/About-TDO": {"phones": ["02774-246251", "9909676507"], "emails": ["tdo.modasa10@gmail.com", "tdo-modasa@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://banaskantha.nic.in/about-district/whos-who/": {"phones": ["02742257171", "02742254060", "02744222250", "02742257335", "02749278063", "02748222012", "02744230400"], "emails": ["collector-ban@gujarat.gov.in", "ddo-ban@gujarat.gov.in", "mam-deesa@gujarat.gov.in", "po-ban@gujarat.gov.in", "sdm-rev-danta@gujarat.gov.in", "sdm-rev-dhanera@gujarat.gov.in", "sdm-deesa-ban@gujarat.gov.in"], "addresses": ["District Collector Office, Jilla Seva Sadan, Jorawar Palace Compound, Palanpur, Banaskantha, Gujarat - 385001", "Sardar Patel Panchayat Bhavan, Palanpur , Banaskantha - 385001", "Mamlatdar Office Deesa, Taluka-Deesa, District-Banaskantha - 385535", "Prant Office, Palanpur", "Prant Office, Danta", "Prant Office, Dhanera", "Prante Office, Deesa"], "urls": ["https://banaskantha.nic.in/about-district/whos-who/"]},
  "https://banaskantha.nic.in/taluka/": {"phones": ["02742-257261", "02739-262021", "02747-233721", "02748-222024", "02748-278081", "02742-232176", "02749-278134"], "emails": ["mam-palanpur@gujarat.gov.in", "mam-vadgam@gujarat.gov.in", "mam-kankrej@gujarat.gov.in", "mam-dhanera@gujarat.gov.in", "mam-dantiwada@gujarat.gov.in", "mamamirgadh@gujarat.gov.in", "danta-ban@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://banaskanthadp.gujarat.gov.in/gu/taluka/Amirgadh/About-TDO": {"phones": ["02742232089", "9106648526"], "emails": ["tdo-amirgadh@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://banaskanthadp.gujarat.gov.in/gu/taluka/Danta/About-TDO": {"phones": ["9924355078"], "emails": [], "addresses": [], "urls": []},
  "https://banaskanthadp.gujarat.gov.in/gu/taluka/Dantiwada/About-TDO": {"phones": ["02428278300", "7359198899"], "emails": ["tdo-dantiwada@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://banaskanthadp.gujarat.gov.in/gu/taluka/Deesa/About-TDO": {"phones": ["02744-220063", "7778984903"], "emails": ["tdo-deesa@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://banaskanthadp.gujarat.gov.in/gu/taluka/Dhanera/About-TDO": {"phones": ["02748-222052", "8153853604"], "emails": ["tdo-dhanera@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://banaskanthadp.gujarat.gov.in/gu/taluka/Kankrej/About-TDO": {"phones": ["7575041095"], "emails": ["tdo-kankrej@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://banaskanthadp.gujarat.gov.in/gu/taluka/Palanpur/About-TDO": {"phones": [], "emails": ["tdo-palanpur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://banaskanthadp.gujarat.gov.in/gu/taluka/vadgam/About-TDO": {"phones": ["02739-262024", "8128384407"], "emails": ["tdo-vadgam@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://bharuch.nic.in/about-district/whos-who/": {"phones": [], "emails": ["collector-bha@gujarat.gov.in", "po-bha@gujarat.gov.in", "sdm-ank@gujarat.gov.in", "sdm-jambusar@gujarat.gov.in", "sdm-jhagadia@gujarat.gov.in"], "addresses": [], "urls": ["https://bharuch.nic.in/about-district/whos-who/"]},
  "https://bharuch.nic.in/taluka/": {"phones": ["02642-241980", "02646-227648", "02644-245040", "02644-220070", "02645-220039", "02646-262026", "02643-270623"], "emails": ["mam-bha-city@gujarat.gov.in", "mam-bharuch@gujarat.gov.in", "mam-ankleshvar@gujarat.gov.in", "mam-amod@gujarat.gov.in", "mam-jambusar@gujarat.gov.in", "mam-jhagadia@gujarat.gov.in", "mam-Hansot@gujarat.gov.in", "mam-netrang@gujarat.gov.in", "mam-vagra@gujarat.gov.in", "mam-valia@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://bharuchdp.gujarat.gov.in/gu/About-DDO": {"phones": [], "emails": ["ddo-bha@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://bharuchdp.gujarat.gov.in/gu/taluka/Netrang/About-TDO": {"phones": [], "emails": ["tdo-pan-netra@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://chhotaudepur.nic.in/about-district/whos-who/": {"phones": ["02669-233003", "02669-296202", "02669-233077", "07574953287", "09987405358"], "emails": ["collector-cho@gujarat.gov.in", "ddo-chhota@gujarat.gov.in", "sp-cho@gujarat.gov.in", "prant-rev-bodeli@gujarat.gov.in", "sdm-chhota-vad@gujarat.gov.in"], "addresses": ["Room No 9 , First Floor ,Jilla seva sadan chhotaudepur", "SP Office, Chhotaudepur", "Prant Office , Bodeli", "SDM office , Ground Floor , Jilla Seva Sadan , Chhotaudepur"], "urls": ["https://chhotaudepur.nic.in/about-district/whos-who/"]},
  "https://dahod.nic.in/about-district/whos-who/": {"phones": ["02673239001", "02678220222", "02677237331", "02675233566", "02673233480", "02679222621", "02679227550", "02679220020", "02677222121", "02673220080", "02678221075"], "emails": ["collector-dah@gujarat.gov.in", "mam-devgadhbaria@gujarat.gov.in", "mam-dhanpur@gujarat.gov.in", "mam-fatepura@gujarat.gov.in", "mam-garbada@gujarat.gov.in", "mam-jhalod@gujarat.gov.in", "mam-limkheda@gujarat.gov.in", "mam-sanjeli@gujarat.gov.in", "mam-singhvad@gmail.com", "mam-sukhsar@gujarat.gov.in", "sdm-jhalod@gmail.com", "sdm.limkheda@gujarat.gov.in", "po-dah@gujarat.gov.in", "sdm-devba-dah@gujarat.gov.in"], "addresses": ["1st floor ,jilla seva sadan, Chapri ,Dahod", "mamlatdar office, Devgadhbaria", "Mamlatdar office ,Dhanpur", "Mamlatdar office, Fatepura", "Mamlatdar office ,Limkheda", "Mamlatdar office ,sanjeli", "Mamltadar office , singvad", "Mamlatdar Office, Sukhsar", "Prant office ,Limkheda", "Prant office,Devgahbaria"], "urls": ["https://dahod.nic.in/about-district/whos-who/"]},
  "https://dahoddp.gujarat.gov.in/gu/About-DDO": {"phones": ["02673-239066", "9978406232"], "emails": ["ddo-dah@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://dahoddp.gujarat.gov.in/gu/taluka/Dahod/About-TDO": {"phones": ["9624094221"], "emails": ["tdodahod1@gmail.com"], "addresses": [], "urls": []},
  "https://dahoddp.gujarat.gov.in/gu/taluka/DevgadhBaria/About-TDO": {"phones": ["9426533744"], "emails": ["tdodevgadhbaria1@gmail.com"], "addresses": [], "urls": []},
  "https://dahoddp.gujarat.gov.in/gu/taluka/Dhanpur/About-TDO": {"phones": ["9429545409"], "emails": ["dhanpurtdo@gmail.com"], "addresses": [], "urls": []},
  "https://dahoddp.gujarat.gov.in/gu/taluka/Fatepura/About-TDO": {"phones": ["8866827075"], "emails": ["tdo-fatepura@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://dahoddp.gujarat.gov.in/gu/taluka/Garbada/About-TDO": {"phones": ["9408928092"], "emails": [], "addresses": [], "urls": []},
  "https://dahoddp.gujarat.gov.in/gu/taluka/Jalod/About-TDO": {"phones": ["02679-224134", "02679-225333", "9737293909"], "emails": ["tdojhalod1@gmail.com"], "addresses": [], "urls": []},
  "https://dahoddp.gujarat.gov.in/gu/taluka/Limkheda/About-TDO": {"phones": ["9714646925"], "emails": ["tdolimkheda1@gmail.com"], "addresses": [], "urls": []},
  "https://dahoddp.gujarat.gov.in/gu/taluka/Sanjeli/About-TDO": {"phones": ["7900564444"], "emails": ["tdosanjeli1@gmail.com"], "addresses": [], "urls": []},
  "https://dahoddp.gujarat.gov.in/gu/taluka/Singvad/About-TDO": {"phones": ["9408414888"], "emails": [], "addresses": [], "urls": []},
  "https://kachchh.nic.in/about-district/whos-who/": {"phones": ["02832-250020", "02832-250080", "02832-250960", "02832-280233", "02834-222711", "02835-222122", "02832-251007", "02831-222188", "02837-224101", "02838-223112", "02836-243345"], "emails": ["collector-kut@gujarat.gov.in", "ddo-kut@gujarat.gov.in", "sp-kut@gujarat.gov.in", "sp-east-kut@gujarat.gov.in", "mam-mandavi@gujarat.gov.in", "sdm-nakht-kut@gujarat.gov.in", "pobhuj@gmail.com", "dcabdasa@gmail.com", "dcbhachau@gmail.com", "dcmundra45@gmail.com", "sdmanjar@gmail.com"], "addresses": ["Collector Office, Jilla Seva Sadan, Bhuj-370001", "Jilla Panchayat, opp- Surmandir Multiplex-Bhuj-370001", "SP Office, Near District court, Bhuj-370001", "SP Office,Near Court, DC-5, Gandhidham", "Mamlatdar Office, Near Science College Mandvi-370465", "Prant Office, Opp Government Colony, Nakhatrana-370615", "2nd Floor, Prant Prant & Bhuj (City) Mamalatdar office Building, New Lotus Ring Road, Bhuj-370001", "SDM Office, Naliya - Mandvi Road, Naliya Ta. Abadasa-370655", "Prant Office, 1st Floor, Near Civil Court, Bhachau-370140", "Prant Office, Old Port Road, Near Marine Police station, Mundra-370421", "Prant Office, Adipur Road, Chitrakut circle, Near Jimkhana, Anjar-370110"], "urls": ["https://kachchh.nic.in/about-district/whos-who/"]},
  "https://kachchh.nic.in/tehsil/": {"phones": ["02832-231579", "02832-230832", "02831-22131", "02836-242588", "02837-224026", "02836-250270", "02839-252921", "02838-222127", "02835-222124", "02830-220001"], "emails": ["mam-rev-bhujcity@gujarat.gov.in", "mam-bhuj@gujarat.gov.in", "mam-abdada@gujarat.gov.in", "mam-anjar@gujarat.gov.in", "mam-bhachau@gujarat.gov.in", "mam-gandhidham@gujarat.gov.in", "mam-lakhapat@gujarat.gov.in", "mam-mundra@gujarat.gov.in", "mam-nakhtrana@gujarat.gov.in", "mam-rapar@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://kheda.nic.in/about-district/whos-who/": {"phones": ["0268-2553334", "02694-224301", "0268-2553362"], "emails": ["collector-khe@gujarat.gov.in", "sdmkheda@gmail.com", "sdm-nadiad-khe@gujarat.gov.in"], "addresses": ["1st Floor, Jilla Seva Sadan, Dabhan Road, Nadiad Dist.-Kheda", "First Floor, Taluka Seva Sadan, Kheda", "2nd Floor, Jilla Seva Sadan, Dabhan Road, Nadiad Dist.-Kheda"], "urls": ["https://kheda.nic.in/about-district/whos-who/"]},
  "https://kheda.nic.in/taluka/": {"phones": ["0268-2531770", "0268-2553020", "02694-224331", "02694-285544", "02694-244590", "0268-2572755", "02691-243712", "02691-252626", "02699-223053", "02699-233053", "0268-2586500"], "emails": ["mam-nadiad-city@gujarat.gov.in", "mam-nadiad@gujarat.gov.in", "mam-kheda@gujarat.gov.in", "mam-matar@gujarat.gov.in", "mam-mehmadabad@gujarat.gov.in", "mam-mahudha@gujarat.gov.in", "mam-kathalal@gujarat.gov.in", "mam-kapadwanj@gujarat.gov.in", "mam-thasara@gujarat.gov.in", "mam-galt-kheda@gujarat.gov.in", "mamlatdarvaso@gmail.com", "mam-fagvel@gujarat.gov.in"], "addresses": ["Ground Floor, B Wing, Jilla Seva Sadan, Dabhan Road, Nadiad Dist.-Kheda", "Ground Floor, Jilla Seva Sadan, Dabhan Road, Nadiad Dist.-Kheda", "Mamlatdar Office, Kheda", "Mamlatdar and Executive Magistrate Office, Matar", "Mamlatdar Office , Mahudha Road, Mehemdabad, Dist. Kheda", "Mamlatdar and Executive Magistrate Office, Kathlal, Taluka seva sadan, Ta. Kathlal, Dist. Kheda", "Mamlatdar and Executive Magistrate Office, Kapadwanj 1st Floor, Taluka seva sadan,Kapadwanj, Dist. Kheda", "Dakor Sevalia Road, Ta. Thasra, Dist. Kheda", "Mamlatdar and Executive Magistrate Office, Vaso Ta.Vaso, Dist.Kheda"], "urls": []},
  "https://kutchdp.gujarat.gov.in/gu/taluka/Abadasa/About-TDO": {"phones": ["7567013520"], "emails": ["tdo.abdasa@gmail.com"], "addresses": [], "urls": []},
  "https://mahesana.nic.in/about-district/whos-who/": {"phones": ["02762222200", "02762-266167", "02761-230070", "02762-222206", "02764240193", "02765223013"], "emails": ["collector-meh@gujarat.gov.in", "mam-jot-meh@gujarat.gov.in", "mam-kheralu@gujarat.gov.in", "po-meh@gujarat.gov.in", "po-kadi@gujarat.gov.in", "po-visnagar@gujarat.gov.in"], "addresses": ["Jilla Seva Sadan, First Floor, Block No. 3, M.S. Building, Rajmahal Road, Mehsana", "Taluka Seva Sadan, Jotana, Dist : Mehsana", "Taluka Seva Sadan, Kheralu, Dist : Mehsana", "Office of Sub Divisional Magistrate and Prant Officer, 2nd Floor, Taluka Seva Sadan Mehsana, Opposite Vanikar Club, Mehsana", "Office of Prant Officer and SDM, Market Yard, Kadi", "Taluka Seva Sadan Opp. Javahar Society Visnagar"], "urls": ["https://mahesana.nic.in/about-district/whos-who/"]},
  "https://mahesana.nic.in/tehsil/": {"phones": ["02762-236386", "02764-242355", "02763-220027", "02765-231351", "02734-286622", "02767-250970", "02761-222150", "02761-253333"], "emails": [], "addresses": [], "urls": []},
  "https://mahisagar.nic.in/about-district/whos-who/": {"phones": ["02674250664", "02674252042", "02690266500", "02675221026"], "emails": ["collector-mah@gujarat.gov.in", "sdm-luna-pan@gujarat.gov.in", "ro-balasinor121@gmail.com", "go-san-pan@gujarat.gov.in"], "addresses": ["Collector Office, Lunawada, Mahisagar", "Mamlatdar Office, Balasinor, Mahisagar", "Mamlatdar Office, Santrampur Mahisagar"], "urls": ["https://mahisagar.nic.in/about-district/whos-who/"]},
  "https://mahisagardp.gujarat.gov.in/gu/About-DDO": {"phones": ["02674 250945", "9978406497"], "emails": ["ddo-mahi@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mahisagardp.gujarat.gov.in/gu/taluka/Balasinor/About-TDO": {"phones": [], "emails": ["men.balasinor@gmail.com"], "addresses": [], "urls": []},
  "https://mahisagardp.gujarat.gov.in/gu/taluka/Kadana/About-TDO": {"phones": [], "emails": ["tdo-kadana@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mahisagardp.gujarat.gov.in/gu/taluka/Khanpur/About-TDO": {"phones": ["02674-286596"], "emails": ["tdo-khanpur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mahisagardp.gujarat.gov.in/gu/taluka/Lunawada/About-TDO": {"phones": ["02674-250012"], "emails": ["tdo-lunawada@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mahisagardp.gujarat.gov.in/gu/taluka/Santrampur/About-TDO": {"phones": [], "emails": ["tdo-santrampur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mahisagardp.gujarat.gov.in/gu/taluka/Virpur/About-TDO": {"phones": ["02690277663"], "emails": ["tdo-virpur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/About-DDO": {"phones": ["02762-222301", "9978406239"], "emails": ["ddo-meh@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Becharaji/About-TDO": {"phones": ["9408608316"], "emails": [], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Jotana/About-TDO": {"phones": ["02762265366", "9712606069"], "emails": ["tdo-jotana@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Kadi/About-TDO": {"phones": ["02764 242752", "9427599230"], "emails": [], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Kheralu/About-TDO": {"phones": ["9429196171"], "emails": ["tdo-kheralu@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Mahesana/About-TDO": {"phones": ["7284860029"], "emails": ["tdo-mehsana@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Satalasana/About-TDO": {"phones": ["9726072132"], "emails": ["tdo-satlasana@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Vadnagar/About-TDO": {"phones": [], "emails": ["tdo-vadnagar@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Vijapur/About-TDO": {"phones": ["02763-224182"], "emails": ["tdo-vijapur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Visnagar/About-TDO": {"phones": ["02765 230100", "7567014339"], "emails": ["tdo-visisnagar@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://mehsanadp.gujarat.gov.in/gu/taluka/unjha/About-TDO": {"phones": ["9054773731"], "emails": [], "addresses": [], "urls": []},
  "https://narmada.nic.in/about-district/whos-who/": {"phones": ["02640-222161", "02640-224820", "02640-222313", "02649-234003"], "emails": ["collector-nar@gujarat.gov.in", "ddo-nar@gujarat.gov.in", "sp-nar@gujarat.gov.in", "po-dediapada-nar@gujarat.gov.in"], "addresses": [], "urls": ["https://narmada.nic.in/about-district/whos-who/"]},
  "https://narmada.nic.in/tehsil/": {"phones": ["02640-220003", "02640-237101", "02661-266336", "02649-255222"], "emails": [], "addresses": [], "urls": []},
  "https://narmadadp.gujarat.gov.in/gu/taluka/Dediyapada/About-TDO": {"phones": ["9033383599"], "emails": ["tdo-dediyapada@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://narmadadp.gujarat.gov.in/gu/taluka/Garudeshwar/About-TDO": {"phones": ["7990932953"], "emails": ["tdogrdr@gmail.com"], "addresses": [], "urls": []},
  "https://narmadadp.gujarat.gov.in/gu/taluka/Nandod/About-TDO": {"phones": ["8347788545"], "emails": ["tdo.nandod.narmada@gmail.com"], "addresses": [], "urls": []},
  "https://narmadadp.gujarat.gov.in/gu/taluka/Sagbara/About-TDO": {"phones": ["9427896924"], "emails": ["tdo.sagbara@gmail.com"], "addresses": [], "urls": []},
  "https://narmadadp.gujarat.gov.in/gu/taluka/Tilakvada/About-TDO": {"phones": [], "emails": ["tilakwadatdo@gmail.com"], "addresses": [], "urls": []},
  "https://patan.nic.in/about-district/whos-who/": {"phones": ["02766233301", "02766232936", "02766230104", "02766230201", "02733244500", "02746277304", "02767220215"], "emails": ["collector-pat@gujarat.gov.in", "ddo-pat@gujarat.gov.in", "sp-patan@gujarat.gov.in", "po-patan@gujarat.gov.in", "posamioffice@gmail.com", "po-radhanpur@gujarat.gov.in", "sdmsidhpur@gmail.com"], "addresses": ["Collector Office, Patan", "Jilla Panchayat, University Road, Patan", "SP Office, Near Sidhpur Charrasta, Patan", "Prant Office, College Road, Patan", "Prant office, Sami", "Prant Office, Radhanpur", "Prant Office, Station Road, Sidhpur"], "urls": ["https://patan.nic.in/about-district/whos-who/"]},
  "https://patan.nic.in/tehsil/": {"phones": ["02767-220071", "02766-228600", "02734-222021", "02733-222076", "02733-244333", "02733-273102", "02746-277310", "02738-224125"], "emails": ["mamcity-rev-pat@gujarat.gov.in", "mam-patan@gujarat.gov.in", "mam-siddhpu@gujarat.gov.in", "mam-saras-patan@gujarat.gov.in", "mam-chanasma@gujarat.gov.in", "mam-harij@gujarat.gov.in", "mam-sami@gujarat.gov.in", "mam-shankh-pat@gujarat.gov.in", "mam-radhanpur@gujarat.gov.in", "mam-santalpur@gujarat.gov.in"], "addresses": ["City Mamlatdar office, Bhadra, Patan", "Mamlatdar Office, Bhadra, Patan", "Mamlatdar Office Chormarpura, Shihori Road, Near Patan", "Mamlatdar Office , Near Bus Station, Chanasma", "Mamlatdar Office, Main Bajar Road,Harij", "Mamlatdar Office, Near Taluka Panchayat Office,Sami", "Mamlatdar Office, Khandiya Road,Shankhesvar", "Mamlatdar Office, Opp Bus Station, Radhanpur", "Mamlatdar Office, Kachchh Highway Road,Varahi"], "urls": []},
  "https://patandp.gujarat.gov.in/gu/taluka/Chanasma/About-TDO": {"phones": ["02734 222022"], "emails": ["tdo-chansama@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://patandp.gujarat.gov.in/gu/taluka/Harij/About-TDO": {"phones": ["02733223680"], "emails": ["tdo-harij@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://patandp.gujarat.gov.in/gu/taluka/Patan/About-TDO": {"phones": ["02766 277150"], "emails": [], "addresses": [], "urls": []},
  "https://patandp.gujarat.gov.in/gu/taluka/Radhanpur/About-TDO": {"phones": ["02746 277150"], "emails": [], "addresses": [], "urls": []},
  "https://patandp.gujarat.gov.in/gu/taluka/Sami/About-TDO": {"phones": ["02733 244343", "9909305676"], "emails": ["tdo-sami@gujarat.gov.in", "tdo.sami@gmail.com"], "addresses": [], "urls": []},
  "https://patandp.gujarat.gov.in/gu/taluka/Santalpur/About-TDO": {"phones": ["02738224126", "9725296767"], "emails": ["tdo-santalpur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://patandp.gujarat.gov.in/gu/taluka/Saraswati/About-TDO": {"phones": ["02766 297003", "9998659570"], "emails": ["tdosaraswati2000@gmail.com"], "addresses": [], "urls": []},
  "https://patandp.gujarat.gov.in/gu/taluka/Shankheshvar/About-TDO": {"phones": ["02733 273555", "9979005018"], "emails": ["tdo.shankheshawar@gmail.com"], "addresses": [], "urls": []},
  "https://patandp.gujarat.gov.in/gu/taluka/Siddhpur/About-TDO": {"phones": ["02767 220117", "6354873219"], "emails": [], "addresses": [], "urls": []},
  "https://sabarkantha.nic.in/about-district/whos-who/": {"phones": ["02772241001", "02772246481", "02775220001", "02775283533", "02772240946", "02778251550", "02775220122", "02770232204"], "emails": ["collector-sab@gujarat.gov.in", "mam-sab@gujarat.gov.in", "mam-idar@gujarat.gov.in", "mam-vadali@gujarat.gov.in", "mam-prantij@gujarat.gov.in", "mam-talod@gujarat.gov.in", "mam-khedbrahma@gujarat.gov.in", "dymam-posina-sab@gujarat.gov.in", "po-sab@gujarat.gov.in", "sdm-idar-sab@gujarat.gov.in", "sdm-khed-sab@gujarat.gov.in", "prant-rev-prantij@gujarat.gov.in"], "addresses": ["Collector Office, Sabarkantha", "Mamlatdar Office, Himatnagar.", "Mamlatdar Office, Idar", "Mamldar Office, Vadali", "Mamlatdar Office, Prantij", "Mamlatdar Office, Talod", "Mamlatdar Office, Khedbrahma", "Mamlatdar Office, Poshina", "SDM Office, Himatnagar", "SDM Office, Idar", "SDM Office, Khedbrahma", "SDM Office, Prantij"], "urls": ["https://sabarkantha.nic.in/about-district/whos-who/"]},
  "https://sabarkanthadp.gujarat.gov.in/gu/About-DDO": {"phones": ["02772-242350", "9978406246"], "emails": ["ddo-sab@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://sabarkanthadp.gujarat.gov.in/gu/taluka/Himatnagar/About-TDO": {"phones": ["9104582975"], "emails": [], "addresses": [], "urls": []},
  "https://sabarkanthadp.gujarat.gov.in/gu/taluka/Idar/About-TDO": {"phones": ["9313847628"], "emails": ["tdo-idar@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://sabarkanthadp.gujarat.gov.in/gu/taluka/Poshina/About-TDO": {"phones": ["02772-283313", "8780058133"], "emails": [], "addresses": [], "urls": []},
  "https://sabarkanthadp.gujarat.gov.in/gu/taluka/Prantij/About-TDO": {"phones": ["9510636094"], "emails": [], "addresses": [], "urls": []},
  "https://sabarkanthadp.gujarat.gov.in/gu/taluka/Talod/About-TDO": {"phones": ["02770-221872", "9016730858"], "emails": ["tdo-talod@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://sabarkanthadp.gujarat.gov.in/gu/taluka/Vadali/About-TDO": {"phones": ["02778-222630", "8320350051"], "emails": ["tdo-vadali@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://sabarkanthadp.gujarat.gov.in/gu/taluka/Vijaynagar/About-TDO": {"phones": ["02775-254024", "8320721719"], "emails": ["tdo-vijaynagar@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://amreli.nic.in/about-district/whos-who/": {"phones": ["02792-222307", "02792-222313", "02792-223498", "02845-236800", "02797-225070", "02793-251252", "02792-222730", "02794-222001"], "emails": ["collector-amr@gujarat.gov.in", "ddo-amr@gujarat.gov.in", "sp-amr@gujarat.gov.in", "prant-rev-bag@gujarat.gov.in", "po-kundla@gujarat.gov.in", "po-dhari@gujarat.gov.in", "po-lathi@gujarat.gov.in", "po-amr@gujarat.gov.in", "pro-rajula@gujarat.gov.in"], "addresses": ["Collector Office, Amreli 365601", "SP Office, Amreli", "Prant Office, Bagasara", "Prant Office, Savarkundla", "Prant Office, Dhari", "Prant Office, Lathi", "Prant Office, Amreli", "Prant Office, Rajula"], "urls": ["https://amreli.nic.in/about-district/whos-who/"]},
  "https://amreli.nic.in/tehsil/": {"phones": ["02791-233422", "02796-222194", "02797-225015", "02794-245436", "02797-260528", "02796-273388", "02793-250542", "02793-236538", "02794-222013", "02845-224200"], "emails": ["mam-amrcity@gujarat.gov.in", "mam-amr@gujarat.gov.in", "mam-babra@gujarat.gov.in", "mam-bagasara@gujarat.gov.in", "mam-dhari@gujarat.gov.in", "mam-jafarabad@gujarat.gov.in", "mam-khambha@gujarat.gov.in", "mam-vadia@gujarat.gov.in", "mam-lathi@gujarat.gov.in", "mam-liliya@gujarat.gov.in", "mam-rajula@gujarat.gov.in", "mam-savarkundla@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://amrelidp.gujarat.gov.in/gu/taluka/Amreli/About-TDO": {"phones": ["9427427688"], "emails": ["tdo-amr@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://amrelidp.gujarat.gov.in/gu/taluka/Dhari/About-TDO": {"phones": ["7567012088"], "emails": ["tdo-dhari@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://amrelidp.gujarat.gov.in/gu/taluka/Jafrabad/About-TDO": {"phones": ["9624304780"], "emails": ["tdo-jafarabad@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://amrelidp.gujarat.gov.in/gu/taluka/Khambha/About-TDO": {"phones": ["02797260532", "9824971210"], "emails": ["tdo-khambha@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://amrelidp.gujarat.gov.in/gu/taluka/Lathi/About-TDO": {"phones": [], "emails": ["tdo-lathi@guj.gov.in"], "addresses": [], "urls": []},
  "https://amrelidp.gujarat.gov.in/gu/taluka/Savarkundla/About-TDO": {"phones": ["02845-225811", "9824400738"], "emails": ["tdo-savarkundla@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://amrelidp.gujarat.gov.in/gu/taluka/leeliya/About-TDO": {"phones": [], "emails": ["tdo-liliya@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://bhavnagar.nic.in/about-district/whos-who/": {"phones": ["0278-2428822"], "emails": ["collector-bav@gujarat.gov.in"], "addresses": ["Collector Office, Bhavnagar"], "urls": ["https://bhavnagar.nic.in/about-district/whos-who/"]},
  "https://bhavnagar.nic.in/tehsil/": {"phones": ["0278-2422661", "0278-2421885", "02843-252922", "0278-2882323", "02845-281400", "02844-223042", "02848-243326", "02846-222009", "02842-222042", "02843-235230", "02841-222435"], "emails": [], "addresses": [], "urls": []},
  "https://bhavnagardp.gujarat.gov.in/gu/About-DDO": {"phones": ["02782426810", "9978406231"], "emails": ["ddo-bav@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Gariyadhar/About-TDO": {"phones": ["02843 252934", "7567012743"], "emails": ["tdogariyadhar.dp@gmail.com"], "addresses": [], "urls": []},
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Ghogha/About-TDO": {"phones": ["02782882339", "7567019728"], "emails": ["tdoghogha.dp@gmail.com"], "addresses": [], "urls": []},
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Jeshar/About-TDO": {"phones": ["7567044321"], "emails": ["tdo.jesar.tp@gmail.com"], "addresses": [], "urls": []},
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Mahuva/About-TDO": {"phones": ["02844-223968", "9265297606"], "emails": ["tdomahuva.dp@gmail.com"], "addresses": [], "urls": []},
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Palitana/About-TDO": {"phones": ["02848242451", "7567012714"], "emails": ["tdopalitana.dp@gmail.com"], "addresses": [], "urls": []},
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Sihor/About-TDO": {"phones": ["7567012759"], "emails": ["tdosihor.dp@gmail.com"], "addresses": [], "urls": []},
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Talaja/About-TDO": {"phones": ["7567018948"], "emails": ["tdotalaja.dp@gmail.com"], "addresses": [], "urls": []},
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Umarana/About-TDO": {"phones": ["02843235596", "6353112165"], "emails": ["tdoumarala.dp@gmail.com"], "addresses": [], "urls": []},
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Vallbhipur/About-TDO": {"phones": ["02841 222423", "9825748282"], "emails": ["tdovallabhipur.dp@gmail.com"], "addresses": [], "urls": []},
  "https://botad.nic.in/about-district/whos-who/": {"phones": ["02849271301"], "emails": ["collector-botad@gujarat.gov.in", "po-botad-bav@gujarat.gov.in"], "addresses": ["Jilla Seva Sadan, 1st Floor, Khas Road, Botad - 364710", "TALUKA SEVA SADAN, PALIYAD ROAD, BOTAD"], "urls": ["https://botad.nic.in/about-district/whos-who/"]},
  "https://botad.nic.in/taluka/": {"phones": ["02849-251412", "02847-253227", "02711-238477", "02711-237324"], "emails": [], "addresses": [], "urls": []},
  "https://botaddp.gujarat.gov.in/gu/About-DDO": {"phones": ["02849-271371", "9978406493"], "emails": [], "addresses": [], "urls": []},
  "https://botaddp.gujarat.gov.in/gu/taluka/Barvala/About-TDO": {"phones": ["02711-237994", "9428510684"], "emails": ["tdo-barvala@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://botaddp.gujarat.gov.in/gu/taluka/Botad/About-TDO": {"phones": ["02849 253744", "9687124678"], "emails": ["tdo-botad@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://botaddp.gujarat.gov.in/gu/taluka/Gadhada/About-TDO": {"phones": ["9409495137"], "emails": ["tdogadhada.dp@gmail.com"], "addresses": [], "urls": []},
  "https://botaddp.gujarat.gov.in/gu/taluka/Ranpur/About-TDO": {"phones": ["02711-238760", "9427246015"], "emails": ["tdo-ranpur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://dangdp.gujarat.gov.in/gu/About-DDO": {"phones": ["02631220254", "9978406233"], "emails": ["ddo-dan@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://dangdp.gujarat.gov.in/gu/taluka/Aahva/About-TDO": {"phones": ["02631 220523", "9727376873"], "emails": ["tdo-dan@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://dangdp.gujarat.gov.in/gu/taluka/Vaghai/About-TDO": {"phones": ["02631246313", "9913041190"], "emails": ["tdo-waghai@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://dangs.nic.in/about-district/whos-who/": {"phones": ["02631-220201", "02631-220272", "02631-246391", "02631-221303"], "emails": ["collector-dan@gujarat.gov.in", "mamcls2-ahwa@gujarat.gov.in", "mamcls2-waghai@gujarat.gov.in", "mamcls2-subir@gujarat.gov.in", "po-dan@gujarat.gov.in"], "addresses": ["Jilla Seva Sadan, Ahwa District-Dang", "Jilla Seva Sadan, Ahwa Ground Floor District-Dang", "Prand Office Jilla Seva Sadan, Ahwa District-Dang"], "urls": ["https://dangs.nic.in/about-district/whos-who/"]},
  "https://devbhumidwarka.nic.in/about-district/whos-who/": {"phones": ["02833-232804", "02833-235947", "02833-233223", "02892235733", "02833234577"], "emails": ["collector-devbdwarka@gujarat.gov.in", "ddo-dev@gujarat.gov.in", "sp-jam-dbdwarka@gujarat.gov.in", "po-dwarka-jam@gujarat.gov.in", "sdm-kham-jam@gujarat.gov.in"], "addresses": ["District Collector Office District Seva Sadan, 1st Floor, Lalpur Bypass Road, Dharampur, Khambhalia, Gujarat - 361305", "Jilla Panchayat Bhavan, Lalpur-Dharampur Road, Khambhaliya-361305", "S.P. Office, Lalpur Bypass Road, Dharampur, Khambhalia, Gujarat - 361305,", "Opp. Civil Hospital Nr. Circuit House, Dwarka, Dist. Devbhumi Dwarka", "At. Taluka Mahesul Bhavan, Opp. S.T. Bus Station, Khambhalia, Dist. Devbhumi Dwarka"], "urls": ["https://devbhumidwarka.nic.in/about-district/whos-who/"]},
  "https://devbhumidwarka.nic.in/tehsil/": {"phones": ["02833-234788", "02896-232113", "02892-234541", "02891-286227"], "emails": ["mam-khambhalia@gujarat.gov.in", "mam-bhanvad@gujarat.gov.in", "mam-okhamandal@gujarat.gov.in"], "addresses": ["Mamlatdar Office, Khambhaliya", "Mamlatdar Office, Bhanvad", "Mamlatdar Office, Dwarka", "Mamlatdar Office, Kalyanpur"], "urls": []},
  "https://devbhumidwarkadp.gujarat.gov.in/gu/taluka/Bhanvad/About-TDO": {"phones": [], "emails": ["tdo-bhanvad@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://devbhumidwarkadp.gujarat.gov.in/gu/taluka/Dwarka/About-TDO": {"phones": ["7567019789"], "emails": ["tdo-okhamandal@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://devbhumidwarkadp.gujarat.gov.in/gu/taluka/Kalyanpur/About-TDO": {"phones": ["02891-286223", "9016844029"], "emails": ["tdo-kalyanpur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://devbhumidwarkadp.gujarat.gov.in/gu/taluka/Khambhaliya/About-TDO": {"phones": ["7567013217"], "emails": [], "addresses": [], "urls": []},
  "https://girsomnath.gujarat.gov.in/showpage.aspx?contentid=63": {"phones": ["02876-285344"], "emails": ["collector-girsomnath@gujarat.gov.in"], "addresses": [], "urls": ["https://girsomnath.gujarat.gov.in/showpage.aspx?contentid=63"]},
  "https://girsomnathdp.gujarat.gov.in/gu/About-DDO": {"phones": ["02876-249250", "9978406495"], "emails": ["ddo.girsomnath@gmail.com"], "addresses": [], "urls": []},
  "https://girsomnathdp.gujarat.gov.in/gu/taluka/GirGadhada/About-TDO": {"phones": [], "emails": ["tpgirgadhada@gmail.com"], "addresses": [], "urls": []},
  "https://girsomnathdp.gujarat.gov.in/gu/taluka/Kodinar/About-TDO": {"phones": ["7990715980"], "emails": ["tdo-kodinar@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://girsomnathdp.gujarat.gov.in/gu/taluka/Sutrapada/About-TDO": {"phones": ["9979070107"], "emails": ["tdo-sutrapada@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://girsomnathdp.gujarat.gov.in/gu/taluka/Talala/About-TDO": {"phones": ["02877-222221", "7567019067"], "emails": ["tdo-talala@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://girsomnathdp.gujarat.gov.in/gu/taluka/Una/About-TDO": {"phones": ["02875-221622", "9428373529"], "emails": ["tdo-una@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://girsomnathdp.gujarat.gov.in/gu/taluka/Veraval/About-TDO": {"phones": ["9978469903"], "emails": ["tdo-veraval@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://jamnagar.nic.in/about-district/whos-who/": {"phones": ["02882555869", "0288-2550286", "02882554203", "02882552130", "02897222411", "02895272711"], "emails": ["collector-jam@gujarat.gov.in", "ddo-jam@gujarat.gov.in", "sp-jam@gujarat.gov.in", "po-jam@gujarat.gov.in", "po-dhrol-jam@gujarat.gov.in", "po-lalpur-jam@gujarat.gov.in"], "addresses": ["Collector Office, 1st Floor, Jilla Seva Sadan, Saru Section Road, Jamnagar - 361002", "Jilla Panchayat, Opp. Cricket Bunglow, Jamnagar - 361001", "Office of Supdt. of Police, Opp. Ayurved University, Jamnagar", "Prant Office Jamnagar City, Mehsul Seva Sadan, Saru Section Road, Jamnagar - 361002", "Prant Office, Jamnagar-Rajkot Highway, Dhrol", "Prant Office, Lalpur"], "urls": ["https://jamnagar.nic.in/about-district/whos-who/"]},
  "https://jamnagar.nic.in/subdivision-blocks/": {"phones": ["02897-222411", "02895-272711"], "emails": ["po-dhrol-jam@gujarat.gov.in", "po-lalpur-jam@gujarat.gov.in"], "addresses": ["Prant Office – Dhrol", "Prant Office – Lalpur"], "urls": []},
  "https://jamnagar.nic.in/tehsil/": {"phones": ["0288-2674575", "0288-2557602", "02894-222002", "02897-222001", "02898-220036"], "emails": ["mam-jam@gujarat.gov.in", "mam-jam-rural@gujarat.gov.in", "mam-kalavad@gujarat.gov.in", "mam-dhrol@gujarat.gov.in", "mam-jodia@gujarat.gov.in", "mam-lalpur@gujarat.gov.in", "mam-jamjodhpur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://jamnagardp.gujarat.gov.in/gu/taluka/Dhrol/About-TDO": {"phones": ["02897 222004", "02897 223804", "7567013194"], "emails": ["tdo-dhrol@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://jamnagardp.gujarat.gov.in/gu/taluka/JamJodhpur/About-TDO": {"phones": ["7567013131"], "emails": ["tDO-jamjodhpur@GUJARAT.GOV.IN"], "addresses": [], "urls": []},
  "https://jamnagardp.gujarat.gov.in/gu/taluka/Jamnagar/About-TDO": {"phones": ["0288-2678188", "7567018994"], "emails": ["tdo-jamnagar@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://jamnagardp.gujarat.gov.in/gu/taluka/Jodiya/About-TDO": {"phones": [], "emails": ["tDO-JODIA@GUJARAT.GOV.IN"], "addresses": [], "urls": []},
  "https://jamnagardp.gujarat.gov.in/gu/taluka/Kalavad/About-TDO": {"phones": ["9190339172"], "emails": [], "addresses": [], "urls": []},
  "https://jamnagardp.gujarat.gov.in/gu/taluka/Lalpur/About-TDO": {"phones": ["7567013284"], "emails": ["lalpur-tdo-jam@gujarat.gov.in", "tdolalpurjam@gmail.com"], "addresses": [], "urls": []},
  "https://junagadh.nic.in/about-district/whos-who/": {"phones": ["02852636100", "02852632068", "02871234018", "02872241001", "02872223112", "02873221031"], "emails": ["collector-jun@gujarat.gov.in", "po-jun@gujarat.gov.in", "sdm-kesh-jun@gujarat.gov.in", "sdm-mend-jun@gujarat.gov.in", "sdm-vanth-jun@gujarat.gov.in", "sdm-visa-jun@gujarat.gov.in"], "addresses": ["Collector Office, Jilla Seva Sadan, Opp. Sashikunj , Junagadh", "Taluka Seva Sadan , Sardar Baugh, Junagadh", "Prant office - Keshod", "Prant office - Mendarda", "Prant office - Vanthali", "At - Mandavad, visavadar-junagadh Road, Prant office visavadar"], "urls": ["https://junagadh.nic.in/about-district/whos-who/"]},
  "https://junagadh.nic.in/taluka/": {"phones": ["0285-2634595", "0285-2627453", "02872-222046", "02871-236043", "02874-221440", "02872-241329", "02873-222056", "02878-222009", "02870-222232", "02873-253426"], "emails": ["mam-junagadhcity@gujarat.gov.in", "mam-junagadh@gujarat.gov.in", "mam-vanthali@gujarat.gov.in", "mam-keshod@gujarat.gov.in", "mam-manavadar@gujarat.gov.in", "mam-mendarda@gujarat.gov.in", "mam-visavadar@gujarat.gov.in", "mam-bhesan@gujarat.gov.in"], "addresses": ["Taluka seva sadan, Near Sardar Baugh, Junagadh City", "Near vanthali taluka police station, vanthali", "Mamlatdar office, Mangrol road, Keshod", "Mamlatdar office, Manavadar", "Mamlatdar office, Alidhra road, Mendarda", "Mamlatdar office, Visavadar", "Mamlatdar office, Mangrol", "Mamlatdar office, Maliya Hatina", "Mamlatdar office, Bhesan"], "urls": []},
  "https://junagadhdp.gujarat.gov.in/gu/About-DDO": {"phones": ["9978406236"], "emails": ["ddo-jun@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://junagadhdp.gujarat.gov.in/gu/taluka/Bhensan/About-TDO": {"phones": ["9429485885"], "emails": [], "addresses": [], "urls": []},
  "https://junagadhdp.gujarat.gov.in/gu/taluka/Junagadh/About-TDO": {"phones": ["7567019834"], "emails": ["tdo-junagadh@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://junagadhdp.gujarat.gov.in/gu/taluka/Keshod/About-TDO": {"phones": ["02871235742", "9979363034"], "emails": ["tdo-keshod@gujarat.gov.in", "tdo.keshod@gmail.com"], "addresses": [], "urls": []},
  "https://junagadhdp.gujarat.gov.in/gu/taluka/MaliyaHatina/About-TDO": {"phones": ["8141730294"], "emails": ["tdo-maliya@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://junagadhdp.gujarat.gov.in/gu/taluka/Manavadar/About-TDO": {"phones": ["7567019094"], "emails": ["tdo-manavadar@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://junagadhdp.gujarat.gov.in/gu/taluka/Mangrol/About-TDO": {"phones": [], "emails": ["tdo-mangrol@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://junagadhdp.gujarat.gov.in/gu/taluka/Vanthali/About-TDO": {"phones": ["7567056920"], "emails": ["tdo-vanthali@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://junagadhdp.gujarat.gov.in/gu/taluka/Visavadar/About-TDO": {"phones": ["9904582675"], "emails": ["tdo-visavadar@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://morbi.nic.in/about-district/whos-who/": {"phones": ["02822-240701", "02828-222690", "02822-242300"], "emails": ["collector-mor@gujarat.gov.in", "prant.halvad@gmail.com", "sdm-wankaner-raj@gujarat.gov.in", "sdm-morbi-raj@gujarat.gov.in"], "addresses": ["Collector office, Jilla Seva Sadan, Shobheshwar Road, Morbi", "Taluka Seva Sadan, Behind Rest House, Dhangdra Baipas, Halvad", "Office of Deputy Collector, Taluka Seva Sadan, Rajkot Road, Wankaner", "Taluka Seva Sadan, Lal Baugh, Morbi-2"], "urls": ["https://morbi.nic.in/about-district/whos-who/"]},
  "https://morbi.nic.in/tehsil/": {"phones": ["02822-242418", "02828-220590", "02758-291998", "02822-287677", "02829-266722"], "emails": ["mam-morbi@gujarat.gov.in", "mam-wankaner@gujarat.gov.in", "mam-halvad@gujarat.gov.in", "mam-tankara@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://morbidp.gujarat.gov.in/gu/About-DDO": {"phones": [], "emails": ["pa2ddo.mor@gmail.com"], "addresses": [], "urls": []},
  "https://morbidp.gujarat.gov.in/gu/taluka/Halvad/About-TDO": {"phones": ["7567016055"], "emails": [], "addresses": [], "urls": []},
  "https://morbidp.gujarat.gov.in/gu/taluka/MaliyaMiyana/About-TDO": {"phones": ["7567019878"], "emails": ["tdo-maliyamiyana@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://morbidp.gujarat.gov.in/gu/taluka/Morbi/About-TDO": {"phones": ["7567019249"], "emails": ["tdo-morbi@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://morbidp.gujarat.gov.in/gu/taluka/Tankara/About-TDO": {"phones": ["7567015341"], "emails": ["tdo-tankara@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://navsari.nic.in/about-district/whos-who/": {"phones": [], "emails": ["collector-nav@gujarat.gov.in", "ddo-nav@gujarat.gov.in", "mam-navcity@gujarat.gov.in", "mAM-NAVSARI@GUJARAT.GOV.IN", "mam-vansada@gujarat.gov.in", "mam-Kher-nav@gujarat.gov.in", "prantnvs@gmail.com"], "addresses": ["District Collector Office, Navsari", "DISTRICT PANCHAYAT OFFICE JUNATHANA NAVSARI", "2nd Floor, Taluka Seva Sadan, Kaliyawadi, Navsari-396421", "FIRST FLOOR, TALUKA SEVA SADAN, OPP.COLLECTOR OFFICE, KALIYAWADI, NAVSARI-396427", "Taluka Seva Sadan Khergam, Pananj road, Khergam ta- Khergam dist navsari 396040", "2 nd floor, prant office, navsari, taluka seva sadan, opp. Jilla seva sadan, kaliyavadi, navsari"], "urls": ["https://navsari.nic.in/about-district/whos-who/"]},
  "https://navsari.nic.in/subdivision-blocks/": {"phones": ["02637233544", "02630222165"], "emails": ["pochikhli2011@gmail.com", "prantvansda@gmail.com"], "addresses": ["Taluka Seva Sadan, Vansda Road, Chikhli, TA-Chikhli", "Taluka Seva Sadan, 1 st Floor, Vansda, TA-Vansda"], "urls": []},
  "https://navsaridp.gujarat.gov.in/gu/taluka/Chikhali/About-TDO": {"phones": ["7698633388"], "emails": ["tdo-chikhli@gujarat.gov.in", "tdochikhli@gmail.com"], "addresses": [], "urls": []},
  "https://navsaridp.gujarat.gov.in/gu/taluka/Ganadevi/About-TDO": {"phones": ["02634-262523", "8160164811"], "emails": ["tdo-gandevi@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://navsaridp.gujarat.gov.in/gu/taluka/Jalalpor/About-TDO": {"phones": ["02637 242116", "9567014443"], "emails": ["tdo-jalalpur@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://navsaridp.gujarat.gov.in/gu/taluka/Khergam/About-TDO": {"phones": [], "emails": ["tdo-khergam@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://navsaridp.gujarat.gov.in/gu/taluka/Navsari/About-TDO": {"phones": ["02637-244664", "8511515315"], "emails": ["tdo-navsari@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://navsaridp.gujarat.gov.in/gu/taluka/Vansda/About-TDO": {"phones": ["9925735453"], "emails": [], "addresses": [], "urls": []},
  "https://porbandar.nic.in/about-district/whos-who/": {"phones": ["02862221800", "02862220916", "02804-260999"], "emails": ["collector-por@gujarat.gov.in", "po-por@gujarat.gov.in", "sdm-kut-por@gujarat.gov.in"], "addresses": ["Jilla Seva Sadan–1, Opp. Airport, Sandipini Road, Porbandar", "2nd Floor, Jilla Seva Sadan-1, Opp. Airport, Sandipini Road, Porbandar", "SDM Office, Kutiyana Near S. M. Jadeja Collage Rajkot-Porbandar National Highway Kutiyana, District Porbandar"], "urls": ["https://porbandar.nic.in/about-district/whos-who/"]},
  "https://porbandardp.gujarat.gov.in/gu/About-DDO": {"phones": ["0286 2243803", "9978406244"], "emails": ["ddo-por@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://porbandardp.gujarat.gov.in/gu/taluka/Kutiyana/About-TDO": {"phones": ["9978551614"], "emails": [], "addresses": [], "urls": []},
  "https://porbandardp.gujarat.gov.in/gu/taluka/Porbandar/About-TDO": {"phones": ["7990957818"], "emails": [], "addresses": [], "urls": []},
  "https://surendranagar.nic.in/about-district/whos-who/": {"phones": ["02752-282200", "02752-283752", "02757-227522", "02752-282187", "02751-281279", "02754-282070", "02753-260051"], "emails": ["collector-srn@gujarat.gov.in", "ddo-srn@gujarat.gov.in", "dc-rev-patdi@gujarat.gov.in", "sdm-vadh-srn@gujarat.gov.in", "po-rev-chotila@gujarat.gov.in", "prant-dhran-srn@gujarat.gov.in", "sdm-limb-srn@gujarat.gov.in"], "addresses": ["Collector office, Surendranagar.", "Prant Office Patdi", "Prant Office Wadhwan", "Prant Office Chotila", "Prant Office Dhrangadhra", "Prant Office Limbdi"], "urls": ["https://surendranagar.nic.in/about-district/whos-who/"]},
  "https://surendranagar.nic.in/taluka/": {"phones": ["02752-243956", "02753-260074", "02751-280279", "02753-233361", "02754-282632", "02759-273027", "02754-233321", "02755-280773", "02754-220343", "02757-227032"], "emails": ["mam-wadhwan@gujarat.gov.in", "mam-limbdi@gujarat.gov.in", "mam-chotila@gujarat.gov.in", "mam-chuda@gujarat.gov.in", "mam-dhrangdhra@gujarat.gov.in", "mam-lakhtar@gujarat.gov.in", "mam-muli@gujarat.gov.in", "mam-sayla@gujarat.gov.in", "mam-than@gujarat.gov.in", "mam-patadi@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://surendranagardp.gujarat.gov.in/gu/taluka/Chotilla/About-TDO": {"phones": ["9979545852"], "emails": ["tdo-chotila@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://surendranagardp.gujarat.gov.in/gu/taluka/Dasda/About-TDO": {"phones": ["9408608316"], "emails": ["tdo-patdi-srn@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://surendranagardp.gujarat.gov.in/gu/taluka/Dhanghadhra/About-TDO": {"phones": ["8780058133"], "emails": [], "addresses": [], "urls": []},
  "https://surendranagardp.gujarat.gov.in/gu/taluka/Lakhter/About-TDO": {"phones": ["9574301376"], "emails": [], "addresses": [], "urls": []},
  "https://surendranagardp.gujarat.gov.in/gu/taluka/Limbdi/About-TDO": {"phones": ["6354572012"], "emails": ["tdo.limbadi@gmail.com"], "addresses": [], "urls": []},
  "https://surendranagardp.gujarat.gov.in/gu/taluka/Muli/About-TDO": {"phones": ["02756-233873", "9825995555"], "emails": ["tdo-muli@gmail.com"], "addresses": [], "urls": []},
  "https://surendranagardp.gujarat.gov.in/gu/taluka/Sailla/About-TDO": {"phones": ["02755280618", "7567016245"], "emails": ["tdo-sayla@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://surendranagardp.gujarat.gov.in/gu/taluka/Thangadh/About-TDO": {"phones": ["9275035044"], "emails": [], "addresses": [], "urls": []},
  "https://surendranagardp.gujarat.gov.in/gu/taluka/Vadhavan/About-TDO": {"phones": ["02752-243935", "9824297450"], "emails": ["tdo-vadhvan@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://tapi.nic.in/about-district/whos-who/": {"phones": ["02626-224460", "02626-220012", "02625-220021", "02624-244023", "02628-231105", "02626-251012", "02628-223324", "02624-233023", "02626-220551", "02628-244009"], "emails": ["collector-tapi@gujarat.gov.in", "mam-vyara@gujarat.gov.in", "mam-valod@gujarat.gov.in", "mam-songadh@gujarat.gov.in", "mam-uchchhal@gujarat.gov.in", "mamlatdardolvan@gmail.com", "mam-rev-kukarm@gujarat.gov.in", "mam-ukai@gujarat.gov.in", "sdm-tapi@gujarat.gov.in", "prant.nizar@yahoo.com"], "addresses": ["Block No. 1 & 2, Jilla Sewa Sadan, Vyara -394650", "Block No. 12, Jilla Seva Sadan, Panvadi, Vyara-394650", "Mamlatdar Office, Valod-394640 Tapi", "Mamlatdar Office, Songadh", "Mamlatdar Office, Uchchhal-394375, Tapi", "Mamlatdar Office, Dolvan, Tapi", "Mamlatdar Office, Kukarmunda, Tapi", "Juna Jalbhavan, Patharada, Ukai", "Block No.- 3, Jilla Seva Sadan, Panvadi, Vyara-394650", "Prant Office, Nizar"], "urls": ["https://tapi.nic.in/about-district/whos-who/"]},
  "https://valsad.nic.in/about-district/whos-who/": {"phones": ["02632253613", "02602373332", "02602562089", "02633242024", "02633220030", "02632249239", "02633249239"], "emails": ["collector-val@gujarat.gov.in", "mam-valsad@gujarat.gov.in", "mam-vapi@gujarat.gov.in", "mam-pardi@gujarat.gov.in", "mam-umargav@gujarat.gov.in", "mam-dharampur@gujarat.gov.in", "mam-kaprada@gujarat.gov.in", "mam-nanapondha@gujarat.gov.in", "prant-val@gujarat.gov.in", "prant-dharampur@gujarat.gov.in", "sdmpardi@gmail.com"], "addresses": ["Jilla Seva Sadan, Dharampur Road, Valsad-396001", "Jilla Seva Sadan, Dharampur Road Valsad, Gujarat - 396001", "Prant Office Dharampur", "Prant Office Pardi, Nh No,.8"], "urls": ["https://valsad.nic.in/about-district/whos-who/"]},
  "https://valsaddp.gujarat.gov.in/gu/About-DDO": {"phones": ["9978406250"], "emails": ["ddo-val@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://valsaddp.gujarat.gov.in/gu/taluka/Dhrampur/About-TDO": {"phones": ["02633242026", "7567016733"], "emails": [], "addresses": [], "urls": []},
  "https://valsaddp.gujarat.gov.in/gu/taluka/Kaparada/About-TDO": {"phones": ["02633 220061", "7567015253"], "emails": [], "addresses": [], "urls": []},
  "https://valsaddp.gujarat.gov.in/gu/taluka/Pardi/About-TDO": {"phones": ["02602373342", "7567018430"], "emails": [], "addresses": [], "urls": []},
  "https://valsaddp.gujarat.gov.in/gu/taluka/Umargam/About-TDO": {"phones": ["02602565115", "7567016715"], "emails": [], "addresses": [], "urls": []},
  "https://valsaddp.gujarat.gov.in/gu/taluka/Valsad/About-TDO": {"phones": [], "emails": ["tdo-valsad@gujarat.gov.in"], "addresses": [], "urls": []},
  "https://valsaddp.gujarat.gov.in/gu/taluka/Vapi/About-TDO": {"phones": ["0260 2400533", "7984929221"], "emails": ["tdo-vapi@gujarat.gov.in", "tdovapi@gmail.com"], "addresses": [], "urls": []},
  "https://jamnagar.nic.in/public-utility-category/municipality/": {"phones": ["0288-2550231"], "emails": [], "addresses": ["Jubilee Garden, Lal Bungalow Circle, Jamnagar - 361 001."], "urls": []},
  "https://junagadh.nic.in/public-utility-category/municipality/": {"phones": ["02852654730"], "emails": ["municipalcorporationjund@yahoo.co.in"], "addresses": [], "urls": []},
  "https://surendranagar.nic.in/public-utility-category/municipality/": {"phones": ["02752-282858"], "emails": ["adm-snmc@gujarat.gov.in"], "addresses": ["Nr. Collector Office, Tower Road, Surendranagar, Gujarat - 363040"], "urls": []},
};

/** PIN codes marked verified, by the page that lists them. */
const SOURCED_PINS: Record<string, string[]> = {
  "https://ahmedabad.nic.in/std-pin-codes/": ["380001", "382110", "382130", "382140", "382150", "382415", "382455", "382460"],
  "https://gpcb.gujarat.gov.in/Home/RegionalOfficeContactUs": ["382445"],
  "https://panchmahals.nic.in/std-pin-codes/": ["389001", "389115", "389210", "389330", "389350", "389365", "389390"],
  "https://rajkot.nic.in/std-pin-codes/": ["360001", "360030", "360035", "360050", "360055", "360110", "360311", "360370", "360405", "360410", "360490"],
  "https://surat.nic.in/std-pin-codes/": ["394160", "394185", "394210", "394250", "394315", "394410", "394445", "394510", "394540", "394601", "395001", "395004", "395006", "395009"],
  "https://vadodara.nic.in/std-pin-codes/": ["390001", "391110", "391115", "391240", "391440", "391760", "391770", "391774"],
  "https://anand.nic.in/std-pin-codes/": ["387240", "388001", "388180", "388220", "388450", "388510", "388540", "388620"],
  "https://arvalli.nic.in/std-pin-codes/": ["383245", "383310", "383315", "383325", "383345", "383350"],
  "https://banaskantha.nic.in/std-pin-codes/": ["385001", "385110", "385310", "385410", "385505"],
  "https://chhotaudepur.nic.in/std-pin-codes/": ["391135", "391145", "391150", "391165"],
  "https://kachchh.nic.in/std-pin-codes/": ["370001", "370110", "370140", "370165", "370201", "370421", "370465", "370615"],
  "https://kheda.nic.in/std-pin-codes/": ["387001", "387002", "387110", "387115", "387120", "387130", "387210", "387230", "387305", "387315", "387320", "387325", "387330", "387335", "387340", "387345", "387350", "387355", "387360", "387365", "387370", "387375", "387380", "387411", "387430", "387510", "387520", "387530", "387540", "387550", "387560", "387570", "387610", "387620", "387630", "387635", "387640", "387650", "387710", "388215", "388225", "388230", "388235", "388239", "388245", "388250", "388255", "388430", "388440", "388550"],
  "https://mahesana.nic.in/std-pin-codes/": ["382715", "382870", "384001", "384170", "384210", "384315", "384325", "384330", "384355", "384421"],
  "https://mahisagar.nic.in/std-pin-codes/": ["388260", "389230", "389240", "389260"],
  "https://narmada.nic.in/std-pin-codes/": ["391120", "393040", "393050"],
  "https://patan.nic.in/std-pin-codes/": ["384151", "384220", "384240", "384265", "385340"],
  "https://amreli.nic.in/std-pin-codes/": ["364515", "365220", "365421", "365430", "365440", "365535", "365540", "365560", "365601", "365640", "365650"],
  "https://bhavnagar.nic.in/std-pin-codes/": ["364001", "364110", "364140", "364240", "364270", "364290", "364310", "364330", "364505", "364510"],
  "https://botad.nic.in/std-pin-codes/": ["364710", "364750", "382245", "382450"],
  "https://junagadh.nic.in/std-pin-codes/": ["362001", "362020", "362130", "362220", "362225", "362260", "362610", "362630"],
  "https://morbi.nic.in/std-pin-codes/": ["363330", "363621", "363650"],
  "https://navsari.nic.in/std-pin-codes/": ["396040", "396360", "396421", "396445", "396521", "396580"],
  "https://porbandar.nic.in/std-pin-codes/": ["360550", "360575", "362650"],
  "https://surendranagar.nic.in/std-pin-codes/": ["363030", "363310", "363410", "363421", "363430", "363510", "363520", "363530", "382765", "382775"],
  "https://tapi.nic.in/std-pin-codes/": ["394630", "394635", "394641", "394650", "394651", "394652", "394680"],
  "https://valsad.nic.in/std-pin-codes/": ["396050", "396065", "396126", "396170", "396191"],
};

/** District portals marked verified: each answered with its own district site. */
const SOURCED_PORTALS = ["https://ahmedabad.nic.in/", "https://gandhinagar.gujarat.gov.in/", "https://girsomnath.gujarat.gov.in/", "https://panchmahals.nic.in/", "https://rajkot.nic.in/", "https://surat.nic.in/", "https://vadodara.nic.in/", "https://vavtharad.nic.in/", "https://anand.nic.in/", "https://arvalli.nic.in/", "https://banaskantha.nic.in/", "https://bharuch.nic.in/", "https://chhotaudepur.nic.in/", "https://dahod.nic.in/", "https://kheda.nic.in/", "https://kachchh.nic.in/", "https://mahisagar.nic.in/", "https://mahesana.nic.in/", "https://narmada.nic.in/", "https://patan.nic.in/", "https://sabarkantha.nic.in/", "https://amreli.nic.in/", "https://bhavnagar.nic.in/", "https://botad.nic.in/", "https://dangs.nic.in/", "https://devbhumidwarka.nic.in/", "https://jamnagar.nic.in/", "https://junagadh.nic.in/", "https://morbi.nic.in/", "https://navsari.nic.in/", "https://porbandar.nic.in/", "https://surendranagar.nic.in/", "https://tapi.nic.in/", "https://valsad.nic.in/"];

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
  "https://ananddp.gujarat.gov.in/gu/taluka/Khambhat/Gram-Panchayat": ["khambhat"],
  "https://banaskanthadp.gujarat.gov.in/gu/taluka/Palanpur/Grampanchayat": ["palanpur"],
  "https://bharuchdp.gujarat.gov.in/gu/taluka/Ankleshver/Gram-Panchayat": ["ankleshwar"],
  "https://bharuchdp.gujarat.gov.in/gu/taluka/Hansot/Gram-Panchayat": ["hansot"],
  "https://bharuchdp.gujarat.gov.in/gu/taluka/Jagdeeya/Gram-Panchayat": ["jhagadia"],
  "https://bharuchdp.gujarat.gov.in/gu/taluka/Jambusar/Gram-Panchayat": ["jambusar"],
  "https://bharuchdp.gujarat.gov.in/gu/taluka/Valiya/Gram-Panchayat": ["valia"],
  "https://cdn.s3waas.gov.in/s3ce78d1da254c0843eb23951ae077ff5f/uploads/2018/12/2018121451.pdf": ["balasinor", "kadana", "khanpur", "lunawada", "santrampur", "virpur"],
  "https://cdn.s3waas.gov.in/s3fc8001f834f6a5f0561080d134d53d29/uploads/2018/09/2018090622.pdf": ["galteshwar", "kapadvanj", "kathlal", "kheda", "mahudha", "matar", "mehmdabad", "nadiad", "thasra", "vaso"],
  "https://chhotaudepurdp.gujarat.gov.in/gu/taluka/Bodeli/Bodeli-gram-panchayat": ["bodeli"],
  "https://chhotaudepurdp.gujarat.gov.in/gu/taluka/Chhotaudepur/Chhotaudepur-gram-panchayat": ["chhota-udepur"],
  "https://chhotaudepurdp.gujarat.gov.in/gu/taluka/Kavant/Kavant-gram-panchayat": ["kavant"],
  "https://chhotaudepurdp.gujarat.gov.in/gu/taluka/Nasvadi/Nasvadi-gram-panchayat": ["nasvadi"],
  "https://chhotaudepurdp.gujarat.gov.in/gu/taluka/Sankheda/Sankheda-gram-panchayat": ["sankheda"],
  "https://kachchh.nic.in/village-panchayat/": ["abdasa", "anjar", "bhachau", "bhuj", "gandhidham", "lakhpat", "mandvi", "mundra", "nakhatrana", "rapar"],
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Jotana/Grampanchayat": ["jotana"],
  "https://mehsanadp.gujarat.gov.in/gu/taluka/Kheralu/Gram-Panchayat": ["kheralu"],
  "https://narmadadp.gujarat.gov.in/gu/taluka/Garudeshwar/Garudeshwar-gram-panchayat": ["garudeshwar"],
  "https://narmadadp.gujarat.gov.in/gu/taluka/Nandod/Grampanchayat": ["nandod"],
  "https://narmadadp.gujarat.gov.in/gu/taluka/Tilakvada/Grampanchayat": ["tilakwada"],
  "https://patandp.gujarat.gov.in/gu/taluka/Chanasma/Grampanchayat": ["chanasma"],
  "https://patandp.gujarat.gov.in/gu/taluka/Patan/Grampanchayat": ["patan"],
  "https://patandp.gujarat.gov.in/gu/taluka/Siddhpur/Grampanchayat": ["sidhpur"],
  "https://amrelidp.gujarat.gov.in/gu/taluka/Babara/Gram-Panchayat": ["babra"],
  "https://amrelidp.gujarat.gov.in/gu/taluka/Dhari/Gram-Panchayat": ["dhari"],
  "https://amrelidp.gujarat.gov.in/gu/taluka/KunkaVaav/Gram-Panchayat": ["kunkavav-vadia"],
  "https://amrelidp.gujarat.gov.in/gu/taluka/Lathi/Gram-Panchayat": ["lathi"],
  "https://amrelidp.gujarat.gov.in/gu/taluka/Rajula/Gram-Panchayat": ["rajula"],
  "https://amrelidp.gujarat.gov.in/gu/taluka/Savarkundla/Gram-Panchayat": ["savarkundla"],
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Palitana/Gram-Panchayat": ["palitana"],
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Sihor/gram-panchayat-information": ["sihor"],
  "https://bhavnagardp.gujarat.gov.in/gu/taluka/Umarana/gram-panchayat-information": ["umrala"],
  "https://botad.nic.in/village-panchayat/": ["barwala", "botad", "gadhada", "ranpur"],
  "https://cdn.s3waas.gov.in/s343fa7f58b7eac7ac872209342e62e8f1/uploads/2018/09/2018092791.pdf": ["halvad", "maliya-miyana", "morbi", "tankara", "wankaner"],
  "https://cdn.s3waas.gov.in/s3872488f88d1b2db54d55bc8bba2fad1b/uploads/2018/10/2018100123.pdf": ["jalalpore"],
  "https://cdn.s3waas.gov.in/s3872488f88d1b2db54d55bc8bba2fad1b/uploads/2018/10/2018100128.pdf": ["khergam"],
  "https://cdn.s3waas.gov.in/s3872488f88d1b2db54d55bc8bba2fad1b/uploads/2018/10/2018100152.pdf": ["chikhli"],
  "https://cdn.s3waas.gov.in/s3872488f88d1b2db54d55bc8bba2fad1b/uploads/2018/10/2018100192.pdf": ["gandevi"],
  "https://cdn.s3waas.gov.in/s3872488f88d1b2db54d55bc8bba2fad1b/uploads/2018/10/2018100196.pdf": ["vansda"],
  "https://cdn.s3waas.gov.in/s3872488f88d1b2db54d55bc8bba2fad1b/uploads/2026/03/17732071544012.pdf": ["navsari"],
  "https://cdn.s3waas.gov.in/s3c15da1f2b5e5ed6e6837a3802f0d1593/uploads/2018/08/2018080981.pdf": ["chotila", "chuda", "dasada", "dhrangadhra", "lakhtar", "limbdi", "muli", "sayla", "thangadh", "wadhwan"],
  "https://cdn.s3waas.gov.in/s3d58072be2820e8682c0a27c0518e805e/uploads/2018/10/2018100328.pdf": ["vyara"],
  "https://cdn.s3waas.gov.in/s3d58072be2820e8682c0a27c0518e805e/uploads/2018/10/2018100334.pdf": ["valod"],
  "https://cdn.s3waas.gov.in/s3d58072be2820e8682c0a27c0518e805e/uploads/2018/10/2018100342.pdf": ["dolvan"],
  "https://cdn.s3waas.gov.in/s3d58072be2820e8682c0a27c0518e805e/uploads/2018/10/2018100343.pdf": ["kukarmunda"],
  "https://cdn.s3waas.gov.in/s3d58072be2820e8682c0a27c0518e805e/uploads/2018/10/2018100387-1.pdf": ["uchchhal"],
  "https://cdn.s3waas.gov.in/s3d58072be2820e8682c0a27c0518e805e/uploads/2018/10/2018100387.pdf": ["nizar"],
  "https://cdn.s3waas.gov.in/s3d58072be2820e8682c0a27c0518e805e/uploads/2026/08/17855819903952.pdf": ["ukai"],
  "https://cdn.s3waas.gov.in/s3d58072be2820e8682c0a27c0518e805e/uploads/2026/08/17855820181174.pdf": ["songadh"],
  "https://cdn.s3waas.gov.in/s3e49b8b4053df9505e1f48c3a701c0682/uploads/2018/07/2018072765.pdf": ["dhrol"],
  "https://cdn.s3waas.gov.in/s3e49b8b4053df9505e1f48c3a701c0682/uploads/2021/06/2021062323.pdf": ["jamjodhpur"],
  "https://devbhumidwarkadp.gujarat.gov.in/gu/taluka/Bhanvad/bhanvad-village-list": ["bhanvad"],
  "https://jamnagardp.gujarat.gov.in/gu/taluka/Jodiya/Gram-Panchayat": ["jodiya"],
  "https://rajkotdp.gujarat.gov.in/gu/taluka/dhoraji/gram-panchayat": ["dhoraji"],
  "https://rajkotdp.gujarat.gov.in/gu/taluka/gondal/gram-panchayat": ["gondal"],
  "https://rajkotdp.gujarat.gov.in/gu/taluka/jamkandorna/gram-panchayat": ["jamkandorna"],
  "https://rajkotdp.gujarat.gov.in/gu/taluka/jetpur/gram-panchayat": ["jetpur"],
  "https://rajkotdp.gujarat.gov.in/gu/taluka/lodhika/gram-panchayat": ["lodhika"],
  "https://rajkotdp.gujarat.gov.in/gu/taluka/paddhari/gram-panchayat": ["paddhari"],
  "https://rajkotdp.gujarat.gov.in/gu/taluka/upleta/gram-panchayat": ["upleta"],
};

// The Wild Life (Protection) Act, 1972: https://indiankanoon.org/doc/1781078/

const VOLUNTEER_SOURCES = volunteerSources as Record<string, { values: string[]; sourceUrl: string }>;

test('every shipped contact, address and URL is in the Blueprint or on its cited page', () => {
  const phones = new Set(BLUEPRINT_PHONES.split('|').map((p) => p.trim()));
  const emails = new Set(BLUEPRINT_EMAILS.split(/\s+/));
  for (const a of getAllAuthorities()) {
    const cited = SOURCED[a.sourceRef ?? ''];
    // Values volunteers added from the Sheet, each with the official page they read it on.
    const synced: string[] = VOLUNTEER_SOURCES[a.id]?.values ?? [];
    for (const p of a.phones) assert.ok(cited?.phones.includes(p) || phones.has(p) || synced.includes(p), `${a.id}: unsourced phone ${p}`);
    for (const e of a.emails) assert.ok(cited?.emails.includes(e) || emails.has(e) || synced.includes(e), `${a.id}: unsourced email ${e}`);
    if (a.address) {
      assert.ok(cited?.addresses.includes(a.address) || BLUEPRINT_ADDRESSES.includes(a.address) || synced.includes(a.address), `${a.id}: unsourced address ${a.address}`);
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
