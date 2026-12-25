"""Audit decisions, refreshed state records, escalation tiers and submission guides."""
import io, json, os, sys

DATA = os.path.join(sys.argv[1], 'public', 'data')
TODAY = '2026-12-24'
GPCB_URL = 'https://gpcb.gujarat.gov.in/Home/RegionalOfficeContactUs'


def load(p):
    return json.load(io.open(os.path.join(DATA, p), encoding='utf-8'))


def save(p, v):
    io.open(os.path.join(DATA, p), 'w', encoding='utf-8', newline='\n').write(json.dumps(v, ensure_ascii=False, indent=2) + '\n')


def L(en, gu, hi):
    return {'gu': gu, 'en': en, 'hi': hi}


state, meta, issues = load('authorities-state.json'), load('meta.json'), load('issues.json')
files = {d['id']: load(d['dataFile']) for d in meta['districts']}
records = {a['id']: a for a in state['authorities']}
for f in files.values():
    records.update({a['id']: a for a in f['authorities']})


def refresh(rid, **kw):
    records[rid].update(kw, lastVerifiedDate=TODAY, verificationStatus=kw.get('verificationStatus', 'verified'), sourceRef=kw.get('sourceRef', GPCB_URL))


# 4. Paryavaran Mitra: phone and email only.
records['paryavaran-mitra'].pop('whatsapp', None)

# GPCB Regional Offices as listed on the Board's own contact page today.
refresh('pan-gpcb-ro', address='Plot No 1403, Halol GIDC, Tal: Halol, Dist: Panchmahal', phones=[], emails=['ro-gpcb-godh@gujarat.gov.in'],
        officeName=records['pan-gpcb-ro']['officeName'],
        verificationNote='GPCB lists this office at Halol GIDC, not Civil Lines Godhra. The phone printed there carries a Bhavnagar STD code, so no phone is shown.')
refresh('ahd-gpcb-city', address='2nd Floor, old Building, Sector 10 A, Gujarat Pollution Control Board, Gandhinagar',
        verificationNote='The Board’s office page shows no phone for this office, so this number is unconfirmed.', verificationStatus='needs_review')
refresh('ahd-gpcb-east', address='Plot No. 3501, Phase-IV, GIDC Vatva, Ahmedabad - 382445', phones=['079-29295880'])
refresh('ahd-gpcb-rural', address='1, Deffodills Avenue, Near Zydus Research Center, Sarkhej-Bavla Highway, NH No.8A, Moraiya - 382213, Ta. Sanand, Dist. Ahmedabad')
refresh('gpcb-ro-vadodara', address='GERI Compound, Race Course Road, Vadodara - 390007', phones=['0265-2354850'], emails=['ro-gpcb-vado@gujarat.gov.in'])
refresh('gpcb-ro-surat', address='Plot No: 11-12/2, 3 GIDC Pandesara, Surat - 394221', phones=['0261-2891696'], emails=['ro-gpcb-sura@gujarat.gov.in'], verificationNote=None)
refresh('gpcb-ro-rajkot', address='Race course ring road, Near Union Bank of India, Rajkot - 360001', phones=['0281-2474524'], emails=['ro-gpcb-rajk@gujarat.gov.in'])
records['gpcb-ro-surat'].pop('verificationNote', None)
if 'gpcb-ro-gandhinagar' not in records:
    g = dict(records['gpcb-ro-rajkot'], id='gpcb-ro-gandhinagar', districtId='gj-gandhinagar',
             designation=L('GPCB Regional Office (Gandhinagar)', 'GPCB પ્રાદેશિક કચેરી (ગાંધીનગર)', 'GPCB क्षेत्रीय कार्यालय (गांधीनगर)'),
             officeName='Gujarat Pollution Control Board, Regional Office Gandhinagar',
             address='Paryavaran Bhavan, Sector 10/A, Opp. Bij Nigam, Gandhinagar', phones=['079-23222096'], emails=['ro-gpcb-gana@gujarat.gov.in'])
    state['authorities'].append(g)
    records[g['id']] = g

records['ahd-amc-ccrs']['submissionGuideId'] = 'amc-ccrs'
for rid, gid in [('sur-smc', 'smc'), ('raj-rmc', 'rmc')]:
    records[rid]['submissionGuideId'] = gid

# 1. Anonymity only for GPCB and the NGO.
for a in records.values():
    a['acceptsAnonymous'] = a['department'] in ('gpcb-ho', 'gpcb-ro', 'ngo')

# ---------- portals ----------
PORTALS = {'gj-vadodara': 'https://vadodara.nic.in/', 'gj-surat': 'https://surat.nic.in/', 'gj-rajkot': 'https://rajkot.nic.in/',
           'gj-gandhinagar': 'https://gandhinagar.gujarat.gov.in/', 'gj-vav-tharad': 'https://vavtharad.nic.in/'}
for d in meta['districts']:
    if d['id'] in PORTALS:
        d.update(portalUrl=PORTALS[d['id']], portalStatus='verified')

# ---------- 3. Blueprint section 04 ----------
def tier(deps, label, wait, guidance):
    return {'departmentKeys': deps, 'label': L(*label), 'waitBadge': L(*wait), 'actionGuidance': L(*guidance)}


W = lambda en, gu, hi: (en, gu, hi)
TIERS = {
    'industrial-pollution': [
        tier(['police', 'gram-panchayat'], W('Local / Immediate', 'સ્થાનિક / તાત્કાલિક', 'स्थानीय / तत्काल'), W('24 hrs (live incident)', '૨૪ કલાક (ચાલુ ઘટના)', '24 घंटे (जारी घटना)'),
             ('Dial 112 for an active leak or dumping; inform the GIDC Estate Manager or the Gram Panchayat.', 'ચાલુ લીકેજ કે ડમ્પિંગ માટે 112 ડાયલ કરો; GIDC એસ્ટેટ મેનેજર અથવા ગ્રામ પંચાયતને જાણ કરો.', 'जारी रिसाव या डंपिंग के लिए 112 डायल करें; GIDC एस्टेट मैनेजर या ग्राम पंचायत को सूचित करें।')),
        tier(['gpcb-ro'], W('District / Technical', 'જિલ્લા / ટેકનિકલ', 'ज़िला / तकनीकी'), W('7–15 days', '૭–૧૫ દિવસ', '7–15 दिन'),
             ('File with the GPCB Regional Office with time-stamped photos and exact coordinates.', 'સમય સાથેના ફોટા અને ચોક્કસ સ્થાન સાથે GPCB પ્રાદેશિક કચેરીમાં રજૂઆત કરો.', 'समय सहित फ़ोटो और सटीक स्थान के साथ GPCB क्षेत्रीय कार्यालय में शिकायत दें।')),
        tier(['gpcb-ho', 'swagat', 'cpgrams', 'ngt', 'ngo'], W('State / Legal', 'રાજ્ય / કાનૂની', 'राज्य / कानूनी'), W('30–60 days', '૩૦–૬૦ દિવસ', '30–60 दिन'),
             ('GPCB Member Secretary, then SWAGAT / CPGRAMS, then NGT Western Zone Bench (Pune) with Paryavaran Mitra.', 'GPCB સભ્ય સચિવ, પછી SWAGAT / CPGRAMS, પછી પેરવી માટે પર્યાવરણ મિત્ર સાથે NGT પશ્ચિમ ઝોન બેન્ચ (પુણે).', 'GPCB सदस्य सचिव, फिर SWAGAT / CPGRAMS, फिर पर्यावरण मित्र के साथ NGT पश्चिमी ज़ोन पीठ (पुणे)।'))],
    'water-body-damage': [
        tier(['gram-panchayat', 'municipal'], W('Local / Immediate', 'સ્થાનિક / તાત્કાલિક', 'स्थानीय / तत्काल'), W('7 days (dumping)', '૭ દિવસ (ડમ્પિંગ)', '7 दिन (डंपिंग)'),
             ('Report to the Talati / Sarpanch (rural) or the Municipal Engineering Department (urban).', 'તલાટી / સરપંચ (ગ્રામ્ય) અથવા મ્યુનિસિપલ ઈજનેરી વિભાગ (શહેરી)ને જાણ કરો.', 'तलाटी / सरपंच (ग्रामीण) या नगर अभियांत्रिकी विभाग (शहरी) को सूचित करें।')),
        tier(['gpcb-ro', 'mamlatdar', 'tdo', 'collector'], W('District / Technical', 'જિલ્લા / ટેકનિકલ', 'ज़िला / तकनीकी'), W('15–30 days (survey)', '૧૫–૩૦ દિવસ (માપણી)', '15–30 दिन (सर्वे)'),
             ('GPCB for effluent; Mamlatdar / TDO for encroachment survey under GLRC S.61 and S.202; then Collector.', 'ગંદા પાણી માટે GPCB; GLRC કલમ ૬૧ અને ૨૦૨ હેઠળ દબાણ માપણી માટે મામલતદાર / TDO; પછી કલેક્ટર.', 'अपशिष्ट जल के लिए GPCB; GLRC धारा 61 व 202 के तहत अतिक्रमण सर्वे के लिए मामलतदार / TDO; फिर कलेक्टर।')),
        tier(['swagat', 'cpgrams', 'ngt'], W('State / Legal', 'રાજ્ય / કાનૂની', 'राज्य / कानूनी'), W('90 days (TDO)', '૯૦ દિવસ (TDO)', '90 दिन (TDO)'),
             ('District / State SWAGAT, then CPGRAMS, then NGT Western Zone or a Gujarat High Court PIL.', 'જિલ્લા / રાજ્ય SWAGAT, પછી CPGRAMS, પછી NGT પશ્ચિમ ઝોન અથવા ગુજરાત હાઈકોર્ટમાં PIL.', 'ज़िला / राज्य SWAGAT, फिर CPGRAMS, फिर NGT पश्चिमी ज़ोन या गुजरात उच्च न्यायालय में PIL।'))],
    'noise-pollution': [
        tier(['police'], W('Local / Immediate', 'સ્થાનિક / તાત્કાલિક', 'स्थानीय / तत्काल'), W('0–2 hrs (live)', '૦–૨ કલાક (ચાલુ)', '0–2 घंटे (जारी)'),
             ('Dial 112 while the noise is active, or go to the local Police Station.', 'અવાજ ચાલુ હોય ત્યારે 112 ડાયલ કરો અથવા સ્થાનિક પોલીસ સ્ટેશન જાઓ.', 'शोर जारी रहते 112 डायल करें या स्थानीय पुलिस थाने जाएँ।')),
        tier(['noise-police', 'sp-police', 'gpcb-ro'], W('District / Technical', 'જિલ્લા / ટેકનિકલ', 'ज़िला / तकनीकी'), W('7 days', '૭ દિવસ', '7 दिन'),
             ('City / District Police Noise Officer, or GPCB for industrial noise.', 'શહેર / જિલ્લા પોલીસ નોઈઝ અધિકારી, અથવા ઔદ્યોગિક અવાજ માટે GPCB.', 'शहर / ज़िला पुलिस शोर अधिकारी, या औद्योगिक शोर के लिए GPCB।')),
        tier(['cpgrams', 'swagat', 'ngt'], W('State / Legal', 'રાજ્ય / કાનૂની', 'राज्य / कानूनी'), W('15–30 days', '૧૫–૩૦ દિવસ', '15–30 दिन'),
             ('CPGRAMS citing the broken time rule and police inaction, or SWAGAT / NGT.', 'તૂટેલા સમય નિયમ અને પોલીસ નિષ્ક્રિયતાનો ઉલ્લેખ કરી CPGRAMS, અથવા SWAGAT / NGT.', 'समय नियम के उल्लंघन और पुलिस निष्क्रियता का उल्लेख कर CPGRAMS, या SWAGAT / NGT।'))],
    'tree-forest-wildlife': [
        tier(['forest', 'police'], W('Local / Immediate', 'સ્થાનિક / તાત્કાલિક', 'स्थानीय / तत्काल'), W('0–24 hrs (live)', '૦–૨૪ કલાક (ચાલુ)', '0–24 घंटे (जारी)'),
             ('Call 1926, use the Forest WhatsApp +91 8320002000 to locate the RFO, or dial 112.', '1926 પર કૉલ કરો, RFO શોધવા વન વોટ્સએપ +91 8320002000 વાપરો, અથવા 112 ડાયલ કરો.', '1926 पर कॉल करें, RFO खोजने के लिए वन व्हाट्सएप +91 8320002000 का उपयोग करें, या 112 डायल करें।')),
        tier(['forest', 'municipal'], W('District / Technical', 'જિલ્લા / ટેકનિકલ', 'ज़िला / तकनीकी'), W('10–30 days (formal)', '૧૦–૩૦ દિવસ (લેખિત)', '10–30 दिन (लिखित)'),
             ('Write to the Range Forest Officer / DCF; in cities also the Municipal Garden Department.', 'રેન્જ ફોરેસ્ટ ઓફિસર / DCF ને લખો; શહેરમાં મ્યુનિસિપલ ગાર્ડન વિભાગને પણ.', 'रेंज वन अधिकारी / DCF को लिखें; शहर में नगर उद्यान विभाग को भी।')),
        tier(['forest', 'swagat', 'cpgrams', 'ngt'], W('State / Legal', 'રાજ્ય / કાનૂની', 'राज्य / कानूनी'), W('10–30 days', '૧૦–૩૦ દિવસ', '10–30 दिन'),
             ('PCCF (Aranya Bhavan), then SWAGAT, then CPGRAMS / NGT Western Zone.', 'PCCF (અરણ્ય ભવન), પછી SWAGAT, પછી CPGRAMS / NGT પશ્ચિમ ઝોન.', 'PCCF (अरण्य भवन), फिर SWAGAT, फिर CPGRAMS / NGT पश्चिमी ज़ोन।'))],
    'village-civic-infra': [
        tier(['gram-panchayat', 'municipal'], W('Local / Immediate', 'સ્થાનિક / તાત્કાલિક', 'स्थानीय / तत्काल'), W('7–15 days', '૭–૧૫ દિવસ', '7–15 दिन'),
             ('Rural: Talati and Sarpanch. Urban: Ward Office or the city civic helpline.', 'ગ્રામ્ય: તલાટી અને સરપંચ. શહેરી: વોર્ડ ઓફિસ અથવા શહેરની નાગરિક હેલ્પલાઇન.', 'ग्रामीण: तलाटी और सरपंच। शहरी: वार्ड कार्यालय या शहर की नागरिक हेल्पलाइन।')),
        tier(['tdo', 'ddo', 'municipal'], W('District / Technical', 'જિલ્લા / ટેકનિકલ', 'ज़िला / तकनीकी'), W('15–30 days', '૧૫–૩૦ દિવસ', '15–30 दिन'),
             ('Rural: TDO, then DDO. Urban: Zonal Deputy Commissioner.', 'ગ્રામ્ય: TDO, પછી DDO. શહેરી: ઝોનલ નાયબ કમિશનર.', 'ग्रामीण: TDO, फिर DDO। शहरी: ज़ोनल उपायुक्त।')),
        tier(['swagat', 'cpgrams'], W('State / Legal', 'રાજ્ય / કાનૂની', 'राज्य / कानूनी'), W('30 days (RTI)', '૩૦ દિવસ (RTI)', '30 दिन (RTI)'),
             ('Taluka / District / State SWAGAT, then CPGRAMS, then an RTI application.', 'તાલુકા / જિલ્લા / રાજ્ય SWAGAT, પછી CPGRAMS, પછી RTI અરજી.', 'तालुका / ज़िला / राज्य SWAGAT, फिर CPGRAMS, फिर RTI आवेदन।'))],
    'gauchar-encroachment': [
        tier(['gram-panchayat'], W('Local / Immediate', 'સ્થાનિક / તાત્કાલિક', 'स्थानीय / तत्काल'), W('30 days', '૩૦ દિવસ', '30 दिन'),
             ('Give the Gram Panchayat a written notice asking for a Section 105 resolution.', 'કલમ ૧૦૫ હેઠળ ઠરાવ માટે ગ્રામ પંચાયતને લેખિત નોટિસ આપો.', 'धारा 105 के तहत प्रस्ताव के लिए ग्राम पंचायत को लिखित नोटिस दें।')),
        tier(['mamlatdar', 'tdo', 'collector'], W('District / Technical', 'જિલ્લા / ટેકનિકલ', 'ज़िला / तकनीकी'), W('90 days (TDO trigger)', '૯૦ દિવસ (TDO)', '90 दिन (TDO)'),
             ('Mamlatdar (GLRC S.61 / S.202), TDO suo motu after 90 days under S.105(8), then Collector.', 'મામલતદાર (GLRC કલમ ૬૧ / ૨૦૨), ૯૦ દિવસ પછી કલમ ૧૦૫(૮) હેઠળ TDO, પછી કલેક્ટર.', 'मामलतदार (GLRC धारा 61 / 202), 90 दिन बाद धारा 105(8) के तहत TDO, फिर कलेक्टर।')),
        tier(['swagat'], W('State / Legal', 'રાજ્ય / કાનૂની', 'राज्य / कानूनी'), W('After the TDO stage', 'TDO તબક્કા પછી', 'TDO चरण के बाद'),
             ('District / State SWAGAT, then a Gujarat High Court writ / PIL with 7/12 records obtained under RTI.', 'જિલ્લા / રાજ્ય SWAGAT, પછી RTI થી મેળવેલ ૭/૧૨ સાથે ગુજરાત હાઈકોર્ટમાં રિટ / PIL.', 'ज़िला / राज्य SWAGAT, फिर RTI से प्राप्त 7/12 के साथ गुजरात उच्च न्यायालय में रिट / PIL।'))],
    'waste-open-burning': [
        tier(['gram-panchayat', 'municipal'], W('Local / Immediate', 'સ્થાનિક / તાત્કાલિક', 'स्थानीय / तत्काल'), W('24–48 hrs (fire)', '૨૪–૪૮ કલાક (આગ)', '24–48 घंटे (आग)'),
             ('Rural: Gram Panchayat / Swachhata Committee. Urban: SWM Inspector.', 'ગ્રામ્ય: ગ્રામ પંચાયત / સ્વચ્છતા સમિતિ. શહેરી: ઘન કચરા નિરીક્ષક.', 'ग्रामीण: ग्राम पंचायत / स्वच्छता समिति। शहरी: ठोस अपशिष्ट निरीक्षक।')),
        tier(['municipal', 'ddo', 'gpcb-ro'], W('District / Technical', 'જિલ્લા / ટેકનિકલ', 'ज़िला / तकनीकी'), W('7 days (waste)', '૭ દિવસ (કચરો)', '7 दिन (कचरा)'),
             ('Chief Officer / Municipal Commissioner or DDO; GPCB for toxic or plastic fires.', 'ચીફ ઓફિસર / મ્યુનિસિપલ કમિશનર અથવા DDO; ઝેરી કે પ્લાસ્ટિક આગ માટે GPCB.', 'मुख्य अधिकारी / नगर आयुक्त या DDO; ज़हरीली या प्लास्टिक आग के लिए GPCB।')),
        tier(['swagat', 'cpgrams', 'ngt'], W('State / Legal', 'રાજ્ય / કાનૂની', 'राज्य / कानूनी'), W('15–30 days', '૧૫–૩૦ દિવસ', '15–30 दिन'),
             ('SWAGAT, then CPGRAMS, then NGT Western Zone.', 'SWAGAT, પછી CPGRAMS, પછી NGT પશ્ચિમ ઝોન.', 'SWAGAT, फिर CPGRAMS, फिर NGT पश्चिमी ज़ोन।'))],
}
RELATED = {'village-civic-infra': ['rti-gujarat', 'rti-central'], 'gauchar-encroachment': ['rti-gujarat']}
for issue in issues['issues']:
    for i, t in enumerate(issue['tiers']):
        new = TIERS[issue['id']][i]
        t.update(new)
        t.pop('isUrgent', None) if i else t.__setitem__('isUrgent', True)
    issue.pop('relatedGuideIds', None)
    if issue['id'] in RELATED:
        issue['relatedGuideIds'] = RELATED[issue['id']]

# ---------- submission guides ----------
def guide(mode, login, label, steps, sources, url=None, tip=None):
    g = {'mode': mode, 'loginRequirement': login, 'officialPortalLabel': L(*label), 'steps': [L(*s) for s in steps],
         'verificationStatus': 'verified', 'lastVerifiedDate': TODAY, 'sourceUrls': sources}
    if url:
        g['officialSubmitUrl'] = url
    if tip:
        g['inwardReceiptTip'] = L(*tip)
    return g


TIP = ('General advice: carry two copies and ask for one back, dated and stamped.', 'સામાન્ય સલાહ: બે નકલ લઈ જાઓ અને તારીખ-સિક્કા સાથે એક પાછી માગો.', 'सामान्य सलाह: दो प्रतियाँ ले जाएँ और तारीख-मुहर के साथ एक वापस माँगें।')
SW = 'https://swagat.gujarat.gov.in/'
state['submissionGuides'] = {
    'swagat': guide('online_portal', 'unverified', ('SWAGAT grievance portal', 'SWAGAT ફરિયાદ પોર્ટલ', 'SWAGAT शिकायत पोर्टल'), [
        ('Open SWAGAT and choose "ફરિયાદ નોંધાવો" (register a grievance).', 'SWAGAT ખોલો અને "ફરિયાદ નોંધાવો" પસંદ કરો.', 'SWAGAT खोलें और "ફરિયાદ નોંધાવો" (शिकायत दर्ज करें) चुनें।'),
        ('Taluka and District SWAGAT accept applications from the 1st to the 10th of each month.', 'તાલુકા અને જિલ્લા SWAGAT દર મહિનાની ૧ થી ૧૦ તારીખ સુધી અરજી સ્વીકારે છે.', 'तालुका और ज़िला SWAGAT हर महीने 1 से 10 तारीख तक आवेदन लेते हैं।')], [SW], url=SW),
    'cpgrams': guide('online_portal', 'required', ('CPGRAMS (pgportal.gov.in)', 'CPGRAMS (pgportal.gov.in)', 'CPGRAMS (pgportal.gov.in)'), [
        ('Register or sign in: grievances can be lodged only by registered users.', 'નોંધણી કરો અથવા સાઇન ઇન કરો: ફક્ત નોંધાયેલા વપરાશકર્તા જ ફરિયાદ કરી શકે છે.', 'पंजीकरण या साइन इन करें: केवल पंजीकृत उपयोगकर्ता ही शिकायत दर्ज कर सकते हैं।'),
        ('Lodge the grievance and keep the registration number. No fee; email complaints are not accepted.', 'ફરિયાદ નોંધાવો અને નોંધણી નંબર સાચવો. કોઈ ફી નથી; ઇમેઇલ ફરિયાદ સ્વીકારાતી નથી.', 'शिकायत दर्ज करें और पंजीकरण संख्या रखें। कोई शुल्क नहीं; ईमेल शिकायत स्वीकार नहीं होती।')],
        ['https://pgportal.gov.in/', 'https://pgportal.gov.in/Home/LodgeGrievance'], url='https://pgportal.gov.in/'),
    'amc-ccrs': guide('online_portal', 'unverified', ('AMC CCRS complaint form', 'AMC CCRS ફરિયાદ ફોર્મ', 'AMC CCRS शिकायत फ़ॉर्म'), [
        ('Choose the problem, then enter your details.', 'સમસ્યા પસંદ કરો, પછી તમારી વિગત ભરો.', 'समस्या चुनें, फिर अपना विवरण भरें।'),
        ('Add the location and photo, then submit and note the complaint number.', 'સ્થાન અને ફોટો ઉમેરો, સબમિટ કરો અને ફરિયાદ નંબર નોંધો.', 'स्थान और फ़ोटो जोड़ें, जमा करें और शिकायत संख्या नोट करें।')],
        ['https://www.amccrs.com/Complaint/Register'], url='https://www.amccrs.com/Complaint/Register'),
    'smc': guide('online_portal', 'unverified', ('SMC complaint registration', 'SMC ફરિયાદ નોંધણી', 'SMC शिकायत पंजीकरण'), [
        ('Register the complaint online, or call the toll-free number on this card.', 'ઓનલાઇન ફરિયાદ નોંધાવો, અથવા આ કાર્ડ પરના ટોલ-ફ્રી નંબર પર કૉલ કરો.', 'ऑनलाइन शिकायत दर्ज करें, या इस कार्ड के टोल-फ्री नंबर पर कॉल करें।')],
        ['https://www.suratmunicipal.gov.in/Home/TollFreeNumbers'], url='https://www.suratmunicipal.gov.in/OnlineServices/complaint/New'),
    'rmc': guide('online_portal', 'unverified', ('RMC complaint registration', 'RMC ફરિયાદ નોંધણી', 'RMC शिकायत पंजीकरण'), [
        ('Call the 24x7 centre on 155304, or fill the online form.', '૨૪x૭ કેન્દ્ર 155304 પર કૉલ કરો, અથવા ઓનલાઇન ફોર્મ ભરો.', '24x7 केंद्र 155304 पर कॉल करें, या ऑनलाइन फ़ॉर्म भरें।')],
        ['https://www.rmc.gov.in/ComplaintRegistration'], url='https://www.rmc.gov.in/ComplaintRegistration'),
    'gpcb': guide('email', 'not_required', ('Email the GPCB office', 'GPCB કચેરીને ઇમેઇલ કરો', 'GPCB कार्यालय को ईमेल करें'), [
        ('Email your letter with photos to the address on this card, or hand it in at the office.', 'ફોટા સાથે તમારો પત્ર આ કાર્ડ પરના ઇમેઇલ પર મોકલો, અથવા કચેરીમાં રૂબરૂ આપો.', 'फ़ोटो सहित अपना पत्र इस कार्ड के ईमेल पर भेजें, या कार्यालय में स्वयं दें।')], [GPCB_URL], tip=TIP),
    'gram-panchayat': guide('in_person', 'not_required', ('Gram Panchayat inward desk', 'ગ્રામ પંચાયત ઇનવર્ડ', 'ग्राम पंचायत आवक काउंटर'), [
        ('The Talati-cum-Mantri accepts applications at the Gram Panchayat.', 'ગ્રામ પંચાયતમાં તલાટી કમ મંત્રી અરજી સ્વીકારે છે.', 'ग्राम पंचायत में तलाटी-कम-मंत्री आवेदन लेते हैं।'),
        ('For Gram SWAGAT, this is from the 1st to the 10th of each month.', 'ગ્રામ SWAGAT માટે દર મહિનાની ૧ થી ૧૦ તારીખ સુધી.', 'ग्राम SWAGAT के लिए हर महीने 1 से 10 तारीख तक।')], [SW], tip=TIP),
    'taluka-office': guide('in_person', 'not_required', ('Taluka office inward desk', 'તાલુકા કચેરી ઇનવર્ડ', 'तालुका कार्यालय आवक काउंटर'), [
        ('For Taluka SWAGAT, address the Prant Officer / Mamlatdar between the 1st and 10th.', 'તાલુકા SWAGAT માટે ૧ થી ૧૦ તારીખ વચ્ચે પ્રાંત અધિકારી / મામલતદારને અરજી કરો.', 'तालुका SWAGAT के लिए 1 से 10 तारीख के बीच प्रांत अधिकारी / मामलतदार को आवेदन दें।')], [SW], tip=TIP),
    'collectorate': guide('in_person', 'not_required', ('Collectorate inward desk', 'કલેક્ટર કચેરી ઇનવર્ડ', 'कलेक्ट्रेट आवक काउंटर'), [
        ('For District SWAGAT, address the District Collector between the 1st and 10th.', 'જિલ્લા SWAGAT માટે ૧ થી ૧૦ તારીખ વચ્ચે જિલ્લા કલેક્ટરને અરજી કરો.', 'ज़िला SWAGAT के लिए 1 से 10 तारीख के बीच ज़िला कलेक्टर को आवेदन दें।')], [SW], tip=TIP),
    # 5. RTI: fee by level of government.
    'rti-gujarat': guide('online_portal', 'unverified', ('Gujarat RTI Online', 'ગુજરાત RTI ઓનલાઇન', 'गुजरात RTI ऑनलाइन'), [
        ('For State offices the fee is ₹20 (Gujarat RTI Rules, 2010); BPL applicants are exempt.', 'રાજ્ય સરકારની કચેરી માટે ફી ₹૨૦ (ગુજરાત RTI નિયમો, ૨૦૧૦); BPL અરજદારને મુક્તિ.', 'राज्य कार्यालयों के लिए शुल्क ₹20 (गुजरात RTI नियम, 2010); BPL आवेदक मुक्त।'),
        ('Use Login / Register on the portal. It is being rolled out in phases, so your office may not be listed yet.', 'પોર્ટલ પર Login / Register વાપરો. તે તબક્કાવાર શરૂ થઈ રહ્યું છે, તેથી તમારી કચેરી હજી ન પણ હોય.', 'पोर्टल पर Login / Register का उपयोग करें। यह चरणों में लागू हो रहा है, इसलिए आपका कार्यालय अभी न भी हो।')],
        ['https://onlinerti.gujarat.gov.in/rti_portal/'], url='https://onlinerti.gujarat.gov.in/'),
    'rti-central': guide('online_portal', 'unverified', ('Central RTI Online', 'કેન્દ્ર સરકાર RTI ઓનલાઇન', 'केंद्रीय RTI ऑनलाइन'), [
        ('Use only for Central Government offices; the fee is ₹10.', 'ફક્ત કેન્દ્ર સરકારની કચેરી માટે; ફી ₹૧૦.', 'केवल केंद्र सरकार के कार्यालयों के लिए; शुल्क ₹10।'),
        ('Submit Request, fill the form and make the payment online.', 'Submit Request પસંદ કરો, ફોર્મ ભરો અને ઓનલાઇન ચુકવણી કરો.', 'Submit Request चुनें, फ़ॉर्म भरें और ऑनलाइन भुगतान करें।')],
        ['https://rtionline.gov.in/guidelines.php?request'], url='https://rtionline.gov.in/'),
}

# Gujarat vs Central RTI wherever the old single fee was quoted.
text = json.dumps(issues, ensure_ascii=False)
for old, new in [('₹10', 'Gujarat ₹20 / Central ₹10'), ('₹૧૦', 'ગુજરાત ₹૨૦ / કેન્દ્ર ₹૧૦')]:
    text = text.replace(old, new)
issues = json.loads(text)

every = [a for a in state['authorities']] + [a for f in files.values() for a in f['authorities']]
meta['directoryStats'] = {'verified': sum(a['verificationStatus'] == 'verified' for a in every), 'needsReview': sum(a['verificationStatus'] == 'needs_review' for a in every)}
meta['lastSyncedAt'] = TODAY + 'T00:00:00Z'
save('authorities-state.json', state)
save('issues.json', issues)
save('meta.json', meta)
for d in meta['districts']:
    save(d['dataFile'], files[d['id']])
print(meta['directoryStats'])
