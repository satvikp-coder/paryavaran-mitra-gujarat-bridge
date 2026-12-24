/**
 * Schema and integrity checks for /public/data. Run: npm run validate:data
 * Exit code 1 on any problem.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXPECTED_DISTRICTS = 34;
const EXPECTED_ISSUES = 7;
const SLUG = /^gj-[a-z]+(-[a-z]+)*$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE = /^\+?[0-9][0-9 -]{1,18}$/;
const PLACEHOLDER = /\b(TBD|TODO|FIXME|XXX+)\b|example\.(com|org)/i;
const STATUSES = ['verified', 'needs_review'];
const LOCALIZED_KEYS = new Set([
  'name', 'designation', 'filingWindowNote', 'title', 'shortDesc', 'anonymityAdvice',
  'label', 'waitBadge', 'actionGuidance', 'evidenceChecklist',
]);

function isHttps(value: unknown): boolean {
  try {
    return typeof value === 'string' && new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function isIsoDate(value: unknown): boolean {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value) && time <= Date.now();
}

export function validateData(dataDir: string): string[] {
  const errors: string[] = [];
  const fail = (message: string) => errors.push(message);

  /** Placeholder tokens anywhere, and complete gu/en/hi on every localized object. */
  function walk(node: unknown, path: string, key: string): void {
    if (typeof node === 'string') {
      if (PLACEHOLDER.test(node)) fail(`${path}: placeholder token in "${node}"`);
      return;
    }
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((item, i) => walk(item, `${path}[${i}]`, key));
      return;
    }
    const obj = node as Record<string, unknown>;
    if (LOCALIZED_KEYS.has(key) || 'gu' in obj || 'en' in obj || 'hi' in obj) {
      for (const lang of ['gu', 'en', 'hi']) {
        const text = obj[lang];
        if (typeof text !== 'string' || !text.trim()) fail(`${path}: missing "${lang}" text`);
      }
    }
    for (const [k, v] of Object.entries(obj)) walk(v, `${path}.${k}`, k);
  }

  function read(file: string): any {
    try {
      const data = JSON.parse(readFileSync(join(dataDir, file), 'utf8'));
      walk(data, file, '');
      return data;
    } catch (error) {
      fail(`${file}: ${(error as Error).message}`);
      return null;
    }
  }

  const meta = read('meta.json');
  const state = read('authorities-state.json');
  const issueFile = read('issues.json');
  const pins = read('pincode-index.json');
  if (!meta || !state || !issueFile || !pins) return errors;

  if (!meta.schemaVersion) fail('meta.json: schemaVersion missing');
  if (Number.isNaN(Date.parse(meta.lastSyncedAt))) fail('meta.json: lastSyncedAt is not ISO');
  if (!isHttps(meta.igodPortalUrl)) fail('meta.json: igodPortalUrl must be https');

  const index: any[] = meta.districts ?? [];
  if (index.length !== EXPECTED_DISTRICTS) {
    fail(`meta.json: expected ${EXPECTED_DISTRICTS} districts, found ${index.length}`);
  }
  if (new Set(index.map((d) => d.id)).size !== index.length) fail('meta.json: duplicate district id');

  const talukas = new Map<string, any[]>();
  const authorities: any[] = [...(state.authorities ?? [])];
  const districtIds = new Set<string>(index.map((d) => d.id));

  for (const d of index) {
    const at = `meta.json ${d.id}`;
    if (!SLUG.test(d.id ?? '')) fail(`${at}: id is not a gj-* slug`);
    if (!d.code || !d.hq) fail(`${at}: code and hq are required`);
    if (d.portalUrl !== null && !isHttps(d.portalUrl)) fail(`${at}: portalUrl must be https or null`);
    if (!STATUSES.includes(d.portalStatus)) fail(`${at}: invalid portalStatus`);
    if (d.dataFile !== `districts/${d.id}.json`) fail(`${at}: dataFile must be districts/${d.id}.json`);
    if (!existsSync(join(dataDir, `districts/${d.id}.json`))) {
      fail(`${at}: districts/${d.id}.json does not exist`);
      continue;
    }
    const file = read(`districts/${d.id}.json`);
    if (!file) continue;
    if (file.id !== d.id) fail(`districts/${d.id}.json: id mismatch`);
    if (!Array.isArray(file.talukas) || !Array.isArray(file.authorities)) {
      fail(`districts/${d.id}.json: talukas[] and authorities[] are required`);
      continue;
    }
    talukas.set(d.id, file.talukas);
    if (new Set(file.talukas.map((t: any) => t.id)).size !== file.talukas.length) {
      fail(`districts/${d.id}.json: duplicate taluka id`);
    }
    for (const t of file.talukas) {
      const where = `districts/${d.id}.json ${t.id}`;
      if (!t.id || !t.name || !['rural', 'urban', 'prant'].includes(t.type)) fail(`${where}: bad taluka`);
      if (!Array.isArray(t.villagesOrWards)) fail(`${where}: villagesOrWards[] is required`);
      for (const v of t.villagesOrWards ?? []) {
        if (!v.id || !v.name || !STATUSES.includes(v.verificationStatus)) fail(`${where}: bad village ${v.id}`);
      }
      for (const pin of t.pincodes ?? []) {
        if (!pins[pin]) fail(`${where}: PIN ${pin} missing from pincode-index.json`);
      }
    }
    if (d.hasAuthorities !== file.authorities.length > 0) fail(`${at}: hasAuthorities is wrong`);
    for (const a of file.authorities) {
      if (a.districtId !== d.id) fail(`districts/${d.id}.json ${a.id}: districtId mismatch`);
      authorities.push(a);
    }
  }

  const onDisk = existsSync(join(dataDir, 'districts')) ? readdirSync(join(dataDir, 'districts')) : [];
  for (const file of onDisk) {
    if (!districtIds.has(file.replace(/\.json$/, ''))) fail(`districts/${file}: not listed in meta.json`);
  }

  const seen = new Set<string>();
  for (const a of authorities) {
    const at = `authority ${a.id}`;
    if (!a.id || seen.has(a.id)) fail(`${at}: missing or duplicate id`);
    seen.add(a.id);
    if (!a.designation || !a.officeName || !a.department) fail(`${at}: designation, officeName, department required`);
    if (!STATUSES.includes(a.verificationStatus)) fail(`${at}: invalid verificationStatus`);
    if (!isIsoDate(a.lastVerifiedDate)) fail(`${at}: lastVerifiedDate must be a past YYYY-MM-DD`);
    if (!a.sourceRef) fail(`${at}: sourceRef is required`);
    if (a.address !== null && !String(a.address ?? '').trim()) fail(`${at}: address must be text or null`);
    for (const email of a.emails ?? []) if (!EMAIL.test(email)) fail(`${at}: bad email "${email}"`);
    for (const phone of [...(a.phones ?? []), ...(a.whatsapp ? [a.whatsapp] : [])]) {
      if (!PHONE.test(phone)) fail(`${at}: bad phone "${phone}"`);
    }
    if (a.portalUrl !== undefined && !isHttps(a.portalUrl)) fail(`${at}: portalUrl must be https`);
    if (a.districtId && !districtIds.has(a.districtId)) fail(`${at}: unknown districtId`);
    if (a.talukaId && !talukas.get(a.districtId)?.some((t) => t.id === a.talukaId)) {
      fail(`${at}: unknown talukaId ${a.talukaId}`);
    }
  }

  const stats = {
    verified: authorities.filter((a) => a.verificationStatus === 'verified').length,
    needsReview: authorities.filter((a) => a.verificationStatus === 'needs_review').length,
  };
  if (stats.verified !== meta.directoryStats?.verified || stats.needsReview !== meta.directoryStats?.needsReview) {
    fail(`meta.json: directoryStats should be ${JSON.stringify(stats)}`);
  }

  const issues: any[] = issueFile.issues ?? [];
  if (issues.length !== EXPECTED_ISSUES) fail(`issues.json: expected ${EXPECTED_ISSUES} categories`);
  for (const issue of issues) {
    const at = `issue ${issue.id}`;
    if (!issue.acts?.length || !issue.evidenceChecklist?.length || !issue.anonymityAdvice) {
      fail(`${at}: acts, evidenceChecklist and anonymityAdvice required`);
    }
    if (!Array.isArray(issue.helplines)) fail(`${at}: helplines[] is required`);
    if ((issue.acts ?? []).some((act: string) => /helpline|CCRS/i.test(act))) fail(`${at}: acts[] must hold laws only`);
    if ((issue.tiers ?? []).map((t: any) => t.level).join() !== '1,2,3') fail(`${at}: tiers must be 1,2,3`);
  }

  for (const [pin, entry] of Object.entries<any>(pins)) {
    const at = `pincode-index.json ${pin}`;
    if (!/^\d{6}$/.test(pin)) fail(`${at}: not a 6-digit PIN`);
    if (!STATUSES.includes(entry.verificationStatus)) fail(`${at}: invalid verificationStatus`);
    if (!districtIds.has(entry.districtId)) {
      fail(`${at}: unknown districtId ${entry.districtId}`);
      continue;
    }
    const taluka = talukas.get(entry.districtId)?.find((t) => t.id === entry.talukaId);
    if (!taluka) fail(`${at}: unknown talukaId ${entry.talukaId}`);
    else if (!taluka.pincodes?.includes(pin)) fail(`${at}: taluka ${entry.talukaId} does not list this PIN`);
  }

  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = resolve(process.argv[2] ?? 'public/data');
  const errors = validateData(dir);
  if (errors.length > 0) {
    console.error(errors.join('\n'));
    console.error(`\n${errors.length} data problem(s).`);
    process.exit(1);
  }
  console.log('Data OK: 34 districts, all checks passed.');
}
