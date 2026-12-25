/**
 * Applies volunteer-verified rows from the NGO's Google Sheet to /public/data.
 *   npm run sync:sheets -- path/to/export.csv [--dry-run]
 *   SHEET_CSV_URL="https://docs.google.com/spreadsheets/d/.../pub?output=csv" npm run sync:sheets
 * Columns: record_id, field, value, source_url, verified_by, verified_on
 * verified_by is a volunteer code (e.g. PM-07), never a name: it is not logged, but the sheet is shared.
 * Every value must be printed on its source page. One bad row stops the whole run.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { phoneShape } from './audit-data';

const PHONE = /^[+0-9][0-9 ()+-]*$/;

const FIELDS = ['phones', 'emails', 'address', 'verificationStatus'] as const;
// .gipl.in is a vendor's hosting domain, so it cannot confirm a contact on its own.
const OFFICIAL = /\.(gov|nic)\.in$/;

export interface SheetRow {
  record_id: string;
  field: string;
  value: string;
  source_url: string;
  verified_by: string;
  verified_on: string;
}

export function parseCsv(text: string): SheetRow[] {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i += 1) {
    const c = source[i];
    if (quoted) {
      if (c === '"' && source[i + 1] === '"') { cell += '"'; i += 1; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { rows[rows.length - 1].push(cell); cell = ''; }
    else if (c === '\n') { rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows[rows.length - 1].push(cell);
  const [header, ...body] = rows.filter((r) => r.some((v) => v.trim()));
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase());
  for (const need of ['record_id', 'field', 'value', 'source_url', 'verified_by', 'verified_on']) {
    if (!keys.includes(need)) throw new Error(`The sheet has no "${need}" column`);
  }
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])) as unknown as SheetRow);
}

const squash = (s: string) => s.toLowerCase().replace(/[\s,.|]+/g, ' ').trim();

function plainPath(url: URL): boolean {
  try {
    const path = decodeURIComponent(url.pathname);
    return /^[\p{L}\p{M}\p{N}/_.~-]*$/u.test(path) && !/\/search(\/|$)/i.test(path);
  } catch {
    return false;
  }
}

/** Whether the address itself carries the value, so a "not found" page could echo it back. */
function echoes(source: string, value: string): boolean {
  const bare = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
  try {
    const address = decodeURIComponent(new URL(source).href);
    // Phone numbers are compared digit by digit, however the address separates them.
    const digits = /^[+0-9 ()-]+$/.test(value) ? value.replace(/\D/g, '') : '';
    if (digits && address.replace(/\D/g, '').includes(digits)) return true;
    return bare(value) !== '' && bare(address).includes(bare(value));
  } catch {
    return true;
  }
}

/** Why a row cannot be applied, or null. */
export function rowError(row: SheetRow, today = new Date().toISOString().slice(0, 10)): string | null {
  if (Object.values(row).some((v) => /[\p{Cc}\p{Cf}\u2028\u2029]/u.test(v.replace(/[\u200c\u200d]/g, '')))) return 'a cell contains a line break or hidden character';
  if (!(FIELDS as readonly string[]).includes(row.field)) return `unknown field "${row.field}"`;
  if (!/^[A-Z]{1,4}-?\d{1,4}$/.test(row.verified_by)) return 'verified_by must be a volunteer code such as PM-07, not a name';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.verified_on) || row.verified_on > today) return 'verified_on must be a past YYYY-MM-DD';
  let url: URL;
  try { url = new URL(row.source_url); } catch { return 'source_url is not a URL'; }
  if (url.protocol !== 'https:' || !OFFICIAL.test(url.hostname)) return 'source_url must be an official https page';
  // Search pages echo whatever the address asks for, which would "confirm" any value.
  if (url.href !== row.source_url || url.username) return 'source_url must be copied exactly from the address bar';
  // Only plain path characters, so an address cannot spell out "[at]", "&nbsp;" or similar.
  if (!plainPath(url)) return 'source_url has unusual characters or is a search page';
  if (url.search || url.hash) return 'source_url must not contain "?" or "#"';
  if (row.field !== 'verificationStatus' && echoes(row.source_url, row.value)) return 'source_url must not contain the value itself';
  if (row.field === 'phones' && (!PHONE.test(row.value) || !phoneShape(row.value))) return `"${row.value}" is not a complete phone number`;
  if (row.field === 'emails' && !/^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(row.value)) return `"${row.value}" is not an email address`;
  if (row.field === 'address' && (squash(row.value).length < 10 || !/\p{L}/u.test(row.value))) return 'address is too short';
  if (row.field === 'verificationStatus' && !['verified', 'needs_review'].includes(row.value)) return 'status must be verified or needs_review';
  return null;
}

/** Whether an official page really prints a phone number, email or address. */
export function printedOn(page: string, field: string, value: string): boolean {
  const text = page
    .replace(/<(script|style)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, ' ')
    .replace(/<a\b[^>]*href=["']tel:[^>]*>/gi, ' tel ')
    // A separator no number pattern crosses, so two elements cannot make one number.
    .replace(/<[^>]*>/g, ' | ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .toLowerCase();
  const wanted = value.toLowerCase();
  if (field === 'phones') {
    // Whole numbers only: a shorter number must not match inside a longer one.
    const bare = wanted.replace(/\D/g, '');
    if (!bare) return false;
    const digits = bare.split('').join('[ ()-]*');
    // 3-5 digit helplines also match years and counts, so a phone label must be next to them.
    const word = '(?<![\\p{L}\\p{M}])(?:phone|tel|helpline|toll[ -]?free|call|dial|ફોન|हेल्पलाइन|फोन)(?![\\p{L}\\p{M}])';
    const label = bare.length <= 5 ? `${word}(?: ?(?:number|no|નંબર|नंबर)(?![\\p{L}\\p{M}]))?[ .:|()–-]{0,12}` : '';
    return new RegExp(`${label}(?<!\\d)${digits}(?!\\d)`, 'u').test(text);
  }
  if (field === 'emails') {
    const plain = text.replace(/\s*[[({]\s*at\s*[\])}]\s*/g, '@').replace(/\s*[[({]\s*dot\s*[\])}]\s*/g, '.');
    return (plain.match(/[a-z0-9._+-]+@[a-z0-9.-]+[a-z0-9]/g) ?? ([] as string[])).includes(wanted);
  }
  const address = squash(wanted);
  return address.length >= 10 && ` ${squash(text)} `.includes(` ${address} `);
}

/** Official pages only, no redirects, at most 5 MB. */
async function fetchPage(url: string): Promise<string> {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30_000) });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 5_000_000) throw new Error('page is larger than 5 MB');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** Stops the run unless each row's value is on its source page. */
export async function confirmSources(rows: SheetRow[], root: string, load = fetchPage): Promise<void> {
  const data = join(root, 'public/data');
  const meta = read(join(data, 'meta.json'));
  const records = new Map<string, any>(
    ['authorities-state.json', ...meta.districts.map((d: { dataFile: string }) => d.dataFile)]
      .flatMap((f) => read(join(data, f)).authorities)
      .map((a: { id: string }) => [a.id, a])
  );
  const pages = new Map<string, string>();
  const problems: string[] = [];
  for (const [i, row] of rows.entries()) {
    const invalid = rowError(row) ?? (records.has(row.record_id) ? null : `no record "${row.record_id}"`);
    if (invalid) { problems.push(`row ${i + 2}: ${invalid}`); continue; }
    try {
      if (!pages.has(row.source_url)) pages.set(row.source_url, await load(row.source_url));
      const page = pages.get(row.source_url)!;
      const record = records.get(row.record_id);
      // A status row has no value of its own, so the page must show a contact the record already has.
      // The record's contacts once this sheet is applied: replaced fields come from the sheet.
      const sheet = rows.filter((r) => r.record_id === row.record_id && (r.field === 'phones' || r.field === 'emails'));
      const kept: [string, string][] = (['phones', 'emails'] as const)
        .filter((field) => !sheet.some((r) => r.field === field))
        .flatMap((field) => record[field].map((v: string): [string, string] => [field, v]));
      const final: [string, string][] = [...kept, ...sheet.map((r): [string, string] => [r.field, r.value])];
      const shows = ([field, value]: [string, string]) => !echoes(row.source_url, value) && printedOn(page, field, value);
      const found = row.field === 'verificationStatus'
        ? row.value !== 'verified' || (final.some(shows) && kept.every(shows))
        : printedOn(page, row.field, row.value);
      if (!found) problems.push(`row ${i + 2}: the source page does not print this ${row.field === 'verificationStatus' ? "record's contacts" : row.field}`);
    } catch (error) {
      problems.push(`row ${i + 2}: could not read the source page (${(error as Error).message})`);
    }
  }
  if (problems.length) throw new Error(problems.join('\n'));
}

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const write = (path: string, value: unknown) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

/** Rows for one record and contact field replace that field's list. */
export function applyRows(rows: SheetRow[], root: string, dryRun = false): string[] {
  const data = join(root, 'public/data');
  const registryPath = join(root, 'src/utils/volunteerSources.json');
  const meta = read(join(data, 'meta.json'));
  const registry = read(registryPath);
  const files = [join(data, 'authorities-state.json'), ...meta.districts.map((d: { dataFile: string }) => join(data, d.dataFile))];
  const loaded = new Map<string, any>(files.map((f) => [f, read(f)]));
  const records = new Map<string, { file: string; record: any }>();
  for (const [file, content] of loaded) for (const record of content.authorities) records.set(record.id, { file, record });

  const problems = rows.flatMap((row, i) => {
    const problem = rowError(row) ?? (records.has(row.record_id) ? null : `no record "${row.record_id}"`);
    return problem ? [`row ${i + 2}: ${problem}`] : [];
  });
  if (problems.length) throw new Error(problems.join('\n'));

  const known = JSON.stringify([registry, ...loaded.values()]);
  const changed = new Set<string>();
  const log: string[] = [];
  const replaced = new Set<string>();
  for (const row of rows) {
    const { file, record } = records.get(row.record_id)!;
    if (row.field === 'phones' || row.field === 'emails') {
      const key = `${row.record_id} ${row.field}`;
      if (!replaced.has(key)) { record[row.field] = []; replaced.add(key); }
      record[row.field].push(row.value);
    } else {
      record[row.field] = row.value;
    }
    // A "needs_review" row confirms nothing, so it leaves the recorded source alone.
    const confirms = !(row.field === 'verificationStatus' && row.value !== 'verified');
    const entry = confirms ? (registry[row.record_id] ??= { values: [], sourceUrl: row.source_url }) : { values: [] as string[] };
    if (confirms) entry.sourceUrl = row.source_url;
    if (row.field !== 'verificationStatus' && !entry.values.includes(row.value)) entry.values.push(row.value);
    // The old "please confirm" note no longer applies once a volunteer has verified the record.
    if (row.field === 'verificationStatus' && row.value === 'verified') delete record.verificationNote;
    record.lastVerifiedDate = row.verified_on;
    changed.add(file);
    const marker = known.includes(JSON.stringify(row.source_url)) ? '' : 'NEW SOURCE, please open it: ';
    log.push(`${marker}${row.record_id} ${row.field} = ${row.value} (${row.source_url})`);
  }

  const all = [...loaded.values()].flatMap((c) => c.authorities);
  meta.directoryStats = {
    verified: all.filter((a) => a.verificationStatus === 'verified').length,
    needsReview: all.filter((a) => a.verificationStatus === 'needs_review').length,
  };
  // A new sync time makes browsers and the service worker fetch the data again.
  meta.lastSyncedAt = new Date().toISOString();
  if (!dryRun && log.length) {
    for (const file of changed) write(file, loaded.get(file));
    write(join(data, 'meta.json'), meta);
    write(registryPath, registry);
  }
  return log;
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  let text: string;
  if (file) {
    text = readFileSync(file, 'utf8');
  } else {
    const url = new URL(process.env.SHEET_CSV_URL ?? '');
    if (url.protocol !== 'https:' || url.hostname !== 'docs.google.com') throw new Error('SHEET_CSV_URL must be a docs.google.com https link');
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`Sheet download failed: HTTP ${response.status}`);
    text = await response.text();
  }
  const rows = parseCsv(text);
  await confirmSources(rows, process.cwd());
  const log = applyRows(rows, process.cwd(), args.includes('--dry-run'));
  console.log(log.join('\n') || 'No rows to apply.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
  });
}
