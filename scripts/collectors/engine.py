"""Shared district collector. batch2.py and batch3.py hold the per-district configuration."""
import io, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
from common import L, parse, gu_to_hi  # noqa: E402

GPCB = 'https://gpcb.gujarat.gov.in/Home/RegionalOfficeContactUs'


def site(nic):
    return nic if '.' in nic else f'{nic}.nic.in'


def village_columns(header):
    """Columns naming a village or gram panchayat. Some pages type the digit ૫ for the letter પ."""
    out = []
    for i, cell in enumerate(header):
        h = re.sub(r'[\s\u200c\u200d]', '', cell).replace('૫', 'પ')
        if re.search(r'(પં?ચાયત|ગ્રા\.પં\.)(નું|નુ)?નામ|^ગામ(નું|નુ)?નામ', h) and not re.search('સરપંચ|તલાટી|મંત્રી', h):
            out.append(i)
    return out


def run(BATCH, DISTRICTS, TALUKAS, RO, PAGES=None, villages=None, MUNICIPAL=()):
    PAGES = PAGES or {}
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
        row = [part for c in row for part in (c.split(' / ') if email_of(c) else [c])]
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
    SP_RE, SP_NOT = r'(?i)supr?i?tendent of police|superintendent of police|^(district )?s\.?p\.?\b|suptd\.? of police|police superintendent', r'(?i)deputy|\bdy\b|asst|assistant|add'

    for d, (nic, dp, en, gu, hi) in DISTRICTS.items():
        who = PAGES.get(d, {}).get('who', f'https://{site(nic)}/about-district/whos-who/')
        wrows = table_rows(who)
        wrows_ok[d] = bool(wrows)
        code = C.district_code(d)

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
        pages = [f'https://{site(nic)}/taluka/', f'https://{site(nic)}/tehsil/', who]
        for t in TAL[d]:
            found = None
            for url in pages:
                code_, page = parse(url)
                if code_ != '200':
                    continue
                for first_only in (True, False):
                    for r in (row for tb in page.tables for row in tb):
                        head_cells = [c for c in r[:3] if not email_of(c)]
                        if url == who and not any('mamlatdar' in c.lower() for c in head_cells):
                            continue
                        if first_only:
                            head_cells = [c for c in head_cells if not re.fullmatch(r'[\d.\s]*', c)][:1]
                        if any(norm(part) in t['keys'] for c in head_cells for part in c.split('/')) and contact(r)[:2] != ([], []):
                            found = (url, r)
                            break
                    if found:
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
        sdm_pages = [who, f'https://{site(nic)}/subdivision-blocks/']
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
                names = ' '.join(re.sub(r'(?i)[\w-]+\s+road\b', ' ', c) for c in r[:4] if not email_of(c))
                address_match = re.sub(r'(?i)[\w-]+\s+road\b', ' ', address or '')
                names = norm(re.sub(r'(?i)prant|officer|\bsdm\b|dy\.?|coll\w*|deputy|assistant|asst|[()]', ' ', names))
                hits = [t for t in TAL[d] if not t['city'] and any(k in names for k in t['keys'])]
                if not hits:
                    # "Prant Office, Ta. Borsad" style address cells.
                    hits = [t for t in TAL[d] if not t['city'] and address and any(k in norm(address_match.split('Dist')[0]) for k in t['keys'])]
                if hits:
                    t = max(hits, key=lambda x: max(len(k) for k in x['keys'] if k in names) if any(k in names for k in x['keys']) else 0)
                    add(short_address(C.officer('sdm', d, t['id'], t['name'], url, ph, em), address))

        # TDOs from the District Panchayat.
        for t in TAL[d]:
            if t['path']:
                u, ph, em = C.tdo_page(dp, t['path'])
                add(C.officer('tdo', d, t['id'], t['name'], u, ph, em))

    # ---------- Municipal Corporations named with a contact on the district site ----------
    for d, rid, abbr, en, gu, hi, page, phone, email, address in MUNICIPAL:
        add(C.rec(rid, 'municipal', 'district', d,
                  L(f'{en} Municipal Corporation ({abbr}) Complaints', f'{gu} મહાનગરપાલિકા ({abbr}) ફરિયાદ', f'{hi} महानगरपालिका ({abbr}) शिकायत'),
                  f'{en} Municipal Corporation ({abbr})', f'https://{site(DISTRICTS[d][0])}{page}', phones=[phone], emails=[email] if email else [], address=address))

    # ---------- GPCB regional offices that sit inside these districts ----------
    _, page = parse(GPCB)
    blocks = {}
    for tb in page.tables:
        kv = {r[0].strip(' :').lower(): r[1].strip() for r in tb if len(r) > 1}
        for v in email_of(kv.get('email', '') or kv.get('address', '')):
            blocks[v.lower().replace('ro-gpcb-', '').split('@')[0]] = (v, kv)
    for key, d, rid, en, gu, hi, tal in RO:
        if key not in blocks:
            gaps.append(rid)
            continue
        mail_, kv = blocks[key]
        address = kv.get('address', '').split(' ro[')[0].strip().rstrip('.') or None
        r = C.rec(rid, 'gpcb-ro', 'district', d, L(f'GPCB Regional Officer, {en}', f'GPCB પ્રાદેશિક અધિકારી, {gu}', f'GPCB क्षेत्रीय अधिकारी, {hi}'),
                  f'GPCB Regional Office ({en})', GPCB, taluka=tal, phones=phones(kv.get('telephone', '')), emails=C.mail(mail_), address=address)
        add(r)

    # Values the source prints that cannot be right, or that are not an office contact.
    REJECT = {'bot-sdm-botad': ['08249231233'], 'bhv-tdo-mahuva': ['pc32056@gmail.com'],
              'jam-tdo-kalavad': ['dl-prh-jam@gujarat.gov.in', 'dlejamnagar@gmail.com']}
    # One Prant office serving two talukas is named after its own town.
    SHARED_PRANT = {'jam-sdm-jodiya': ('Dhrol', 'ધ્રોલ', 'ध्रोल'), 'jam-sdm-jamjodhpur': ('Lalpur', 'લાલપુર', 'लालपुर')}
    for lst in records.values():
        for r in lst:
            bad = REJECT.get(r['id'], [])
            printed = r['emails'] + [re.sub(r'\D', '', p) for p in r['phones']]
            unmatched = [v for v in bad if v not in printed]
            assert not unmatched, (r['id'], 'reject entry matches nothing', unmatched)
            if any(v in r['phones'] + r['emails'] for v in bad) or any(re.sub(r'\D', '', p) in bad for p in r['phones']):
                r['phones'] = [p for p in r['phones'] if re.sub(r'\D', '', p) not in bad]
                r['emails'] = [m for m in r['emails'] if m not in bad]
                r['verificationNote'] = 'A value is left out: the source prints it in a form that cannot be this office.'
            # STD code printed without its leading zero.
            r['phones'] = ['0' + p if re.match(r'2\d{3}[- ]?\d{6}$', p) else p for p in r['phones']]
            if r['id'] in SHARED_PRANT:
                en_, gu_, hi_ = SHARED_PRANT[r['id']]
                r['officeName'] = f'Prant Office, {en_}'
                r['designation'] = L(f'Prant Officer & SDM, {en_}', f'પ્રાંત અધિકારી અને SDM, {gu_}', f'प्रांत अधिकारी एवं SDM, {hi_}')

    # A mailbox named for a place that two districts share (Maliya, Mangrol) cannot be assigned to either.
    mail_districts = {}
    for f in os.listdir(os.path.join(C.DATA, 'districts')):
        for r in C.load(f'districts/{f}')['authorities']:
            if r['department'] in ('mamlatdar', 'tdo'):
                for m in r['emails']:
                    mail_districts.setdefault(m, set()).add(r['districtId'])
    for d, lst in records.items():
        for r in lst:
            for m in r['emails']:
                if r['department'] in ('mamlatdar', 'tdo'):
                    mail_districts.setdefault(m, set()).add(d)
    AMBIGUOUS = {'mam-maliya@gujarat.gov.in', 'mam-mangrol@gujarat.gov.in'} | {m for m, ds in mail_districts.items() if len(ds) > 1}
    for lst in records.values():
        for r in lst:
            if any(m in AMBIGUOUS for m in r['emails']):
                r['emails'] = [m for m in r['emails'] if m not in AMBIGUOUS]
                r['verificationNote'] = 'An email is left out: offices in two districts are listed with the same mailbox.'

    # A number listed for officers of different talukas cannot be trusted for any of them.
    TALUKA_ROLES = ('mamlatdar', 'sdm', 'tdo')
    holders = {}

    def office_of(r):
        # A Prant office legitimately serves several talukas, so its mailbox identifies it.
        return (r['districtId'], tuple(r['emails']) if r['department'] == 'sdm' and r['emails'] else r['talukaId'])

    for lst in records.values():
        for r in lst:
            if r['department'] in TALUKA_ROLES:
                for p in r['phones']:
                    holders.setdefault(re.sub(r'\D', '', p), set()).add(office_of(r))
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
        if d not in DISTRICTS:
            continue
        u = C.pdf_links(f'https://{site(nic)}/village-panchayat/')[0]
        for line in C.pdf_text(u, nic + '-vp').splitlines():
            m = re.match(pattern, line)
            t = m and taluka_for(d, m[1])
            if t:
                C.add_village(t['id'], u, en=m[2])

    if villages:
        villages(C, taluka_for)  # district-site lists win over the panchayat site

    for d, (nic, dp, *_n) in DISTRICTS.items():
        for t in TAL[d]:
            if not t['path'] or t['id'] in C.VILLAGES:
                continue
            leaves = ('Grampanchayat-Information', 'Grampanchayat', f'{t["path"]}-gram-panchayat', 'Gram-Panchayat', 'Gram-Panchayat-list',
                      f'{t["path"].lower()}-village-list', 'gram-panchayat-information', 'gram-panchayat')
            for leaf in leaves:
                u = f'https://{dp}dp.gujarat.gov.in/gu/taluka/{t["path"]}/{leaf}'
                _, page = parse(u)
                best = []
                for tb in page.tables:
                    if len(tb) < 8:
                        continue
                    cols = village_columns(tb[0])
                    names = [r[i].strip() for i in cols for r in tb[1:]
                             if len(r) > i and re.search('[\u0A80-\u0AFF]', r[i]) and len(r[i].strip()) < 40 and not re.search(r'[,:૦-૯]', r[i])]
                    if len(names) > len(best):
                        best = names
                if best:
                    for n in best:
                        C.add_village(t['id'], u, gu=n)
                    break

    # Kutch: the district page has one table per taluka, in the order of its headings.
    if 'gj-kutch' in DISTRICTS:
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
        url = f'https://{site(nic)}/std-pin-codes/'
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
            m.update(portalUrl=f'https://{site(DISTRICTS[d][0])}/', portalStatus='verified')
        dep = {}
        for a in data['authorities']:
            dep[a['department']] = dep.get(a['department'], 0) + 1
        print(d, 'talukas', len(talukas), 'villages', sum(len(t['villagesOrWards']) for t in talukas), dep,
              'novill', sum(not t['villagesOrWards'] for t in talukas))

    every = C.load('authorities-state.json')['authorities'] + [a for x in meta['districts'] for a in C.load(x['dataFile'])['authorities']]
    meta['directoryStats'] = {k: sum(a['verificationStatus'] == s for a in every) for k, s in (('verified', 'verified'), ('needsReview', 'needs_review'))}
    C.save('meta.json', meta)
    C.save('pincode-index.json', pins)
    json.dump({'villages': C.VSOURCE, 'pins': VPINS}, io.open(os.path.join(C.WEB, f'sources-{BATCH}.json'), 'w', encoding='utf-8'))
    print('stats', meta['directoryStats'], 'pins added', len(VPINS))
    print('gaps', gaps)
