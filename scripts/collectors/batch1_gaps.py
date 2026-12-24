"""Fills Batch 1 gaps found later: Rajkot gram panchayat lists. Run: python -I batch1_gaps.py <repo>

Only adds to talukas that have no village list; officers are left as they are.
"""
import io, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
from engine import village_columns  # noqa: E402

# taluka id: District Panchayat path
RAJKOT = {'rajkot-rural': 'rajkot', 'dhoraji': 'dhoraji', 'gondal': 'gondal', 'jasdan': 'jasdad', 'jetpur': 'jetpur',
          'jamkandorna': 'jamkandorna', 'kotda-sangani': 'kotdasangdi', 'lodhika': 'lodhika', 'upleta': 'upleta',
          'vinchhiya': 'Vinchhiya', 'paddhari': 'paddhari'}

data = C.load('districts/gj-rajkot.json')
for taluka in data['talukas']:
    path = RAJKOT.get(taluka['id'])
    if not path or taluka['villagesOrWards']:
        continue
    url = f'https://rajkotdp.gujarat.gov.in/gu/taluka/{path}/gram-panchayat'
    _, page = C.parse(url)
    for table in page.tables:
        cols = village_columns(table[0]) if len(table) >= 8 else []
        for row in table[1:]:
            if cols and len(row) > cols[0]:
                name = row[cols[0]].strip()
                if re.search('[\u0a80-\u0aff]', name) and len(name) < 40 and not re.search('[,:૦-૯]', name):
                    C.add_village(taluka['id'], url, gu=name)
    seen = set()
    for en, gu, hi, status in C.VILLAGES.get(taluka['id'], []):
        key = re.sub(r'\s', '', en.lower())
        if key not in seen:
            seen.add(key)
            vid = f"{taluka['id']}-v-{C.slug(en) or len(seen)}"
            taluka['villagesOrWards'].append({'id': vid, 'name': {'gu': gu, 'en': en, 'hi': hi}, 'type': 'village',
                                              'pincode': None, 'verificationStatus': status})
C.save('districts/gj-rajkot.json', data)
json.dump({'villages': C.VSOURCE, 'pins': {}}, io.open(os.path.join(C.WEB, 'sources-batch1-gaps.json'), 'w', encoding='utf-8'))
print({t['id']: len(t['villagesOrWards']) for t in data['talukas']})
