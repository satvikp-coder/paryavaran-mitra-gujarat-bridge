/**
 * Audits every portal link the app shows. Run: npm run check:links
 * Read-only and never fails the build: government sites are often slow or block scripts,
 * so a volunteer should open anything not marked OK in a browser before changing data.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export type LinkStatus = 'OK' | 'Redirect' | 'Timeout/Blocked' | '404/Error';

const DATA = new URL('../public/data/', import.meta.url);
const TIMEOUT_MS = 12_000;
const PARALLEL = 4;

export function classify(status: number): LinkStatus {
  if (status >= 200 && status < 300) return 'OK';
  if (status >= 300 && status < 400) return 'Redirect';
  if (status === 401 || status === 403 || status === 429) return 'Timeout/Blocked';
  return '404/Error';
}

export function collectLinks(value: unknown, found = new Set<string>()): Set<string> {
  if (Array.isArray(value)) for (const item of value) collectLinks(item, found);
  else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if ((key === 'portalUrl' || key === 'officialSubmitUrl') && typeof child === 'string') {
        if (child.startsWith('https://')) found.add(child);
      } else collectLinks(child, found);
    }
  }
  return found;
}

const read = (path: string) => JSON.parse(readFileSync(fileURLToPath(new URL(path, DATA)), 'utf8'));

async function check(url: string): Promise<{ url: string; status: LinkStatus; detail: string }> {
  let detail = '';
  // Several government servers reject HEAD, so anything but a clean answer is retried with GET.
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) });
      await res.body?.cancel();
      const status = classify(res.status);
      detail = status === 'Redirect' ? `${res.status} -> ${res.headers.get('location') ?? '?'}` : String(res.status);
      if (status === 'OK' || status === 'Redirect' || method === 'GET') return { url, status, detail };
    } catch (error) {
      const cause = (error as { cause?: { code?: string } }).cause?.code ?? (error as Error).name;
      if (method === 'GET') return { url, status: 'Timeout/Blocked', detail: cause };
    }
  }
  return { url, status: '404/Error', detail };
}

async function main() {
  const meta = read('meta.json');
  const links = collectLinks([meta, read('authorities-state.json'), ...meta.districts.map((d: { dataFile: string }) => read(d.dataFile))]);
  const queue = [...links].sort();
  const results: Awaited<ReturnType<typeof check>>[] = [];
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let url = queue.shift(); url; url = queue.shift()) results.push(await check(url));
    })
  );
  for (const status of ['404/Error', 'Timeout/Blocked', 'Redirect', 'OK'] as const) {
    const group = results.filter((r) => r.status === status).sort((a, b) => a.url.localeCompare(b.url));
    console.log(`\n${status} (${group.length})`);
    if (status !== 'OK') for (const r of group) console.log(`  ${r.url}  [${r.detail}]`);
  }
  console.log(`\n${results.length} unique links checked.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main();
}
