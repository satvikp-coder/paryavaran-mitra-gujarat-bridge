/**
 * Applies volunteer-verified rows from the NGO's Google Sheet to /public/data.
 *   npm run sync:sheets -- path/to/export.csv [--dry-run]
 *   SHEET_CSV_URL="https://docs.google.com/spreadsheets/d/.../pub?output=csv" npm run sync:sheets
 * Columns: record_id, field, value, source_url, verified_by, verified_on
 * One bad row stops the whole run, so a half-applied sheet is never committed.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { phoneShape } from './audit-data';

const PHONE = /^[+0-9][0-9 ()+-]*$/;

const FIELDS = ['phones', 'emails', 'address', 'verificationStatus'] as const;
const OFFICIAL = /(\.gov\.in|\.nic\.in|\.gipl\.in)$/;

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

/** Why a row cannot be applied, or null. */
export function rowError(row: SheetRow, today = new Date().toISOString().slice(0, 10)): string | null {
  if (!(FIELDS as readonly string[]).includes(row.field)) return `unknown field "${row.field}"`;
  if (!row.verified_by) return 'verified_by is empty';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.verified_on) || row.verified_on > today) return 'verified_on must be a past YYYY-MM-DD';
  let url: URL;
  try { url = new URL(row.source_url); } catch { return 'source_url is not a URL'; }
  if (url.protocol !== 'https:' || !OFFICIAL.test(url.hostname)) return 'source_url must be an official https page';
  if (row.field === 'phones' && (!PHONE.test(row.value) || !phoneShape(row.value))) return `"${row.value}" is not a complete phone number`;
  if (row.field === 'emails' && !/^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(row.value)) return `"${row.value}" is not an email address`;
  if (row.field === 'address' && row.value.length < 10) return 'address is too short';
  if (row.field === 'verificationStatus' && !['verified', 'needs_review'].includes(row.value)) return 'status must be verified or needs_review';
  return null;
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
    const entry = (registry[row.record_id] ??= { values: [], sourceUrl: row.source_url });
    entry.sourceUrl = row.source_url;
    if (row.field !== 'verificationStatus' && !entry.values.includes(row.value)) entry.values.push(row.value);
    // The old "please confirm" note no longer applies once a volunteer has verified the record.
    if (row.field === 'verificationStatus' && row.value === 'verified') delete record.verificationNote;
    record.lastVerifiedDate = row.verified_on;
    changed.add(file);
    log.push(`${row.record_id} ${row.field} = ${row.value} (${row.verified_by}, ${row.source_url})`);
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
  const log = applyRows(parseCsv(text), process.cwd(), args.includes('--dry-run'));
  console.log(log.join('\n') || 'No rows to apply.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
  });
}
