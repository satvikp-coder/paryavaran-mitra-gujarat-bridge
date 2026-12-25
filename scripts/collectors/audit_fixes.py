"""Verdicts of the statewide audit, applied on top of collector output. Run after any collector:
python -I audit_fixes.py <repo>    (safe to repeat)

Values the official page prints but that cannot be right are withheld, never corrected.
"""
import io, json, os, re, sys

DATA = os.path.join(sys.argv[1], 'public', 'data')
load = lambda p: json.load(io.open(os.path.join(DATA, p), encoding='utf-8'))


def save(p, v):
    io.open(os.path.join(DATA, p), 'w', encoding='utf-8', newline='\n').write(json.dumps(v, ensure_ascii=False, indent=2) + '\n')


SHARED_DISTRICTS = 'A mobile number is left out: the source lists it for officers of two districts.'
SHARED_TALUKAS = 'A phone number is left out: the source lists it for more than one taluka.'
BAD_STD = 'A phone number is left out: its STD code is not the one the district publishes for this taluka.'
# record id: (values to withhold, note)
# Portal pages that have moved (checked live 2026-12-25).
MOVED = {
    "https://arvalli.nic.in/about-district/whos-who/": "https://arvalli.nic.in/whos-who/",
    "https://dangs.nic.in/about-district/whos-who/": "https://dangs.nic.in/whos-who/",
    "https://devbhumidwarka.nic.in/about-district/whos-who/": "https://devbhumidwarka.nic.in/whos-who/",
    "https://jamnagar.nic.in/about-district/whos-who/": "https://jamnagar.nic.in/whos-who/",
    "https://mahesana.nic.in/about-district/whos-who/": "https://mahesana.nic.in/whos-who/",
    "https://navsari.nic.in/about-district/whos-who/": "https://navsari.nic.in/whos-who/",
    "https://sabarkantha.nic.in/about-district/whos-who/": "https://sabarkantha.nic.in/whos-who/",
    "https://gandhinagar.gujarat.gov.in/showpage.aspx?contentid=63": "https://gandhinagar.gujarat.gov.in/contacts",
    "https://girsomnath.gujarat.gov.in/showpage.aspx?contentid=63": "https://girsomnath.gujarat.gov.in/contacts"
}
# Contacts not confirmed verbatim on a live .gov.in / .nic.in page (checked 2026-12-25).
UNCONFIRMED = {
    "gpcb-ho": "Only 079-23232152 and the chairman mailbox were found on an official .gov.in page.",
    "pan-sp": "These contacts were not found on a .gov.in or .nic.in page.",
    "ahd-amc-ccrs": "155303 is on the official helpline page; the complaint mailbox was not found there.",
}
WITHHOLD = {
    'meh-tdo-becharaji': (['9408608316'], SHARED_DISTRICTS), 'snr-tdo-dasada': (['9408608316'], SHARED_DISTRICTS),
    'sab-tdo-poshina': (['8780058133'], SHARED_DISTRICTS), 'snr-tdo-dhrangadhra': (['8780058133'], SHARED_DISTRICTS),
    'sur-mam-majura': (['0261-2650335'], SHARED_TALUKAS), 'sur-mam-udhna': (['0261-2650335'], SHARED_TALUKAS),
    'sur-sdm-majura': (['0261-2665800'], SHARED_TALUKAS), 'sur-sdm-adajan': (['0261-2665800'], SHARED_TALUKAS),
    'ban-tdo-dantiwada': (['02428278300'], BAD_STD), 'snr-mam-muli': (['02754-233321'], BAD_STD),
    'nav-sdm-chikhli': (['02637233544'], BAD_STD),
    'snr-mam-thangadh': (['02754-220343'], BAD_STD),
    'kut-mam-abdasa': (['02831-22131', 'mam-abdada@gujarat.gov.in'],
                       'The source prints a truncated number and a misspelt mailbox.'),
    'sur-mam-mangrol-sur': (['mam-mangrol@gujarat.gov.in'], 'An email is left out: offices in two districts are listed with the same mailbox.'),
}
# Both offices are listed with one mailbox, so neither can be called confirmed.
SHARED_MAILBOX = 'The source lists one mailbox for two talukas; confirm by phone before relying on it.'
# Gujarati names that arrive as broken Unicode; the English name stands in until someone checks.
BROKEN_GUJARATI = re.compile(r'(^|[\s(\-/.,])[ા-્]|[ા-ૌ][ા-ૌ]|�')

meta = load('meta.json')
counts = {'verified': 0, 'needs_review': 0}
# Removed outright: a mobile nobody official lists could be a private person, and the CPGRAMS numbers
# belong to other desks. validate-data.ts refuses these values if anything puts them back.
REMOVED = {
    'ahd-noise-nodal': (['9825105886', 'acp-da-ahd@gujarat.gov.in'],
                        'No confirmed phone or email for this officer. Dial 112, or deliver your letter to a police station.'),
    'cpgrams': (['011-23386447', '011-23401479'],
                'File on the official portal. No confirmed public helpline number.'),
}


# Sites that stopped answering; the button must not come back on the next run.
DEAD_LINKS = {'https://sppanchmahal.gipl.in/address'}


def strip_removed(a):
    if a.get('portalUrl') in DEAD_LINKS:
        del a['portalUrl']
    values, note = REMOVED.get(a['id'], ([], None))
    if note:
        a['phones'] = [p for p in a['phones'] if p not in values]
        a['emails'] = [m for m in a['emails'] if m not in values]
        a['verificationStatus'], a['verificationNote'] = 'needs_review', note


state = load('authorities-state.json')
before = json.dumps(state, ensure_ascii=False)
for a in state['authorities']:
    if a['id'] in UNCONFIRMED:
        a['verificationStatus'], a['verificationNote'] = 'needs_review', UNCONFIRMED[a['id']]
    strip_removed(a)
    counts[a['verificationStatus']] += 1
if json.dumps(state, ensure_ascii=False) != before:
    save('authorities-state.json', state)
    print('updated authorities-state')
for d in meta['districts']:
    f = load(d['dataFile'])
    before = json.dumps(f, ensure_ascii=False)
    owners = {}
    for a in f['authorities']:
        if a.get('portalUrl') in MOVED:
            a['portalUrl'] = MOVED[a['portalUrl']]
        if a['id'] in UNCONFIRMED:
            a['verificationStatus'], a['verificationNote'] = 'needs_review', UNCONFIRMED[a['id']]
        strip_removed(a)
        values, note = WITHHOLD.get(a['id'], ([], None))
        if any(v in a['phones'] + a['emails'] for v in values):
            a['phones'] = [p for p in a['phones'] if p not in values]
            a['emails'] = [m for m in a['emails'] if m not in values]
            a['verificationNote'] = note
        if a['department'] in ('mamlatdar', 'tdo'):
            for m in a['emails']:
                owners.setdefault(m, []).append(a)
    for shared in owners.values():
        if len({a['talukaId'] for a in shared}) > 1:
            for a in shared:
                a['verificationStatus'] = 'needs_review'
                a['verificationNote'] = SHARED_MAILBOX
    f['authorities'] = [a for a in f['authorities'] if a['phones'] or a['emails'] or a['id'] in REMOVED]
    for t in f['talukas']:
        for v in t['villagesOrWards']:
            if BROKEN_GUJARATI.search(v['name']['gu']):
                v['name']['gu'] = v['name']['hi'] = v['name']['en']
                v['verificationStatus'] = 'needs_review'
    for a in f['authorities']:
        counts[a['verificationStatus']] += 1
    d['hasAuthorities'] = bool(f['authorities'])
    if json.dumps(f, ensure_ascii=False) != before:
        save(d['dataFile'], f)
        print('updated', d['id'])
meta['directoryStats'] = {'verified': counts['verified'], 'needsReview': counts['needs_review']}
save('meta.json', meta)

# Officer titles in Gujarati and Hindi use the Gujarati and Hindi place names.
ACRONYMS = r'\b(GPCB|TDO|DDO|SDM|SP|ACP|RFO|DCF|AMC|VMC|SMC|RMC|JMC|JuMC|SNMC|CCRS|ERSS|SWAGAT|CPGRAMS|NGT|CMO|PCCF|NWRWS)\b'
LATIN = re.compile(r'[A-Za-z]{2,}')
SIDE = {'East': ('પૂર્વ', 'पूर्व'), 'West': ('પશ્ચિમ', 'पश्चिम'), 'South': ('દક્ષિણ', 'दक्षिण'), 'North': ('ઉત્તર', 'उत्तर')}
# Spellings on the source page that differ from the taluka list.
ALIASES = ('Detroj', 'Chorasi')
districts = {d['id']: d['name'] for d in meta['districts']}
for d in meta['districts']:
    f = load(d['dataFile'])
    talukas = {t['id']: t['name'] for t in f['talukas']}
    changed = False
    for a in f['authorities']:
        names = [n for n in (talukas.get(a.get('talukaId')), districts.get(a.get('districtId'))) if n]
        for i, lang in enumerate(('gu', 'hi')):
            s = a['designation'][lang]
            for n in names:
                for en in (n['en'], re.sub(r'\s*\(.*?\)', '', n['en']), re.sub(r'\s+(Rural|City)\b.*', '', n['en'])):
                    if LATIN.search(re.sub(ACRONYMS, '', s)):
                        s = re.sub(rf'(?<![A-Za-z]){re.escape(en)}(?![A-Za-z(])', n[lang], s)
            for en, local in SIDE.items():
                s = s.replace(f'({en})', f'({local[i]})')
            for alias in ALIASES:
                if a.get('talukaId') in talukas:
                    s = s.replace(alias, talukas[a['talukaId']][lang])
            changed |= s != a['designation'][lang]
            a['designation'][lang] = s
    if changed:
        save(d['dataFile'], f)
        print('localised', d['id'])
print(meta['directoryStats'])
