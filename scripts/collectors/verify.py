"""Every phone and email of a record citing a URL must appear on that page."""
import io, json, re, sys, os, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from web import parse
sys.stdout.reconfigure(encoding='utf-8')
G = str.maketrans('૦૧૨૩૪૫૬૭૮૯', '0123456789')
bad = n = 0
for f in glob.glob(os.path.join(sys.argv[1], 'public/data/districts/*.json')) + [os.path.join(sys.argv[1], 'public/data/authorities-state.json')]:
    for a in json.load(io.open(f, encoding='utf-8'))['authorities']:
        src = a.get('sourceRef', '')
        if not src.startswith('http'):
            continue
        _, pg = parse(src)
        text = ' '.join(pg.text + [c for t in pg.tables for r in t for c in r]).translate(G)
        text = text.replace('[at]', '@').replace('[dot]', '.').replace('[hyphen]', '-').lower()
        digits = re.sub(r'\D', '', text)
        for p in a['phones']:
            n += 1
            d = re.sub(r'\D', '', p).lstrip('0')
            if d not in digits:
                bad += 1; print('MISS phone', a['id'], p, src)
        norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
        if a['address']:
            n += 1
            if norm(a['address']) not in norm(text):
                bad += 1; print('MISS address', a['id'], a['address'], src)
        for e in a['emails']:
            n += 1
            if e.lower() not in text:
                bad += 1; print('MISS email', a['id'], e, src)
print(f'{n} contacts and addresses checked, {bad} not found on their cited page')
