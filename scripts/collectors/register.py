"""Add Batch 2 sources to the registry in dataIntegrity.test.ts. Run after batch2.py and verify.py.

Run: python -I register.py <repo> <batch2|batch3>. Only sources not yet listed are added, so a changed value on a
known page still fails the test and needs a human look.
"""
import io, json, os, sys

repo, batch = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
path = os.path.join(repo, 'src', 'utils', 'dataIntegrity.test.ts')


def load(p):
    return json.load(io.open(p, encoding='utf-8'))


text = io.open(path, encoding='utf-8').read().replace('\r\n', '\n')
meta = load(os.path.join(repo, 'public', 'data', 'meta.json'))
src = load(os.path.join(here, '.cache', f'sources-{batch}.json'))


def append(start, lines):
    global text
    i = text.index('\n};', text.index(start))
    if lines:
        text = text[:i] + '\n' + '\n'.join(lines) + text[i:]


contacts = {}
for d in meta['districts']:
    for a in load(os.path.join(repo, 'public', 'data', d['dataFile']))['authorities']:
        url = a.get('sourceRef', '')
        if not url.startswith('https://') or f'"{url}": {{' in text:
            continue
        c = contacts.setdefault(url, {'phones': [], 'emails': [], 'addresses': [], 'urls': []})
        for key, values in [('phones', a['phones']), ('emails', a['emails']), ('addresses', [a['address']] if a['address'] else []),
                            ('urls', [a['portalUrl']] if a.get('portalUrl') else [])]:
            c[key] += [v for v in values if v not in c[key]]
append('const SOURCED: Record', [f'  {json.dumps(u)}: {json.dumps(c, ensure_ascii=False)},' for u, c in sorted(contacts.items())])

pins, lists = {}, {}
for pin, url in src['pins'].items():
    if f'"{url}": ["3' not in text:
        pins.setdefault(url, []).append(pin)
append('const SOURCED_PINS', [f'  {json.dumps(u)}: {json.dumps(sorted(p))},' for u, p in sorted(pins.items())])
for tid, url in src['villages'].items():
    if f'"{url}": [' not in text:
        lists.setdefault(url, []).append(tid)
append('const SOURCED_VILLAGE_LISTS', [f'  {json.dumps(u)}: {json.dumps(sorted(t))},' for u, t in sorted(lists.items())])

i = text.index('const SOURCED_PORTALS = [')
j = text.index('];', i)
new = [d['portalUrl'] for d in meta['districts'] if d.get('portalStatus') == 'verified' and f'"{d["portalUrl"]}"' not in text[i:j]]
text = text[:j] + ''.join(f', {json.dumps(u)}' for u in new) + text[j:]
io.open(path, 'w', encoding='utf-8', newline='\n').write(text)
print(len(contacts), 'contact sources,', len(pins), 'PIN pages,', len(lists), 'village lists,', len(new), 'portals added')
