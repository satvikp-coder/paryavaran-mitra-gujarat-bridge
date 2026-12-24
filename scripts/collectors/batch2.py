"""Batch 2: 13 Central, North Gujarat and Kutch districts. Run: python -I batch2.py <repo>

Safe to re-run: each district file is rebuilt from the official pages.
"""
import io, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
from common import L, parse, gu_to_hi  # noqa: E402

GPCB = 'https://gpcb.gujarat.gov.in/Home/RegionalOfficeContactUs'

# district: (nic host, District Panchayat host, name en, gu, hi)
DISTRICTS = {
    'gj-anand': ('anand', 'anand', 'Anand', 'આણંદ', 'आणंद'),
    'gj-kheda': ('kheda', 'kheda', 'Kheda', 'ખેડા', 'खेड़ा'),
    'gj-mahisagar': ('mahisagar', 'mahisagar', 'Mahisagar', 'મહીસાગર', 'महीसागर'),
    'gj-dahod': ('dahod', 'dahod', 'Dahod', 'દાહોદ', 'दाहोद'),
    'gj-chhota-udepur': ('chhotaudepur', 'chhotaudepur', 'Chhota Udepur', 'છોટા ઉદેપુર', 'छोटा उदेपुर'),
    'gj-bharuch': ('bharuch', 'bharuch', 'Bharuch', 'ભરૂચ', 'भरूच'),
    'gj-narmada': ('narmada', 'narmada', 'Narmada', 'નર્મદા', 'नर्मदा'),
    'gj-mehsana': ('mahesana', 'mehsana', 'Mehsana', 'મહેસાણા', 'महेसाणा'),
    'gj-patan': ('patan', 'patan', 'Patan', 'પાટણ', 'पाटण'),
    'gj-banaskantha': ('banaskantha', 'banaskantha', 'Banaskantha', 'બનાસકાંઠા', 'बनासकांठा'),
    'gj-sabarkantha': ('sabarkantha', 'sabarkantha', 'Sabarkantha', 'સાબરકાંઠા', 'साबरकांठा'),
    'gj-aravalli': ('arvalli', 'arvalli', 'Aravalli', 'અરવલ્લી', 'अरवल्ली'),
    'gj-kutch': ('kachchh', 'kutch', 'Kutch', 'કચ્છ', 'कच्छ'),
}

# Talukas as "Name|ગુજરાતી|District Panchayat path|other spellings". A trailing * marks a city taluka.
TALUKAS = {
    'gj-anand': ['Anand City*|આણંદ શહેર||anand(city)', 'Anand|આણંદ|Anand|anand(rural)', 'Anklav|આંકલાવ|Aanklav|', 'Borsad|બોરસદ|Borshad|',
                 'Khambhat|ખંભાત|Khambhat|', 'Petlad|પેટલાદ|Petlad|', 'Sojitra|સોજીત્રા|Sojitra|', 'Tarapur|તારાપુર|Tarapur|', 'Umreth|ઉમરેઠ|Umreth|'],
    'gj-kheda': ['Nadiad City*|નડિયાદ શહેર||nadiad(city)', 'Nadiad|નડિયાદ||nadiad(rural)', 'Kheda|ખેડા||', 'Matar|માતર||', 'Mehmdabad|મહેમદાવાદ||mahemdavad,mehmedabad',
                 'Mahudha|મહુધા||', 'Kathlal|કઠલાલ||kathalal', 'Kapadvanj|કપડવંજ||kapadwanj', 'Thasra|ઠાસરા||thasara', 'Galteshwar|ગળતેશ્વર||', 'Vaso|વસો||', 'Fagvel|ફાગવેલ||'],
    'gj-mahisagar': ['Lunawada|લુણાવાડા|Lunawada|', 'Santrampur|સંતરામપુર|Santrampur|', 'Balasinor|બાલાસિનોર|Balasinor|', 'Khanpur|ખાનપુર|Khanpur|',
                     'Kadana|કડાણા|Kadana|', 'Virpur|વીરપુર|Virpur|'],
    'gj-dahod': ['Dahod|દાહોદ|Dahod|', 'Devgadh Baria|દેવગઢ બારિયા|DevgadhBaria|devgadhbaria,devgadbaria', 'Dhanpur|ધાનપુર|Dhanpur|', 'Fatepura|ફતેપુરા|Fatepura|',
                 'Garbada|ગરબાડા|Garbada|', 'Jhalod|ઝાલોદ|Jalod|', 'Limkheda|લીમખેડા|Limkheda|', 'Sanjeli|સંજેલી|Sanjeli|', 'Singvad|સિંગવડ|Singvad|singhvad',
                 'Sukhsar|સુખસર|Sukhsar|', 'Govind Guru Limdi|ગોવિંદ ગુરુ લીમડી|GovindGuruLimdi|'],
    'gj-chhota-udepur': ['Chhota Udepur|છોટા ઉદેપુર|Chhotaudepur|chhotaudepur', 'Bodeli|બોડેલી|Bodeli|', 'Jetpur Pavi|જેતપુર પાવી|Jetpurpavi|', 'Kavant|કવાંટ|Kavant|kawant',
                         'Nasvadi|નસવાડી|Nasvadi|naswadi', 'Sankheda|સંખેડા|Sankheda|', 'Kadval|કદવાલ|Kadval|'],
    'gj-bharuch': ['Bharuch City*|ભરૂચ શહેર||bharuchcity', 'Bharuch|ભરૂચ|Bharuch|', 'Ankleshwar|અંકલેશ્વર|Ankleshver|ankleshvar', 'Amod|આમોદ|Aamod|',
                   'Jambusar|જંબુસર|Jambusar|', 'Jhagadia|ઝઘડીયા|Jagdeeya|', 'Hansot|હાંસોટ|Hansot|', 'Netrang|નેત્રંગ|Netrang|', 'Vagra|વાગરા|Vagara|', 'Valia|વાલીયા|Valiya|'],
    'gj-narmada': ['Nandod|નાંદોદ|Nandod|', 'Garudeshwar|ગરુડેશ્વર|Garudeshwar|', 'Tilakwada|તિલકવાડા|Tilakvada|', 'Dediapada|ડેડીયાપાડા|Dediyapada|dediyapada',
                   'Sagbara|સાગબારા|Sagbara|', 'Chikda|ચિકદા|Chikda|'],
    'gj-mehsana': ['Mehsana|મહેસાણા|Mahesana|mahesana', 'Kadi|કડી|Kadi|', 'Vijapur|વિજાપુર|Vijapur|', 'Visnagar|વિસનગર|Visnagar|', 'Becharaji|બહુચરાજી|Becharaji|',
                   'Unjha|ઊંઝા|unjha|', 'Vadnagar|વડનગર|Vadnagar|', 'Satlasana|સતલાસણા|Satalasana|', 'Jotana|જોટાણા|Jotana|', 'Kheralu|ખેરાલુ|Kheralu|'],
    'gj-patan': ['Patan City*|પાટણ શહેર||patan-city', 'Patan|પાટણ|Patan|', 'Sidhpur|સિદ્ધપુર|Siddhpur|siddhpur', 'Saraswati|સરસ્વતી|Saraswati|', 'Chanasma|ચાણસ્મા|Chanasma|',
                 'Harij|હારીજ|Harij|', 'Sami|સમી|Sami|', 'Shankheshwar|શંખેશ્વર|Shankheshvar|shankhesvar', 'Radhanpur|રાધનપુર|Radhanpur|', 'Santalpur|સાંતલપુર|Santalpur|'],
    # Post-split boundary: the ten talukas on the district's current village list.
    'gj-banaskantha': ['Palanpur|પાલનપુર|Palanpur|palanpur(rural),palanpur(village)', 'Vadgam|વડગામ|vadgam|', 'Deesa|ડીસા|Deesa|deesa(rural),deesa(village),dessa(village)',
                       'Kankrej|કાંકરેજ|Kankrej|', 'Dhanera|ધાનેરા|Dhanera|', 'Dantiwada|દાંતીવાડા|Dantiwada|', 'Amirgadh|અમીરગઢ|Amirgadh|', 'Danta|દાંતા|Danta|',
                       'Hadad|હડાદ||', 'Ogad|ઓગડ||'],
    'gj-sabarkantha': ['Himatnagar|હિંમતનગર|Himatnagar|himmatnagar', 'Idar|ઈડર|Idar|', 'Vadali|વડાલી|Vadali|', 'Prantij|પ્રાંતિજ|Prantij|', 'Talod|તલોદ|Talod|',
                       'Khedbrahma|ખેડબ્રહ્મા|Khedbramha|khedbramha', 'Vijaynagar|વિજયનગર|Vijaynagar|', 'Poshina|પોશીના|Poshina|'],
    'gj-aravalli': ['Modasa|મોડાસા|Modasa|', 'Malpur|માલપુર|Malpur|', 'Meghraj|મેઘરજ|Meghraj|', 'Dhansura|ધનસુરા|Dhansura|', 'Bayad|બાયડ|Bayad|',
                    'Bhiloda|ભિલોડા|Bhiloda|', 'Shamlaji|શામળાજી||', 'Sathamba|સાઠંબા||'],
    'gj-kutch': ['Bhuj City*|ભુજ શહેર||bhujcity', 'Bhuj|ભુજ|Bhuj|bhujrural', 'Abdasa|અબડાસા|Abadasa|abadasa', 'Anjar|અંજાર|Anjar|', 'Bhachau|ભચાઉ|Bhachau|',
                 'Gandhidham|ગાંધીધામ||', 'Lakhpat|લખપત|Lakhapat|lakhapat', 'Mandvi|માંડવી|Mandvi|', 'Mundra|મુન્દ્રા|Mundra|', 'Nakhatrana|નખત્રાણા|Nakhatrana|', 'Rapar|રાપર|Rapar|'],
}


def norm(s):
    s = re.sub(r'mamlatdar|executive|magistrate|office|taluka|\band\b|&', '', s.lower())
    return re.sub(r'[\s,.\-_]+', '', s)


existing = {t['id'] for m in C.load('meta.json')['districts'] if m['id'] not in DISTRICTS
            for t in C.load(m['dataFile'])['talukas']}
TAL = {}  # districtId -> [dict]
for d, specs in TALUKAS.items():
    TAL[d] = []
    for spec in specs:
        name, gu, path, alias = spec.split('|')
        city = name.endswith('*')
        name = name.rstrip('*')
        tid = C.slug(name)
        if tid in existing:
            tid += '-' + d[3:6]
        existing.add(tid)
        keys = {norm(name)} | {norm(a) for a in alias.split(',') if a}
        TAL[d].append({'id': tid, 'name': name, 'gu': gu, 'path': path, 'city': city, 'keys': keys})


def phones(*cells):
    out = []
    for cell in cells:
        for part in re.split(r'[,/&]| {3,}', (cell or '').translate(C.GU_DIGITS)):
            p = re.sub(r'[()]', ' ', part).strip()
            digits = re.sub(r'\D', '', p)
            if len(digits) == 12 and digits.startswith('91'):
                p = '0' + re.sub(r'^\s*\+?91[\s-]*', '', p)
            elif p.startswith('+91'):
                p = re.sub(r'^\+91[\s-]*', '', p)
            p = re.sub(r'[\s-]+', '-', p.strip())
            if 10 <= len(re.sub(r'\D', '', p)) <= 11 and re.fullmatch(r'[\d-]+', p) and p not in out:
                out.append(p)
    return out


def email_of(cell):
    fixed = cell.replace('[at]', '@').replace('[dot]', '.').replace('[hyphen]', '-')
    return C.mail(*re.split(r'[\s,;/]+', fixed))


def contact(row):
    """(phones, emails, address) from one directory row."""
    at = [i for i, c in enumerate(row) if email_of(c)]
    emails = []
    for i in at:
        emails += [e for e in email_of(row[i]) if e not in emails]
    ph = []
    for c in row:
        if not email_of(c) and re.fullmatch(r'[\d૦-૯\s()+,/&-]{10,}', c.strip()):
            ph = phones(c)
            if ph:
                break  # later numeric cells are usually fax
    address = next((c.strip() for c in row if re.search(r'(?i)(office|sadan|road|bhavan|near|opp)\b.*[, ]', c)
                    and not email_of(c) and not re.match(r'(?i)(mamlatdar|prant officer|sdm)[^,]*$', c.strip())), None)
    return ph, emails, address


def table_rows(url):
    _, page = parse(url)
    return [r for t in page.tables for r in t]


records, VPINS, gaps, wrows_ok = {}, {}, [], {}


def add(r):
    if not r['phones'] and not r['emails']:
        gaps.append(r['id'])
        return
    lst = records.setdefault(r['districtId'], [])
    if all(x['id'] != r['id'] for x in lst):
        lst.append(r)


def short_address(r, address):
    r['address'] = address
    return r


HEADS = {
    'collector': (r'(?i)^(district )?collector\b(?!.*(add|dy|deputy|asst))|collector\s*&\s*(d\.?m\b|district magistrate)', r'(?i)resident|additional|addl|deputy|\bdy\b|assistant|chitnish|to collector'),
    'ddo': (r'(?i)district development officer|^ddo\b', r'(?i)deputy|\bdy\b|additional'),
}
SP_RE, SP_NOT = r'(?i)superintendent of police|^(district )?s\.?p\.?\b|suptd\.? of police|police superintendent', r'(?i)deputy|\bdy\b|asst|assistant|add'

for d, (nic, dp, en, gu, hi) in DISTRICTS.items():
    who = f'https://{nic}.nic.in/about-district/whos-who/'
    wrows = table_rows(who)
    wrows_ok[d] = bool(wrows)
    code = d[3:6]

    for dept, (want, skip) in HEADS.items():
        for r in wrows:
            label = next((c for c in r[:3] if re.search(want, c.strip())), None)
            if label and not re.search(skip, label) and any(email_of(c) for c in r):
                ph, em, address = contact(r)
                add(C.head(dept, d, en, who, ph, em, address, portal=who if dept == 'collector' else None))
                break
        else:
            if dept == 'ddo':
                u, ph, em = C.ddo_page(dp)
                add(C.head('ddo', d, en, u, ph, em))
            else:
                gaps.append(f'{code}-collector')

    sps = []
    for r in wrows:
        label = next((c for c in r[:3] if re.search(SP_RE, c.strip())), None)
        if label and not re.search(SP_NOT, label) and any(email_of(c) for c in r):
            sps.append((label.strip(), contact(r)))
    for label, (ph, em, address) in sps:
        side = next((s for s in ('East', 'West') if s.lower() in label.lower()), '')
        suffix = f' {side}' if side else ''
        add(C.rec(f'{code}-sp' + (f'-{side.lower()}' if side else ''), 'sp-police', 'district', d,
                  L(f'Superintendent of Police, {en}{suffix}', f'પોલીસ અધિક્ષક, {gu}{" (પૂર્વ)" if side == "East" else " (પશ્ચિમ)" if side else ""}',
                    f'पुलिस अधीक्षक, {hi}{" (पूर्व)" if side == "East" else " (पश्चिम)" if side else ""}'),
                  f'SP Office, {en}{suffix}', who, phones=ph, emails=em, address=address))
    if not sps:
        gaps.append(f'{code}-sp')

    # Mamlatdars: the taluka table first, then the district directory.
    pages = [f'https://{nic}.nic.in/taluka/', f'https://{nic}.nic.in/tehsil/', who]
    for t in TAL[d]:
        found = None
        for url in pages:
            code_, page = parse(url)
            if code_ != '200':
                continue
            for r in (row for tb in page.tables for row in tb):
                head_cells = [c for c in r[:3] if not email_of(c)]
                if url == who and not any('mamlatdar' in c.lower() for c in head_cells):
                    continue
                if any(norm(c) in t['keys'] for c in head_cells) and contact(r)[:2] != ([], []):
                    found = (url, r)
                    break
            if found:
                break
        if not found:
            gaps.append(f'{code}-mam-{t["id"]}')
            continue
        url, r = found
        ph, em, address = contact(r)
        o = short_address(C.officer('mamlatdar', d, t['id'], t['name'], url, ph, em), address)
        if t['id'] == 'vijaynagar' and any('prantij' in e for e in o['emails']):
            o.update(phones=[], emails=[], address=None)  # the row is Prantij's, not Vijaynagar's
        add(o)

    # Prant officers, filed under the taluka that names their division.
    sdm_pages = [who, f'https://{nic}.nic.in/subdivision-blocks/']
    for url in sdm_pages:
        code_, page = parse(url)
        if code_ != '200':
            continue
        for r in (row for tb in page.tables for row in tb):
            label = ' '.join(c for c in r if not email_of(c))
            if not re.search(r'(?i)prant\b|\bsdm\b|s\.d\.m', label) or re.search(r'(?i)mamlatdar,|steno|clerk', ' '.join(r[:2])):
                continue
            ph, em, address = contact(r)
            if not (ph or em):
                continue
            names = ' '.join(c for c in r[:4] if not email_of(c))
            names = norm(re.sub(r'(?i)prant|officer|\bsdm\b|dy\.?|coll\w*|deputy|assistant|asst|[()]', ' ', names))
            hits = [t for t in TAL[d] if not t['city'] and any(k in names for k in t['keys'])]
            if not hits:
                # "Prant Office, Ta. Borsad" style address cells.
                hits = [t for t in TAL[d] if not t['city'] and address and any(k in norm(address.split('Dist')[0]) for k in t['keys'])]
            if hits:
                t = max(hits, key=lambda x: max(len(k) for k in x['keys'] if k in names) if any(k in names for k in x['keys']) else 0)
                add(short_address(C.officer('sdm', d, t['id'], t['name'], url, ph, em), address))

    # TDOs from the District Panchayat.
    for t in TAL[d]:
        if t['path']:
            u, ph, em = C.tdo_page(dp, t['path'])
            add(C.officer('tdo', d, t['id'], t['name'], u, ph, em))

# ---------- GPCB regional offices that sit inside these districts ----------
_, page = parse(GPCB)
blocks = {}
for tb in page.tables:
    kv = {r[0].strip(' :').lower(): r[1].strip() for r in tb if len(r) > 1}
    for v in email_of(kv.get('email', '') or kv.get('address', '')):
        blocks[v.lower().replace('ro-gpcb-', '').split('@')[0]] = (v, kv)
RO = [  # key, district, id, office town en/gu/hi, taluka
    ('anan', 'gj-anand', 'ana-gpcb-ro', 'Anand', 'આણંદ', 'आणंद', None),
    ('nadi', 'gj-kheda', 'khe-gpcb-ro', 'Nadiad', 'નડિયાદ', 'नडियाद', None),
    ('bhar', 'gj-bharuch', 'bha-gpcb-ro', 'Bharuch (Dahej)', 'ભરૂચ (દહેજ)', 'भरूच (दहेज)', None),
    ('ankl', 'gj-bharuch', 'bha-gpcb-ro-ankleshwar', 'Ankleshwar', 'અંકલેશ્વર', 'अंकलेश्वर', 'ankleshwar'),
    ('mehs', 'gj-mehsana', 'meh-gpcb-ro', 'Mehsana', 'મહેસાણા', 'महेसाणा', None),
    ('pala', 'gj-banaskantha', 'ban-gpcb-ro', 'Palanpur', 'પાલનપુર', 'पालनपुर', None),
    ('himm', 'gj-sabarkantha', 'sab-gpcb-ro', 'Himmatnagar', 'હિંમતનગર', 'हिम्मतनगर', None),
    ('kute', 'gj-kutch', 'kut-gpcb-ro-east', 'Kutch East (Gandhidham)', 'કચ્છ પૂર્વ (ગાંધીધામ)', 'कच्छ पूर्व (गांधीधाम)', None),
    ('kutw', 'gj-kutch', 'kut-gpcb-ro-west', 'Kutch West (Bhuj)', 'કચ્છ પશ્ચિમ (ભુજ)', 'कच्छ पश्चिम (भुज)', None),
]
for key, d, rid, en, gu, hi, tal in RO:
    if key not in blocks:
        gaps.append(rid)
        continue
    mail_, kv = blocks[key]
    address = kv.get('address', '').split(' ro[')[0].strip().rstrip('.') or None
    r = C.rec(rid, 'gpcb-ro', 'district', d, L(f'GPCB Regional Officer, {en}', f'GPCB પ્રાદેશિક અધિકારી, {gu}', f'GPCB क्षेत्रीय अधिकारी, {hi}'),
              f'GPCB Regional Office ({en})', GPCB, taluka=tal, phones=phones(kv.get('telephone', '')), emails=C.mail(mail_), address=address)
    add(r)

# A number listed for officers of different talukas cannot be trusted for any of them.
TALUKA_ROLES = ('mamlatdar', 'sdm', 'tdo')
holders = {}
for lst in records.values():
    for r in lst:
        if r['department'] in TALUKA_ROLES:
            for p in r['phones']:
                holders.setdefault(re.sub(r'\D', '', p), set()).add((r['districtId'], r['talukaId']))
for d, lst in records.items():
    for r in lst:
        shared = [p for p in r['phones'] if r['department'] in TALUKA_ROLES and len(holders[re.sub(r'\D', '', p)]) > 1]
        if shared:
            r['phones'] = [p for p in r['phones'] if p not in shared]
            r['verificationNote'] = 'A phone number is left out: the source lists it for more than one taluka.'
    for r in lst:
        # Area code belongs to a neighbouring taluka on the same district's pages (inferred, not confirmed).
        wrong = {'sab-mam-prantij': '02778222017', 'sab-mam-talod': '02774220641', 'dah-tdo-limkheda': '02675233637'}.get(r['id'])
        if wrong and any(re.sub(r'\D', '', p) == wrong for p in r['phones']):
            r['phones'] = [p for p in r['phones'] if re.sub(r'\D', '', p) != wrong]
            r['verificationNote'] = 'A phone number is left out: its area code belongs to another taluka.'
    gaps += [r['id'] for r in lst if not r['phones'] and not r['emails']]
    records[d] = [r for r in lst if r['phones'] or r['emails']]

# ---------- villages ----------
VILLAGES = {}  # talukaId -> source
rows_by = {}


def taluka_for(d, name):
    key = norm(name)
    return next((t for t in TAL[d] if not t['city'] and key in t['keys']), None)


for d, nic, pattern in [('gj-kheda', 'kheda', r'\s*\d+\s+KHEDA\s+([A-Za-z]+)\s+([A-Z][A-Z0-9 .()\-]+?)\s*$'),
                        ('gj-mahisagar', 'mahisagar', r'\s*\d+\s+MAHISAGAR\s+([A-Za-z]+)\s+([A-Z][A-Z0-9 .()\-]+?)\s*$')]:
    u = C.pdf_links(f'https://{nic}.nic.in/village-panchayat/')[0]
    for line in C.pdf_text(u, nic + '-vp').splitlines():
        m = re.match(pattern, line)
        t = m and taluka_for(d, m[1])
        if t:
            C.add_village(t['id'], u, en=m[2])

for d, (nic, dp, *_n) in DISTRICTS.items():
    for t in TAL[d]:
        if not t['path'] or t['id'] in C.VILLAGES:
            continue
        leaves = ('Grampanchayat-Information', 'Grampanchayat', f'{t["path"]}-gram-panchayat', 'Gram-Panchayat', 'Gram-Panchayat-list')
        for leaf in leaves:
            u = f'https://{dp}dp.gujarat.gov.in/gu/taluka/{t["path"]}/{leaf}'
            _, page = parse(u)
            best = []
            for tb in page.tables:
                if len(tb) < 8:
                    continue
                cols = [i for i, c in enumerate(tb[0]) if re.search(r'^(ગ્રામપંચાયત|ગ્રા\.પં\.)(નું|નુ)?નામ|^ગામ(નું|નુ)?નામ', re.sub(r'\s', '', c))]
                names = [r[i].strip() for i in cols for r in tb[1:]
                         if len(r) > i and re.search('[\u0A80-\u0AFF]', r[i]) and len(r[i].strip()) < 40 and not re.search(r'[,:૦-૯]', r[i])]
                if len(names) > len(best):
                    best = names
            if best:
                for n in best:
                    C.add_village(t['id'], u, gu=n)
                break

# Kutch: the district page has one table per taluka, in the order of its headings.
u = 'https://kachchh.nic.in/village-panchayat/'
_, page = parse(u)
order = ['Abdasa', 'Anjar', 'Bhachau', 'Bhuj', 'Gandhidham', 'Lakhpat', 'Mandvi', 'Mundra', 'Nakhatrana', 'Rapar']
assert len(page.tables) == len(order), 'Kutch village page layout changed'
for name, tb in zip(order, page.tables):
    t = taluka_for('gj-kutch', name)
    cols = [i for i, c in enumerate(tb[0]) if 'panchayat' in c.lower()]
    for r in tb[1:]:
        for i in cols:
            if len(r) > i and r[i].strip():
                C.add_village(t['id'], u, en=r[i])

# ---------- PINs: town rows that carry a taluka's own name, or an explicit taluka column ----------
pins = C.load('pincode-index.json')
for d, (nic, *_n) in DISTRICTS.items():
    url = f'https://{nic}.nic.in/std-pin-codes/'
    status, page = parse(url)
    if status != '200':
        continue
    for tb in page.tables:
        if not tb:
            continue
        head = [c.lower() for c in tb[0]]
        pc = next((i for i, c in enumerate(head) if 'pin' in c), None)
        if pc is None:
            continue
        tc = next((i for i, c in enumerate(head) if c.strip() == 'taluka'), None)
        nc = next((i for i, c in enumerate(head) if re.search(r'town|area|name|location', c)), 1)
        for r in tb[1:]:
            if len(r) <= max(pc, nc):
                continue
            pin = r[pc].strip().replace(' ', '')
            if not re.fullmatch(r'3[6-9]\d{4}', pin):
                continue
            t = taluka_for(d, r[tc] if tc is not None and len(r) > tc else r[nc])
            # With a taluka column, a PIN shared by two talukas keeps the first listed.
            if t and pins.get(pin, {}).get('districtId', d) == d:
                if pin in pins:
                    VPINS.setdefault(pin, url)
                    continue
                pins[pin] = {'districtId': d, 'talukaId': t['id'], 'verificationStatus': 'verified'}
                VPINS[pin] = url

# ---------- write ----------
meta = C.load('meta.json')
for d in DISTRICTS:
    data = C.load(f'districts/{d}.json')
    talukas = []
    for t in TAL[d]:
        villages, seen = [], set()
        for en, gu, hi, status in C.VILLAGES.get(t['id'], []):
            key = re.sub(r'\s', '', en.lower())
            if key in seen:
                continue
            seen.add(key)
            vid, n = f"{t['id']}-v-{C.slug(en) or len(villages)}", 2
            while any(v['id'] == vid for v in villages):
                vid, n = f"{t['id']}-v-{C.slug(en)}-{n}", n + 1
            villages.append({'id': vid, 'name': {'gu': gu, 'en': en, 'hi': hi}, 'type': 'village', 'pincode': None, 'verificationStatus': status})
        talukas.append({'id': t['id'], 'name': {'gu': t['gu'], 'en': t['name'], 'hi': gu_to_hi(t['gu'])},
                        'type': 'urban' if t['city'] else 'rural',
                        'pincodes': sorted(p for p, e in pins.items() if e['districtId'] == d and e['talukaId'] == t['id']),
                        'villagesOrWards': villages})
    data['talukas'] = talukas
    data['authorities'] = records.get(d, [])
    C.save(f'districts/{d}.json', data)
    m = next(x for x in meta['districts'] if x['id'] == d)
    m['hasAuthorities'] = bool(data['authorities'])
    if wrows_ok.get(d):
        m.update(portalUrl=f'https://{DISTRICTS[d][0]}.nic.in/', portalStatus='verified')
    dep = {}
    for a in data['authorities']:
        dep[a['department']] = dep.get(a['department'], 0) + 1
    print(d, 'talukas', len(talukas), 'villages', sum(len(t['villagesOrWards']) for t in talukas), dep,
          'novill', sum(not t['villagesOrWards'] for t in talukas))

every = C.load('authorities-state.json')['authorities'] + [a for x in meta['districts'] for a in C.load(x['dataFile'])['authorities']]
meta['directoryStats'] = {k: sum(a['verificationStatus'] == s for a in every) for k, s in (('verified', 'verified'), ('needsReview', 'needs_review'))}
C.save('meta.json', meta)
C.save('pincode-index.json', pins)
json.dump({'villages': C.VSOURCE, 'pins': VPINS}, io.open(os.path.join(C.WEB, 'sources-batch2.json'), 'w', encoding='utf-8'))
print('stats', meta['directoryStats'], 'pins added', len(VPINS))
print('gaps', gaps)
