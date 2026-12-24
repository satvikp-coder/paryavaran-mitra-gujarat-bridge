/**
 * Record-by-record audit of /public/data and the generated letters. Run: npm run audit:data
 * Errors fail the build gate; "review" items are printed for a person to look at.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface AuditResult {
  errors: string[];
  review: string[];
  counts: Record<string, number>;
}

const GU = /[\u0A80-\u0AFF]/;
const DEVANAGARI = /[\u0900-\u0963\u0966-\u097F]/; // danda (U+0964/5) is shared by all Indic scripts
const LATIN = /[A-Za-z]/;
/** A dependent vowel sign or virama with no consonant before it, or two vowel signs in a row. */
const BROKEN_GU = /(^|[\s(\-/.,])[\u0ABE-\u0ACD]|[\u0ABE-\u0ACC][\u0ABE-\u0ACC]|\uFFFD/;
const BROKEN_HI = /(^|[\s(\-/.,])[\u093E-\u094D]|[\u093E-\u094C][\u093E-\u094C]|\uFFFD/;
const PIN = /^3[6-9]\d{4}$/;

/** Landlines are STD code + number = 11 digits; mobiles 10; toll-free 1800; short codes 3-5. */
export function phoneShape(phone: string): 'landline' | 'mobile' | 'tollfree' | 'short' | 'international' | null {
  const digits = phone.replace(/\D/g, '');
  if (phone.trim().startsWith('+')) return digits.length >= 11 && digits.length <= 13 ? 'international' : null;
  if (/^1800/.test(digits)) return digits.length >= 10 && digits.length <= 11 ? 'tollfree' : null;
  if ((digits.length >= 3 && digits.length <= 5) || /^15\d{4}$/.test(digits)) return 'short';
  // "02672-242500-503" style ranges carry extra trailing digits.
  if (/^0\d{2,4}[- ]?\d{5,8}([- /]\d{1,4})?$/.test(phone.trim())) {
    const main = phone.trim().replace(/^(0\d{2,4}[- ]?\d{5,8})[- /]\d{1,4}$/, '$1').replace(/\D/g, '');
    return main.length === 11 ? 'landline' : null;
  }
  return digits.length === 10 && /^[6-9]/.test(digits) ? 'mobile' : null;
}

export function auditData(dataDir: string): AuditResult {
  const errors: string[] = [];
  const review: string[] = [];
  const counts: Record<string, number> = {
    districts: 0, talukas: 0, villages: 0, authorities: 0, phones: 0, emails: 0, addresses: 0, urls: 0, pins: 0, strings: 0,
  };
  const read = (file: string) => JSON.parse(readFileSync(resolve(dataDir, file), 'utf8'));
  const meta = read('meta.json');
  const state = read('authorities-state.json');
  const issues = read('issues.json');
  const pins = read('pincode-index.json');

  /** Script checks on every localized string. */
  const walk = (node: unknown, path: string) => {
    if (typeof node === 'string') {
      counts.strings += 1;
      if (node.includes('\uFFFD') || /\{\{|\}\}|\$\{|\bundefined\b|\bnull\b|\[object/.test(node)) errors.push(`${path}: broken text "${node}"`);
      return;
    }
    if (!node || typeof node !== 'object') return;
    const o = node as Record<string, unknown>;
    if (typeof o.gu === 'string' && typeof o.en === 'string' && typeof o.hi === 'string') {
      if (BROKEN_GU.test(o.gu)) errors.push(`${path}.gu: broken Gujarati "${o.gu}"`);
      if (BROKEN_HI.test(o.hi)) errors.push(`${path}.hi: broken Devanagari "${o.hi}"`);
      // A portal's own button label is quoted as it appears on screen.
      const unquoted = (s: string) => s.replace(/["“][^"”]*["”]/g, '');
      if (DEVANAGARI.test(o.gu)) errors.push(`${path}.gu: Devanagari inside Gujarati "${o.gu}"`);
      if (GU.test(unquoted(o.hi))) errors.push(`${path}.hi: Gujarati inside Hindi "${o.hi}"`);
      if (GU.test(unquoted(o.en)) || DEVANAGARI.test(o.en)) errors.push(`${path}.en: Indic script inside English "${o.en}"`);
    }
    for (const [key, value] of Object.entries(o)) walk(value, `${path}.${key}`);
  };
  walk(meta, 'meta');
  walk(state, 'state');
  walk(issues, 'issues');

  const authorities: any[] = [...state.authorities];
  const villageNames: string[] = [];
  const talukaIds = new Map<string, string>();
  const districtPins = new Map<string, string[]>();
  for (const d of meta.districts) {
    counts.districts += 1;
    const file = read(d.dataFile);
    walk(file, d.id);
    if (d.portalUrl) counts.urls += 1;
    authorities.push(...file.authorities);
    for (const t of file.talukas) {
      counts.talukas += 1;
      if (talukaIds.has(t.id)) errors.push(`taluka id ${t.id} used by ${talukaIds.get(t.id)} and ${d.id}`);
      talukaIds.set(t.id, d.id);
      const seen = new Set<string>();
      for (const v of t.villagesOrWards) {
        counts.villages += 1;
        villageNames.push(v.name.en);
        const key = `${v.name.en}|${v.name.gu}`.toLowerCase().replace(/\s+/g, '');
        const where = `${d.id} ${t.id} village "${v.name.en}"`;
        if (seen.has(key)) errors.push(`${where}: duplicate in the same taluka`);
        seen.add(key);
        if (v.name.en.trim().length < 2 || /[|:;]|\bsr\.?\s*no\b|\btotal\b|panchayat|taluka/i.test(v.name.en)) errors.push(`${where}: not a village name`);
        if (v.verificationStatus === 'verified' && (!GU.test(v.name.gu) || LATIN.test(v.name.gu))) errors.push(`${where}: verified but Gujarati name is "${v.name.gu}"`);
      }
      for (const pin of t.pincodes ?? []) {
        districtPins.set(d.id, [...(districtPins.get(d.id) ?? []), pin]);
      }
    }
  }

  for (const [pin, entry] of Object.entries<any>(pins)) {
    counts.pins += 1;
    if (!PIN.test(pin)) errors.push(`PIN ${pin}: outside Gujarat's 36-39 range`);
    if (talukaIds.get(entry.talukaId) !== entry.districtId) errors.push(`PIN ${pin}: ${entry.talukaId} is not in ${entry.districtId}`);
  }
  for (const [district, list] of districtPins) {
    const prefixes = new Map<string, number>();
    for (const p of list) prefixes.set(p.slice(0, 3), (prefixes.get(p.slice(0, 3)) ?? 0) + 1);
    for (const p of new Set(list)) if (list.length > 4 && prefixes.get(p.slice(0, 3)) === 1) review.push(`${district}: PIN ${p} is the only ${p.slice(0, 3)}xxx code in the district`);
  }

  const std = (phone: string) => phone.replace(/\D/g, '').slice(0, 4);
  const districtStd = new Map<string, Map<string, number>>();
  const emailOwners = new Map<string, any[]>();
  const phoneOwners = new Map<string, any[]>();
  for (const a of authorities) {
    counts.authorities += 1;
    for (const phone of a.phones) {
      counts.phones += 1;
      const shape = phoneShape(phone);
      if (!shape) errors.push(`${a.id}: phone "${phone}" has the wrong number of digits`);
      if (shape === 'landline' && a.districtId) {
        const m = districtStd.get(a.districtId) ?? new Map();
        m.set(std(phone), (m.get(std(phone)) ?? 0) + 1);
        districtStd.set(a.districtId, m);
      }
      const key = phone.replace(/\D/g, '');
      phoneOwners.set(key, [...(phoneOwners.get(key) ?? []), a]);
    }
    for (const email of a.emails) {
      counts.emails += 1;
      const [local, domain = ''] = email.toLowerCase().split('@');
      if (!/^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(email)) errors.push(`${a.id}: invalid email "${email}"`);
      if (/^g[a-z]*at\.gov\.in$|gmai\.com$|govt\.in$|\.co\.in\.|yaho\.|gmial/.test(domain) && domain !== 'gujarat.gov.in') errors.push(`${a.id}: misspelt domain "${email}"`);
      if (a.department === 'mamlatdar' && /^tdo[-.]?/.test(local)) errors.push(`${a.id}: TDO mailbox on a Mamlatdar "${email}"`);
      if (a.department === 'tdo' && /^mam[-.]/.test(local)) errors.push(`${a.id}: Mamlatdar mailbox on a TDO "${email}"`);
      emailOwners.set(local + '@' + domain, [...(emailOwners.get(local + '@' + domain) ?? []), a]);
    }
    if (a.address) {
      counts.addresses += 1;
      const own = meta.districts.find((d: any) => d.id === a.districtId)?.name.en;
      const other = own && meta.districts.find((d: any) => d.id !== a.districtId && new RegExp(`Dist(rict|t)?[.:\\s-]+${d.name.en}\\b`, 'i').test(a.address));
      if (other) errors.push(`${a.id}: address names ${other.name.en} district, not ${own}`);
    }
    if (a.portalUrl) counts.urls += 1;
  }

  const ACRONYMS = /\b(GPCB|TDO|DDO|SDM|SP|ACP|RFO|DCF|AMC|VMC|SMC|RMC|JMC|JuMC|SNMC|CCRS|ERSS|SWAGAT|CPGRAMS|NGT|CMO|PCCF|NWRWS)\b/g;
  for (const a of authorities) {
    for (const lang of ['gu', 'hi']) {
      if (/[A-Za-z]{2,}/.test(a.designation[lang].replace(ACRONYMS, ''))) errors.push(`${a.id}: English words in the ${lang} title "${a.designation[lang]}"`);
    }
  }

  const taluka = (a: any) => ['mamlatdar', 'tdo', 'sdm'].includes(a.department);
  for (const [phone, owners] of phoneOwners) {
    const places = new Set(owners.filter(taluka).map((a) => (a.department === 'sdm' ? a.emails.join() || a.talukaId : a.talukaId)));
    if (places.size > 1) errors.push(`phone ${phone} is shared by talukas: ${owners.map((a) => a.id).join(', ')}`);
    const districts = new Set(owners.map((a) => a.districtId).filter(Boolean));
    if (districts.size > 1) errors.push(`phone ${phone} is shared by districts: ${owners.map((a) => a.id).join(', ')}`);
  }
  for (const [email, owners] of emailOwners) {
    const districts = new Set(owners.map((a) => a.districtId).filter(Boolean));
    if (districts.size > 1) errors.push(`email ${email} is shared by districts: ${owners.map((a) => a.id).join(', ')}`);
    const roles = new Set(owners.filter(taluka).map((a) => a.department));
    if (roles.size > 1 && owners.every((a) => a.verificationStatus === 'verified')) {
      review.push(`email ${email} serves ${[...roles].join(' and ')}: ${owners.map((a) => a.id).join(', ')}`);
    }
  }
  for (const a of authorities) {
    const codes = a.districtId && districtStd.get(a.districtId);
    if (!codes) continue;
    for (const phone of a.phones) {
      // A district spans several STD codes; a code used once, outside the common 3-digit zone, wants a look.
      if (phoneShape(phone) !== 'landline' || (codes.get(std(phone)) ?? 0) > 1) continue;
      const zones = [...codes].filter(([, n]) => n > 1).map(([c]) => c.slice(0, 3));
      if (zones.length && !zones.includes(std(phone).slice(0, 3))) review.push(`${a.id}: STD ${std(phone)} appears once in ${a.districtId} (${phone})`);
    }
  }
  return { errors, review, counts };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { errors, review, counts } = auditData(resolve('public/data'));
  console.log(JSON.stringify(counts));
  console.log(`\nREVIEW (${review.length})\n${review.join('\n')}`);
  console.log(`\nERRORS (${errors.length})\n${errors.join('\n')}`);
  if (errors.length) process.exit(1);
}
