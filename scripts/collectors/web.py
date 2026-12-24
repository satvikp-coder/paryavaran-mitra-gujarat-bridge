"""Fetch official pages into ../web and print links or tables. Run with python -I."""
import hashlib, html, os, re, subprocess, sys
from html.parser import HTMLParser
from urllib.parse import quote, urljoin, urlsplit

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.cache')
os.makedirs(WEB, exist_ok=True)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36'


# Links come from scraped pages, so only HTTPS on government hosts ever reaches curl.
OFFICIAL_SUFFIXES = ('.gov.in', '.nic.in', '.gipl.in')
OFFICIAL_HOSTS = {'www.amccrs.com'}


def safe_url(url, base=''):
    url = quote(urljoin(base, url.strip()), safe=":/?#[]@!$&'()*+,;=%~")
    parts = urlsplit(url)
    host = parts.hostname or ''
    if parts.scheme != 'https' or parts.username or not (host.endswith(OFFICIAL_SUFFIXES) or host in OFFICIAL_HOSTS):
        raise ValueError(f'not an official HTTPS address: {url!r}')
    return url


def download(url, path, timeout='40'):
    return subprocess.run(['curl', '-sS', '-L', '--proto', '=https', '--proto-redir', '=https', '-m', timeout, '-A', UA,
                           '-o', path, '-w', '%{http_code}', '--url', safe_url(url)], capture_output=True, text=True)


def fetch(url):
    path = os.path.join(WEB, hashlib.md5(url.encode()).hexdigest()[:12] + '.html')
    meta = path + '.code'
    if not os.path.exists(meta):
        r = download(url, path)
        open(meta, 'w').write(r.stdout.strip() or '000')
    code = open(meta).read()
    body = open(path, encoding='utf-8', errors='replace').read() if os.path.exists(path) else ''
    return code, body


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.tables, self.text = [], [], []
        self._a = None
        self._skip = 0
        self._stack = []  # open tables
        self._cell = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ('script', 'style'):
            self._skip += 1
        elif tag == 'a':
            self._a = [attrs.get('href') or '', '']
        elif tag == 'table':
            self._stack.append([])
        elif tag == 'tr' and self._stack:
            self._stack[-1].append([])
        elif tag in ('td', 'th') and self._stack and self._stack[-1]:
            self._cell = []
        elif tag == 'br' and self._cell is not None:
            self._cell.append(' / ')

    def handle_endtag(self, tag):
        if tag in ('script', 'style'):
            self._skip -= 1
        elif tag == 'a' and self._a:
            self.links.append((self._a[0], ' '.join(self._a[1].split())))
            self._a = None
        elif tag in ('td', 'th') and self._cell is not None:
            self._stack[-1][-1].append(' '.join(''.join(self._cell).split()))
            self._cell = None
        elif tag == 'table' and self._stack:
            self.tables.append(self._stack.pop())

    def handle_data(self, data):
        if self._skip:
            return
        if self._a:
            self._a[1] += data
        if self._cell is not None:
            self._cell.append(data)
        if data.strip():
            self.text.append(' '.join(data.split()))


def parse(url):
    code, body = fetch(url)
    page = Page()
    page.feed(body)
    return code, page


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    mode, pattern = sys.argv[1], sys.argv[2]
    for url in sys.argv[3:]:
        code, page = parse(url)
        print(f'## {code} {url}')
        rx = re.compile(pattern, re.I)
        if mode == 'links':
            seen = set()
            for href, text in page.links:
                if href not in seen and rx.search(href + ' ' + text):
                    seen.add(href)
                    print(' ', text[:60], '->', href)
        elif mode == 'tables':
            for t in page.tables:
                for row in t:
                    if rx.search(' | '.join(row)):
                        print('  ' + ' | '.join(row))
        elif mode == 'text':
            joined = page.text
            for i, line in enumerate(joined):
                if rx.search(line):
                    print('  ' + ' ¦ '.join(joined[max(0, i - 2): i + 5])[:500])
