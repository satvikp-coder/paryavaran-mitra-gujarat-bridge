"""Helpers shared by the collectors. Import after putting this folder on sys.path."""
import io, json, os, re, subprocess, sys, unicodedata

from web import parse, download, safe_url, WEB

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
                if inherent and inherent[-1] == len(out) - 1:
                    out[-1] = SIGN[c]; inherent.pop()
                else:
                    out.append(SIGN[c])
            elif c == '્':
                if inherent and inherent[-1] == len(out) - 1:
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


def pdf_text(url, name, mode='-layout'):
    pdf = os.path.join(WEB, 'pdf', name + '.pdf')
    if not os.path.exists(pdf):
        os.makedirs(os.path.dirname(pdf), exist_ok=True)
        download(url, pdf, '90').check_returncode()
    assert open(pdf, 'rb').read(4) == b'%PDF', url
    return subprocess.run(['pdftotext', mode, '-enc', 'UTF-8', pdf, '-'], capture_output=True, check=True).stdout.decode('utf-8')


def pdf_links(url):
    _, page = parse(url)
    return [safe_url(h, url) for h, _t in page.links if h.endswith('.pdf')]


VILLAGES, VSOURCE = {}, {}


def add_village(tid, src, en=None, gu=None):
    if en:
        en = title(en)
    if gu:
        gu = re.sub(r'(?<=[\u0A85-\u0ACD])૫|૫(?=[\u0A85-\u0ACD])', 'પ', clean(gu))  # digit 5 typed for PA
    if gu:
        gu = re.sub(r'\s*\(?પં\.\s*સ\.?\)?$', '', gu)  # "taluka panchayat" suffix, not part of the name
    if re.search('નગરપાલ', gu or '') or re.search(r'\(M\)$', en or ''):
        return  # a municipality, not a village
    if (en or '').lower() in ('total', 'kul') or gu in ('કુલ', 'ટોટલ'):
        return  # summary row of the source table
    if (en or '').lower() in ('mobail', 'mobile', 'name(eng.)', 'name') or gu in ('મોબાઇલ', 'મોબાઈલ'):
        return  # column header caught as a row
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


# ---------- authorities ----------
SOURCES = {}


def phone_list(*raw):
    out = []
    for p in raw:
        p = clean((p or '').translate(GU_DIGITS).replace('(', '').replace(')', ' '))
        p = re.sub(r'\s*-\s*', '-', p)
        p = re.sub(r'^\+?91[- ](?=\d{2,3}-?\d{6})', '0', p)
        p = p.replace('ઓફિસ', '').strip()
        digits = re.sub(r'\D', '', p)
        # Letters inside a number (ર typed for 2) make it unusable; drop it rather than interpret it.
        if re.fullmatch(r'[\d +-]+', p) and 10 <= len(digits) <= 11 and p not in out:
            out.append(p)
    return out


def misspelt_domain(email):
    """A typo on the source page could deliver a citizen's letter to a stranger; drop, never correct."""
    domain = email.split('@')[-1].lower()
    return domain in ('gmai.com', 'gujarat.govt.in') or (bool(re.fullmatch(r'gu[a-z]*\.gov\.in', domain)) and domain not in ('gujarat.gov.in', 'guj.gov.in'))


def mail(*raw):
    out = []
    for e in raw:
        e = (e or '').replace('[at]', '@').replace('[dot]', '.').replace('[hyphen]', '-').strip().strip('.,')
        e = e[:1].lower() + e[1:]
        if re.fullmatch(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', e) and e not in out and not misspelt_domain(e):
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


# Three letters of the slug, except where two districts would share them.
CODES = {'gj-bhavnagar': 'bhv', 'gj-surendranagar': 'snr'}


def district_code(district):
    return CODES.get(district, district[3:6])


def officer(dept, district, tid, tname, source, phones, emails, address=None, status='verified'):
    names = {'mamlatdar': ('Mamlatdar', 'મામલતદાર', 'मामलतदार', 'mam'), 'sdm': ('Prant Officer & SDM', 'પ્રાંત અધિકારી અને SDM', 'प्रांत अधिकारी एवं SDM', 'sdm'),
             'tdo': ('Taluka Development Officer (TDO)', 'તાલુકા વિકાસ અધિકારી (TDO)', 'तालुका विकास अधिकारी (TDO)', 'tdo')}
    en, gu, hi, pre = names[dept]
    office = {'mamlatdar': f'Mamlatdar Office, {tname}', 'sdm': f'Prant Office, {tname}', 'tdo': f'Taluka Panchayat, {tname}'}[dept]
    code = district_code(district)
    return rec(f'{code}-{pre}-{tid}', dept, 'taluka', district, L(f'{en}, {tname}', f'{gu}, {tname}', f'{hi}, {tname}'),
               office, source, taluka=tid, phones=phones, emails=emails, address=address, status=status)


def head(dept, district, dname, source, phones, emails, address=None, portal=None, status='verified'):
    names = {'collector': ('District Collector', 'જિલ્લા કલેક્ટર', 'ज़िला कलेक्टर', 'Collector Office'),
             'ddo': ('District Development Officer (DDO)', 'જિલ્લા વિકાસ અધિકારી (DDO)', 'ज़िला विकास अधिकारी (DDO)', 'District Panchayat')}
    en, gu, hi, office = names[dept]
    code = district_code(district)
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


