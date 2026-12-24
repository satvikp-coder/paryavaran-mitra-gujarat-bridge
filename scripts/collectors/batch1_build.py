"""Batch 1 generator: official pages -> public/data. Run: python -I build.py <repo>"""
import io, json, os, re, subprocess, sys, unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from web import parse, download, safe_url, WEB  # noqa: E402

sys.stdout.reconfigure(encoding='utf-8')
REPO = sys.argv[1]
DATA = os.path.join(REPO, 'public', 'data')
TODAY = '2026-12-24'
GU_DIGITS = str.maketrans('૦૧૨૩૪૫૬૭૮૯', '0123456789')


def load(p):
    return json.load(io.open(os.path.join(DATA, p), encoding='utf-8'))


def save(p, v):
    io.open(os.path.join(DATA, p), 'w', encoding='utf-8', newline='\n').write(json.dumps(v, ensure_ascii=False, indent=2) + '\n')


def L(en, gu=None, hi=None):
    return {'gu': gu or en, 'en': en, 'hi': hi or en}


# ---------- transliteration (Gujarati -> Devanagari / Latin) ----------
def gu_to_hi(s):
    return ''.join(chr(ord(c) - 0x180) if 0x0A80 <= ord(c) <= 0x0AFF else c for c in s)


CONS = dict(zip('કખગઘઙચછજઝઞટઠડઢણતથદધનપફબભમયરલળવશષસહ',
                'k kh g gh n ch chh j jh n t th d dh n t th d dh n p f b bh m y r l l v sh sh s h'.split()))
VOW = dict(zip('અઆઇઈઉઊઋએઐઓઔઍઑ', 'a a i i u u ru e ai o au e o'.split()))
SIGN = dict(zip('ાિીુૂૃેૈોૌૅૉ', 'a i i u u ru e ai o au e o'.split()))


def gu_to_en(s):
    words = []
    for w in re.split(r'([\s()\[\].,/&+\-]+)', unicodedata.normalize('NFC', s)):
        out, inherent = [], []
        for c in w:
            if c in CONS:
                out.append(CONS[c]); out.append('a'); inherent.append(len(out) - 1)
            elif c in SIGN:
                if out and out[-1] == 'a':
                    out[-1] = SIGN[c]; inherent.pop()
                else:
                    out.append(SIGN[c])
            elif c == '્':
                if out and out[-1] == 'a':
                    out.pop(); inherent.pop()
            elif c in VOW:
                out.append(VOW[c])
            elif c in 'ંઁ':
                out.append('n')
            elif c == '઼':
                pass
            else:
                out.append(c)
        if inherent and inherent[-1] == len(out) - 1 and len(out) > 2:
            out.pop()  # drop the word-final inherent vowel
        word = ''.join(out)
        words.append(word[:1].upper() + word[1:])
    return ''.join(words)


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


# ---------- village lists: {talukaId: [(en, gu, hi, status)]} ----------
def clean(s):
    return ' '.join(s.replace('\u200b', '').replace('\u200c', '').replace('\u200d', '').split()).strip(' .,-')


def title(s):
    return clean(s).title()


def pdf_text(url, name):
    pdf = os.path.join(WEB, 'pdf', name + '.pdf')
    if not os.path.exists(pdf):
        os.makedirs(os.path.dirname(pdf), exist_ok=True)
        download(url, pdf, '90').check_returncode()
    assert open(pdf, 'rb').read(4) == b'%PDF', url
    return subprocess.run(['pdftotext', '-layout', '-enc', 'UTF-8', pdf, '-'], capture_output=True, check=True).stdout.decode('utf-8')


def pdf_links(url):
    _, page = parse(url)
    return [safe_url(h, url) for h, _t in page.links if h.endswith('.pdf')]


VILLAGES, VSOURCE = {}, {}


def add_village(tid, src, en=None, gu=None):
    if en:
        en = title(en)
    if gu:
        gu = re.sub(r'(?<=[\u0A85-\u0ACD])૫|૫(?=[\u0A85-\u0ACD])', 'પ', clean(gu))  # digit 5 typed for PA
    if not (en or gu) or len(en or gu) < 2 or re.fullmatch(r'[\W\d૦-૯]+', en or gu):
        return
    if en and gu:
        row = (en, gu, gu_to_hi(gu), 'verified')
    elif gu:
        row = (gu_to_en(gu), gu, gu_to_hi(gu), 'needs_review')  # en/hi machine transliteration
    else:
        row = (en, en, en, 'needs_review')  # source publishes English only
    VILLAGES.setdefault(tid, []).append(row)
    VSOURCE[tid] = src


# Panchmahal: one PDF, "n Taluka Village"
u = 'https://cdn.s3waas.gov.in/s36f2268bd1d3d3ebaabb04d6b5d099425/uploads/2018/09/2018092826.pdf'
PAN = {'godhra': 'godhra', 'halol': 'halol', 'kalol': 'kalol-pan', 'jambughoda': 'jambughoda', 'shehera': 'shahera',
       'shahera': 'shahera', 'sahera': 'shahera', 'morva': 'morva-hadaf', 'ghoghamba': 'ghoghamba', 'goghamba': 'ghoghamba'}
unmatched = set()
for line in pdf_text(u, 'pan').splitlines():
    m = re.match(r'\s*\d+\s+([A-Za-z]+(?:\s*\([A-Za-z]+\))?)\s{2,}(.+?)\s*$', line)
    if m:
        key = slug(m[1]).split('-')[0]
        if key in PAN:
            add_village(PAN[key], u, en=m[2])
        else:
            unmatched.add(m[1])
print('panchmahal unmatched talukas:', unmatched)

# Surat: one bilingual PDF per taluka, in the order of the index table
SUR = ['adajan', 'bardoli', 'choryasi', 'kamrej', 'katargam', 'mahuva-sur', 'majura', 'mandvi-sur', 'mangrol-sur', 'olpad', 'palsana', 'puna', 'udhna', 'umarpada']
links = pdf_links('https://surat.nic.in/village-panchayat/')[:14]
for i, (tid, u) in enumerate(zip(SUR, links)):
    for m in re.finditer(r'^\D*?\b(\d{1,3})\s+([A-Za-z][A-Za-z0-9 .()\-\'/&]+?)\s{2,}([\u0A80-\u0AFF].*?)\s*$', pdf_text(u, f'sur{i}'), re.M):
        add_village(tid, u, en=m[2], gu=m[3].replace('ાંા', 'ાં').replace('ાં', 'ાં'))

# Vav-Tharad: one English list per taluka, in the order of the index table
VT = ['vav', 'tharad', 'suigam', 'bhabhar', 'deodar', 'lakhni', 'rah', 'dharnidhar']
for i, (tid, u) in enumerate(zip(VT, pdf_links('https://vavtharad.nic.in/village-panchayats/'))):
    for line in pdf_text(u, f'vt{i}').splitlines():
        name = re.sub(r'^\s*\d+[.)]?\s*', '', line).strip()
        if re.fullmatch(r"[A-Za-z][A-Za-z .()'\-]*", name) and name.lower() not in ('village', 'village name', 'taluka', 'sr no', 'name'):
            add_village(tid, u, en=name)

# Vadodara: gram panchayat names per taluka (Gujarati)
VAD = {'vadodara-rural': 'Vadodara', 'karjan': 'Karjan', 'dabhoi': 'Dabhoi', 'vaghodia': 'Vaghodia', 'padra': 'Padra', 'savli': 'Savali', 'sinor': 'Sinor', 'desar': 'Desar'}
for tid, t in VAD.items():
    u = f'https://vadodaradp.gujarat.gov.in/gu/taluka/{t}/Grampanchayat-Information'
    _, page = parse(u)
    for tb in page.tables:
        if tb and any('ગ્રામ પંચાયતનું નામ' in c for c in tb[0]):
            for r in tb[1:]:
                if len(r) >= 4:
                    add_village(tid, u, gu=r[3])

# Ahmedabad: gram panchayat tables, only where a taluka page publishes one
AHD = {'daskroi': 'Daskroi', 'dholka': 'Dholaka', 'sanand': 'Sanand', 'detroj': 'Detroj', 'mandal': 'Mandal', 'viramgam': 'Viramgam', 'dhandhuka': 'Dhandhuka', 'bavla': 'Bavala', 'dholera': 'Dholera'}
for tid, t in AHD.items():
    u = f'https://ahmedabaddp.gujarat.gov.in/gu/taluka/{t}/Grampanchayat'
    _, page = parse(u)
    best = []
    for tb in page.tables:
        if not tb or len(tb) < 15:
            continue
        cols = [i for i, c in enumerate(tb[0]) if re.search(r'ગ્રામ પંચાયતનું નામ|^ગામનું નામ', c)]
        names = []
        for i in cols:
            for r in tb[1:]:
                if len(r) > i:
                    names += [n for n in re.split(r'[,،]', r[i]) if re.search('[\u0A80-\u0AFF]', n) and not re.fullmatch(r'[૦-૯\s.]+', n)]
        if len(names) > len(best):
            best = names
    for n in best:
        add_village(tid, u, gu=n)

# Gandhinagar: census tables on the District Panchayat site, rural rows only
u = 'https://gandhinagardp.gujarat.gov.in/gu/Gram-Panchayat'
_, page = parse(u)
for tid, tb in zip(['kalol-gnr', 'mansa', 'dehgam', 'gandhinagar-rural'], page.tables):
    for r in tb[1:]:
        cells = r[1:] if r and re.fullmatch(r'[૦-૯0-9]+', r[0].strip()) else r
        if len(cells) > 1 and cells[1].startswith('ગ્રામ'):
            add_village(tid, u, gu=cells[0])

print({k: len(v) for k, v in VILLAGES.items()})

# ---------- authorities ----------
SOURCES = {}


def phone_list(*raw):
    out = []
    for p in raw:
        p = clean((p or '').translate(GU_DIGITS).replace('(', '').replace(')', ' '))
        p = re.sub(r'\s*-\s*', '-', p)
        p = re.sub(r'^\+?91[- ](?=\d{2,3}-?\d{6})', '0', p)
        digits = re.sub(r'\D', '', p)
        if 10 <= len(digits) <= 11 and p not in out:
            out.append(p)
    return out


def mail(*raw):
    out = []
    for e in raw:
        e = (e or '').replace('[at]', '@').replace('[dot]', '.').replace('[hyphen]', '-').strip().strip('.,')
        e = e[:1].lower() + e[1:]
        if re.fullmatch(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', e) and e not in out:
            out.append(e)
    return out


def rec(rid, dept, level, district, designation, office, source, *, taluka=None, phones=(), emails=(), address=None, portal=None, note=None, status='verified'):
    r = {'id': rid, 'level': level, 'department': dept, 'designation': designation, 'officeName': office, 'districtId': district}
    if taluka:
        r['talukaId'] = taluka
    r.update(phones=list(phones), emails=list(emails), address=address)
    if portal:
        r['portalUrl'] = portal
    r.update(acceptsAnonymous=dept == 'gpcb-ro', lastVerifiedDate=TODAY, verificationStatus=status, sourceRef=source)
    if note:
        r['verificationNote'] = note
    return r


def officer(dept, district, tid, tname, source, phones, emails, address=None, status='verified'):
    names = {'mamlatdar': ('Mamlatdar', 'મામલતદાર', 'मामलतदार', 'mam'), 'sdm': ('Prant Officer & SDM', 'પ્રાંત અધિકારી અને SDM', 'प्रांत अधिकारी एवं SDM', 'sdm'),
             'tdo': ('Taluka Development Officer (TDO)', 'તાલુકા વિકાસ અધિકારી (TDO)', 'तालुका विकास अधिकारी (TDO)', 'tdo')}
    en, gu, hi, pre = names[dept]
    office = {'mamlatdar': f'Mamlatdar Office, {tname}', 'sdm': f'Prant Office, {tname}', 'tdo': f'Taluka Panchayat, {tname}'}[dept]
    code = district[3:6]
    return rec(f'{code}-{pre}-{tid}', dept, 'taluka', district, L(f'{en}, {tname}', f'{gu}, {tname}', f'{hi}, {tname}'),
               office, source, taluka=tid, phones=phones, emails=emails, address=address, status=status)


def head(dept, district, dname, source, phones, emails, address=None, portal=None, status='verified'):
    names = {'collector': ('District Collector', 'જિલ્લા કલેક્ટર', 'ज़िला कलेक्टर', 'Collector Office'),
             'ddo': ('District Development Officer (DDO)', 'જિલ્લા વિકાસ અધિકારી (DDO)', 'ज़िला विकास अधिकारी (DDO)', 'District Panchayat')}
    en, gu, hi, office = names[dept]
    code = district[3:6]
    return rec(f'{code}-{dept}', dept, 'district', district, L(f'{en}, {dname}', f'{gu}, {dname}', f'{hi}, {dname}'),
               f'{dname} {office}', source, phones=phones, emails=emails, address=address, portal=portal, status=status)


def tdo_page(district_slug, site_taluka):
    u = f'https://{district_slug}dp.gujarat.gov.in/gu/taluka/{site_taluka}/About-TDO'
    _, page = parse(u)
    s = ' ¦ '.join(page.text)
    i = s.find('Phone No. :')
    if i < 0:
        return u, [], []
    block = s[i:s.find('Hide Text', i)].translate(GU_DIGITS)
    block = re.split(r'Designation :', block)[0]
    parts = [x.strip() for x in block.split('¦')]
    vals = {}
    key = None
    for x in parts:
        m = re.match(r'(Phone No|Fax No|Mobile No|E-mail)', x)
        if m:
            key = m[1]
        elif key and x:
            vals.setdefault(key, []).append(x)
    ph = []
    for k in ('Phone No', 'Mobile No'):
        for v in vals.get(k, []):
            ph += re.split(r'[,/]', v)
    em = []
    for v in vals.get('E-mail', []):
        em += re.split(r'[,; ]+', v)
    good = [p for p in phone_list(*ph) if not re.search(r'-?0669660', p)]
    return u, good, mail(*em)


def ddo_page(district_slug):
    u = f'https://{district_slug}dp.gujarat.gov.in/gu/About-DDO'
    _, page = parse(u)
    s = ' ¦ '.join(page.text)
    i = s.find('Phone No. :')
    block = s[i:s.find('Hide Text', i)].translate(GU_DIGITS) if i >= 0 else ''
    cells = [x.strip() for x in block.split('¦')]
    ph, em, key = [], [], None
    for x in cells:
        m = re.match(r'(Phone No|Fax No|Mobile No|E-mail)', x)
        if m:
            key = m[1]
        elif key in ('Phone No', 'Mobile No'):
            ph.append(x)
        elif key == 'E-mail':
            em.append(x)
    return u, phone_list(*ph), mail(*em)


def rows(url, pattern):
    _, page = parse(url)
    return [r for t in page.tables for r in t if re.search(pattern, ' | '.join(r))]


new = {}  # districtId -> [records]


def add(r):
    if not r['phones'] and not r['emails']:
        print('  skipped (no contact):', r['id'])
        return
    new.setdefault(r['districtId'], []).append(r)


# TDOs
for d, site, mapping in [
    ('gj-panchmahal', 'panchmahal', {'godhra': 'Godhra', 'halol': 'Halol', 'kalol-pan': 'Kalol', 'shahera': 'Sahera', 'jambughoda': 'Jambughoda', 'ghoghamba': 'Goghamba', 'morva-hadaf': 'Morava'}),
    ('gj-ahmedabad', 'ahmedabad', AHD),
    ('gj-vadodara', 'vadodara', VAD),
    ('gj-surat', 'surat', {'choryasi': 'Choryasi', 'palsana': 'Palasana', 'mahuva-sur': 'Mahuva', 'mangrol-sur': 'Mangrol', 'kamrej': 'Kamrej', 'mandvi-sur': 'Mandvi', 'olpad': 'Olpad', 'umarpada': 'Umarpada', 'bardoli': 'Bardoli'}),
    ('gj-rajkot', 'rajkot', {'rajkot-rural': 'rajkot', 'dhoraji': 'dhoraji', 'gondal': 'gondal', 'jasdan': 'jasdad', 'jetpur': 'jetpur', 'jamkandorna': 'jamkandorna', 'kotda-sangani': 'kotdasangdi', 'lodhika': 'lodhika', 'upleta': 'upleta', 'vinchhiya': 'Vinchhiya', 'paddhari': 'paddhari'}),
    ('gj-gandhinagar', 'gandhinagar', {'gandhinagar-rural': 'Gandhinagar', 'dehgam': 'Dehgam', 'mansa': 'Manasa', 'kalol-gnr': 'Kalol'}),
]:
    for tid, st in mapping.items():
        u, ph, em = tdo_page(site, st)
        tname = st if st[0].isupper() else st.title()
        if tid == 'kalol-gnr':
            ph = [p for p in ph if not p.startswith('02676')]  # Panchmahal code: likely the wrong Kalol
        add(officer('tdo', d, tid, {'Sahera': 'Shahera', 'Goghamba': 'Ghoghamba', 'Morava': 'Morva Hadaf', 'Jasdad': 'Jasdan', 'Kotdasangdi': 'Kotda Sangani', 'Dholaka': 'Dholka', 'Bavala': 'Bavla', 'Savali': 'Savli', 'Palasana': 'Palsana', 'Manasa': 'Mansa'}.get(tname, tname),
                    u, ph, em))

# DDOs (the two pilot records already exist)
for d, site, name in [('gj-vadodara', 'vadodara', 'Vadodara'), ('gj-surat', 'surat', 'Surat'), ('gj-rajkot', 'rajkot', 'Rajkot'), ('gj-gandhinagar', 'gandhinagar', 'Gandhinagar')]:
    u, ph, em = ddo_page(site)
    add(head('ddo', d, name, u, ph, em))

# Collectors
for d, name, u, key, addr in [
    ('gj-vadodara', 'Vadodara', 'https://vadodara.nic.in/about-district/whos-who/', 'Collector & DM', 'New Collector Office, O.P.Road, Diwalipura Vadodara'),
    ('gj-surat', 'Surat', 'https://surat.nic.in/whos-who/', 'Collector & District Magistrate', 'Collector Office, Jilla Seva Sadan-II, "B" Block, 5th Floor, Athwalines, Surat-395001'),
    ('gj-rajkot', 'Rajkot', 'https://rajkot.nic.in/whos-who/', r'Collector & DM', 'Collector office, Opp. Jam Tower, Rajkot'),
    ('gj-vav-tharad', 'Vav-Tharad', 'https://vavtharad.nic.in/about-district/whos-who/', r'Collector, Vav', 'Admin Block, Narmada colony, SSNNL Building, Tharad-Vav Highway, Tharad'),
]:
    r = rows(u, key)[0]
    i = next(i for i, c in enumerate(r) if '[at]' in c)
    add(head('collector', d, name, u, phone_list(r[i + 2]), mail(r[i]), addr, portal=u))
u = 'https://gandhinagar.gujarat.gov.in/showpage.aspx?contentid=63'
r = rows(u, 'Collector & District Magistrate')[0]
m = re.search(r'\+91 79 (\d{8}) / (\S+)', r[-1])
add(head('collector', 'gj-gandhinagar', 'Gandhinagar', u, ['079-' + m[1]], mail(m[2]), portal=u))

# Mamlatdars and Prant officers
NAMEMAP = [
    # district, url, taluka id, taluka label, dept, row pattern
    ('gj-vadodara', 'https://vadodara.nic.in/about-district/whos-who/', [
        ('vadodara-rural', 'Vadodara Rural', 'mamlatdar', r'Mamlatdar, Vadodara Rural'), ('karjan', 'Karjan', 'mamlatdar', r'Mamlatdar Karjan'),
        ('vaghodia', 'Vaghodia', 'mamlatdar', r'Mamlatdar Vaghodiya'), ('padra', 'Padra', 'mamlatdar', r'Mamlatdar Padara'), ('savli', 'Savli', 'mamlatdar', r'Mamlatdar Savli'),
        ('sinor', 'Sinor', 'mamlatdar', r'Mamlatdar Shinor'), ('savli', 'Savli', 'sdm', r'SDM, Savli'), ('karjan', 'Karjan', 'sdm', r'SDM, Karjan'),
        ('dabhoi', 'Dabhoi', 'sdm', r'SDM, Dabhoi'), ('vadodara-rural', 'Vadodara Rural', 'sdm', r'SDM-Vadodara-Rural'), ('vmc-urban', 'Vadodara City', 'sdm', r'SDM, Vadodara City')]),
    ('gj-rajkot', 'https://rajkot.nic.in/whos-who/', [
        ('raj-city', 'Rajkot City (East)', 'mamlatdar', r'Mamlatdar, Rajkot East'), ('dhoraji', 'Dhoraji', 'sdm', r'Prant Officer, Dhoraji'),
        ('rajkot-rural', 'Rajkot Rural', 'sdm', r'Prant officer, Rajkot Rural')]),
    ('gj-vav-tharad', 'https://vavtharad.nic.in/about-district/whos-who/', [
        ('vav', 'Vav', 'mamlatdar', r'Mamlatdar Vav'), ('suigam', 'Suigam', 'mamlatdar', r'Mamlatdar Suigam'), ('dharnidhar', 'Dharnidhar', 'mamlatdar', r'Mamlatdar Dharnidhar'),
        ('suigam', 'Suigam', 'sdm', r'Prant Officer Suigam'), ('deodar', 'Deodar', 'sdm', r'Prant Officer Deodar'), ('tharad', 'Tharad', 'sdm', r'Prant Officer Tharad'),
        ('tharad', 'Tharad', 'mamlatdar', r'Mamlatdar Tharad'), ('bhabhar', 'Bhabhar', 'mamlatdar', r'Mamlatdar Bhabhar'), ('deodar', 'Deodar', 'mamlatdar', r'Mamlatdar Deodar'),
        ('lakhni', 'Lakhni', 'mamlatdar', r'Mamlatdar Lakhni'), ('rah', 'Rah', 'mamlatdar', r'Mamlatdar Rah')]),
]
for d, u, items in NAMEMAP:
    for tid, label, dept, pat in items:
        found = rows(u, pat)
        if not found:
            print('  no row', d, pat)
            continue
        r = found[0]
        i = next((i for i, c in enumerate(r) if '[at]' in c), None)
        em = mail(r[i]) if i is not None else []
        ph = phone_list(r[i + 2]) if i is not None and len(r) > i + 2 else []
        o = officer(dept, d, tid, label, u, ph, em)
        if tid == 'dharnidhar':
            o.update(verificationStatus='needs_review', verificationNote="The district page lists the Vav Mamlatdar's mailbox for Dharnidhar; confirm before relying on it.")
        add(o)

u = 'https://rajkot.nic.in/whos-who/'
for tid, label, pat in [('raj-city', 'Rajkot City (West)', r'Mamlatdar, Rajkot West'), ('raj-city', 'Rajkot City (South)', r'Mamlatdar, Rajkot South')]:
    r = rows(u, pat)[0]
    i = next(i for i, c in enumerate(r) if '[at]' in c)
    o = officer('mamlatdar', 'gj-rajkot', tid, label, u, phone_list(r[i + 2] if len(r) > i + 2 else ''), mail(r[i]))
    o['id'] += '-' + slug(label.split('(')[1])
    add(o)

u = 'https://surat.nic.in/taluka/'
SURT = {'Majura (Surat City)': 'majura', 'Udhna (Surat City)': 'udhna', 'Katargam (Surat City)': 'katargam', 'Puna (Surat City)': 'puna', 'Adajan (Surat City)': 'adajan',
        'Abrama (Surat City)': 'abrama', 'Chorasi': 'choryasi', 'Olpad': 'olpad', 'Mangrol': 'mangrol-sur', 'Umarpada': 'umarpada', 'Mandvi': 'mandvi-sur', 'Bardoli': 'bardoli',
        'Mahuva': 'mahuva-sur', 'Kamrej': 'kamrej', 'Palsana': 'palsana', 'Ambika': 'ambika', 'Areth': 'areth'}
for r in rows(u, '.'):
    if len(r) >= 5 and r[1] in SURT:
        em = mail(r[4])
        # The page lists Bardoli's address and email against Kamrej; do not route Kamrej there.
        if r[1] == 'Kamrej':
            em = []
        add(officer('mamlatdar', 'gj-surat', SURT[r[1]], r[1].replace(' (Surat City)', ''), u, phone_list(r[3]), em,
                    status='needs_review' if r[1] == 'Kamrej' else 'verified'))
u = 'https://surat.nic.in/whos-who/'
for tid, label, pat in [('majura', 'Surat (South), Majura', r'Surat Prant \(South\)'), ('adajan', 'Surat (North), Adajan', r'City Prant \(North\)'), ('mandvi-sur', 'Mandvi', r'Prant Officer Mandvi'),
                        ('bardoli', 'Bardoli', r'Prant Officer Bardoli'), ('kamrej', 'Kamrej', r'Prant Officer Kamrej'), ('olpad', 'Olpad', r'Prant Officer Olpad')]:
    r = rows(u, pat)[0]
    i = next(i for i, c in enumerate(r) if '[at]' in c)
    add(officer('sdm', 'gj-surat', tid, label, u, phone_list(r[i + 2]), mail(r[i])))

u = 'https://ahmedabad.nic.in/mamlatdar-office/'
AHDM = {'Daskroi': 'daskroi', 'Mandal': 'mandal', 'Sanand': 'sanand', 'Bavla': 'bavla', 'Dhandhuka': 'dhandhuka', 'Dholera': 'dholera', 'Viramgam': 'viramgam', 'Dholka': 'dholka', 'Detroj-Rampura': 'detroj'}
for r in rows(u, 'Mamlatdar office-'):
    name = r[2].split('office-')[1].strip()
    if name in AHDM:
        add(officer('mamlatdar', 'gj-ahmedabad', AHDM[name], name, u, phone_list(r[4]), mail(r[3])))
u = 'https://ahmedabad.nic.in/about-district/whos-who/'
for tid, label in [('dhandhuka', 'Dhandhuka'), ('dholka', 'Dholka'), ('viramgam', 'Viramgam')]:
    r = rows(u, r'\(SDM\) ' + label)[0]
    i = next(i for i, c in enumerate(r) if '[at]' in c)
    add(officer('sdm', 'gj-ahmedabad', tid, label, u, phone_list(r[i + 2]), mail(r[i])))

# Municipal corporations
for d, rid, tid, name, gu, hi, phones, emails, portal, src in [
    ('gj-vadodara', 'vad-vmc', 'vmc-urban', 'Vadodara Municipal Corporation (VMC)', 'વડોદરા મહાનગરપાલિકા (VMC)', 'वडोदरा महानगरपालिका (VMC)', ['1800-233-0265'], [], 'https://vmc.gov.in/', 'https://vmc.gov.in/ViewContacts.aspx'),
    ('gj-surat', 'sur-smc', 'smc-urban', 'Surat Municipal Corporation (SMC)', 'સુરત મહાનગરપાલિકા (SMC)', 'सूरत महानगरपालिका (SMC)', ['1800-123-8000'], [], 'https://www.suratmunicipal.gov.in/OnlineServices/complaint/New', 'https://www.suratmunicipal.gov.in/Home/TollFreeNumbers'),
    ('gj-rajkot', 'raj-rmc', 'raj-city', 'Rajkot Municipal Corporation (RMC)', 'રાજકોટ મહાનગરપાલિકા (RMC)', 'राजकोट महानगरपालिका (RMC)', ['155304'], [], 'https://www.rmc.gov.in/ComplaintRegistration', 'https://www.rmc.gov.in/ComplaintRegistration'),
]:
    add(rec(rid, 'municipal', 'district', d, L(name + ' Complaints', gu + ' ફરિયાદ', hi + ' शिकायत'), name, src, phones=phones, emails=emails, portal=portal))

# ---------- talukas ----------
T = lambda tid, en, gu, hi, kind='rural': (tid, L(en, gu, hi), kind)
TALUKAS = {
    'gj-vadodara': [T('vmc-urban', 'Vadodara City (VMC)', 'વડોદરા શહેર (VMC)', 'वडोदरा शहर (VMC)', 'urban'), T('vadodara-rural', 'Vadodara Rural', 'વડોદરા ગ્રામ્ય', 'वडोदरा ग्रामीण'),
                    T('karjan', 'Karjan', 'કરજણ', 'करजण'), T('dabhoi', 'Dabhoi', 'ડભોઇ', 'डभोई'), T('vaghodia', 'Vaghodia', 'વાઘોડિયા', 'वाघोडिया'), T('padra', 'Padra', 'પાદરા', 'पादरा'),
                    T('savli', 'Savli', 'સાવલી', 'सावली'), T('sinor', 'Sinor', 'શિનોર', 'शिनोर'), T('desar', 'Desar', 'દેસર', 'देसर')],
    'gj-surat': [T('smc-urban', 'Surat City (SMC)', 'સુરત શહેર (SMC)', 'सूरत शहर (SMC)', 'urban')]
                + [T(i, n, g, gu_to_hi(g), 'urban') for i, n, g in [('majura', 'Majura', 'મજુરા'), ('udhna', 'Udhna', 'ઉધના'), ('katargam', 'Katargam', 'કતારગામ'), ('puna', 'Puna', 'પુણા'), ('adajan', 'Adajan', 'અડાજણ'), ('abrama', 'Abrama', 'અબ્રામા')]]
                + [T(i, n, g, gu_to_hi(g)) for i, n, g in [('choryasi', 'Choryasi', 'ચોર્યાસી'), ('olpad', 'Olpad', 'ઓલપાડ'), ('mangrol-sur', 'Mangrol', 'માંગરોળ'), ('umarpada', 'Umarpada', 'ઉમરપાડા'), ('mandvi-sur', 'Mandvi', 'માંડવી'),
                                                              ('bardoli', 'Bardoli', 'બારડોલી'), ('mahuva-sur', 'Mahuva', 'મહુવા'), ('kamrej', 'Kamrej', 'કામરેજ'), ('palsana', 'Palsana', 'પલસાણા'), ('ambika', 'Ambika', 'અંબિકા'), ('areth', 'Areth', 'અરેઠ')]],
    'gj-rajkot': [T('raj-city', 'Rajkot City (RMC)', 'રાજકોટ શહેર (RMC)', 'राजकोट शहर (RMC)', 'urban')]
                 + [T(i, n, g, gu_to_hi(g)) for i, n, g in [('rajkot-rural', 'Rajkot Rural', 'રાજકોટ ગ્રામ્ય'), ('dhoraji', 'Dhoraji', 'ધોરાજી'), ('gondal', 'Gondal', 'ગોંડલ'), ('jasdan', 'Jasdan', 'જસદણ'), ('jetpur', 'Jetpur', 'જેતપુર'),
                                                               ('jamkandorna', 'Jamkandorna', 'જામકંડોરણા'), ('kotda-sangani', 'Kotda Sangani', 'કોટડા સાંગાણી'), ('lodhika', 'Lodhika', 'લોધિકા'), ('upleta', 'Upleta', 'ઉપલેટા'), ('vinchhiya', 'Vinchhiya', 'વિંછીયા'), ('paddhari', 'Paddhari', 'પડધરી')]],
    'gj-gandhinagar': [T(i, n, g, gu_to_hi(g)) for i, n, g in [('gandhinagar-rural', 'Gandhinagar', 'ગાંધીનગર'), ('dehgam', 'Dehgam', 'દહેગામ'), ('mansa', 'Mansa', 'માણસા'), ('kalol-gnr', 'Kalol', 'કલોલ')]],
    'gj-vav-tharad': [T(i, n, g, gu_to_hi(g)) for i, n, g in [('vav', 'Vav', 'વાવ'), ('tharad', 'Tharad', 'થરાદ'), ('suigam', 'Suigam', 'સુઇગામ'), ('bhabhar', 'Bhabhar', 'ભાભર'), ('deodar', 'Deodar', 'દિયોદર'), ('lakhni', 'Lakhni', 'લાખણી'), ('rah', 'Rah', 'રાહ'), ('dharnidhar', 'Dharnidhar', 'ધરણીધર')]],
    'gj-ahmedabad': [T('detroj', 'Detroj-Rampura', 'દેત્રોજ-રામપુરા', 'देत्रोज-रामपुरा'), T('mandal', 'Mandal', 'માંડલ', 'मांडल'), T('bavla', 'Bavla', 'બાવળા', 'बावळा'), T('dholera', 'Dholera', 'ધોલેરા', 'धोलेरा')],
}

# ---------- PINs (official STD & PIN pages) ----------
PIN_PAGES = {
    'https://panchmahals.nic.in/std-pin-codes/': ('gj-panchmahal', {'389001': 'godhra', '389330': 'kalol-pan', '389350': 'halol', '389365': 'ghoghamba', '389390': 'jambughoda', '389210': 'shahera', '389115': 'morva-hadaf'}),
    'https://ahmedabad.nic.in/std-pin-codes/': ('gj-ahmedabad', {'380001': 'amc-urban', '382460': 'dhandhuka', '382110': 'sanand', '382150': 'viramgam', '382140': 'detroj', '382130': 'mandal', '382455': 'dholera', '382415': 'daskroi'}),
    'https://vadodara.nic.in/std-pin-codes/': ('gj-vadodara', {'390001': 'vmc-urban', '391770': 'savli', '391110': 'dabhoi', '391240': 'karjan', '391115': 'sinor', '391440': 'padra', '391760': 'vaghodia', '391774': 'desar'}),
    'https://surat.nic.in/std-pin-codes/': ('gj-surat', {'394510': 'choryasi', '394540': 'olpad', '394185': 'kamrej', '394410': 'mangrol-sur', '394160': 'mandvi-sur', '394445': 'umarpada', '394601': 'bardoli', '394250': 'mahuva-sur', '394315': 'palsana', '395009': 'adajan', '395004': 'katargam', '395006': 'puna', '395001': 'majura', '394210': 'udhna'}),
    'https://rajkot.nic.in/std-pin-codes/': ('gj-rajkot', {'360001': 'raj-city', '360311': 'gondal', '360050': 'jasdan', '360410': 'dhoraji', '360035': 'lodhika', '360030': 'kotda-sangani', '360055': 'vinchhiya', '360110': 'paddhari', '360370': 'jetpur', '360490': 'upleta', '360405': 'jamkandorna'}),
}
pins = load('pincode-index.json')
for url, (d, mapping) in PIN_PAGES.items():
    _, page = parse(url)
    listed = set(re.findall(r'\b\d{6}\b', ' '.join(c for t in page.tables for r in t for c in r)))
    for pin, tid in mapping.items():
        assert pin in listed, (url, pin)
        pins[pin] = {'districtId': d, 'talukaId': tid, 'verificationStatus': 'verified'}
        SOURCES['pin:' + pin] = url
# GPCB's own East office address carries this PIN (audit decision 2).
pins['382415']['verificationStatus'] = 'needs_review'  # district page says Daskroi; it may serve Odhav (city)
pins['382445'] = {'districtId': 'gj-ahmedabad', 'talukaId': 'ahd-east', 'verificationStatus': 'verified'}
SOURCES['pin:382445'] = 'https://gpcb.gujarat.gov.in/Home/RegionalOfficeContactUs'

# ---------- write district files ----------
meta = load('meta.json')
ALL = ['gj-panchmahal', 'gj-ahmedabad', 'gj-vadodara', 'gj-surat', 'gj-rajkot', 'gj-gandhinagar', 'gj-vav-tharad']
used_villages = set()
for d in ALL:
    data = load(f'districts/{d}.json')
    have = {t['id'] for t in data['talukas']}
    for tid, name, kind in TALUKAS.get(d, []):
        if tid not in have:
            data['talukas'].append({'id': tid, 'name': name, 'type': kind, 'pincodes': [], 'villagesOrWards': []})
    for t in data['talukas']:
        t['pincodes'] = sorted(p for p, e in pins.items() if e['districtId'] == d and e['talukaId'] == t['id'])
        rows_ = VILLAGES.get(t['id'])
        if not rows_:
            continue
        used_villages.add(t['id'])
        old = {v['name']['en'].lower(): v for v in t['villagesOrWards']}
        out, seen = [], set()
        for en, gu, hi, status in rows_:
            key = re.sub(r'\s', '', en.lower())
            if key in seen:
                continue
            seen.add(key)
            prior = old.get(en.lower())
            if prior and gu == en:
                gu, hi = prior['name']['gu'], prior['name']['hi']
            vid = prior['id'] if prior else f"{t['id']}-v-{slug(en) or len(out)}"
            n = 2
            while any(v['id'] == vid for v in out):
                vid = f"{t['id']}-v-{slug(en)}-{n}"
                n += 1
            out.append({'id': vid, 'name': {'gu': gu, 'en': en, 'hi': hi}, 'type': 'village', 'pincode': None, 'verificationStatus': status})
        # Keep the earlier hand-carried localities that the official list does not name.
        names = {v['name']['en'].lower() for v in out}
        out += [v for k, v in old.items() if k not in names and v['type'] != 'village']
        t['villagesOrWards'] = out
    ids = {a['id'] for a in data['authorities']}
    for r in new.get(d, []):
        if r['id'] in ids:
            r['id'] += '-2'
        ids.add(r['id'])
        data['authorities'].append(r)
    save(f'districts/{d}.json', data)
    m = next(x for x in meta['districts'] if x['id'] == d)
    m['hasAuthorities'] = bool(data['authorities'])
print('village lists with no taluka:', set(VILLAGES) - used_villages)
save('pincode-index.json', pins)
save('meta.json', meta)
json.dump({'villages': VSOURCE, 'pins': SOURCES}, io.open(os.path.join(WEB, 'sources.json'), 'w', encoding='utf-8'))
