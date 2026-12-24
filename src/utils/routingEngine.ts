import { getCore, getDistrictData } from './dataLoader';
import type {
  AuthorityRecord,
  DistrictRecord,
  IssueCategoryRecord,
  IssueTierRecord,
  PincodeEntry,
  SubmissionGuide,
  TalukaRecord,
} from '../types/app';

// All getters read the dataLoader cache; callers load it first (see hooks/useData).

export function getIgodPortalUrl(): string {
  return getCore()?.meta.igodPortalUrl ?? '';
}

/** Every district in index order. `talukas` is empty until that district is loaded. */
export function getDistricts(): DistrictRecord[] {
  return (getCore()?.meta.districts ?? []).map((meta) => ({
    ...meta,
    talukas: getDistrictData(meta.id)?.talukas ?? [],
  }));
}

export function getIssueCategories(): IssueCategoryRecord[] {
  return getCore()?.issues ?? [];
}

/** State records plus the records of every district loaded so far. */
export function getAllAuthorities(): AuthorityRecord[] {
  const core = getCore();
  if (!core) return [];
  return [
    ...core.stateAuthorities,
    ...core.meta.districts.flatMap((d) => getDistrictData(d.id)?.authorities ?? []),
  ];
}

export interface PincodeLookupResult {
  district: DistrictRecord;
  taluka: TalukaRecord;
  matchedPincode: string;
}

export interface ResolvedTier {
  tier: IssueTierRecord;
  authorities: AuthorityRecord[];
}

export interface EscalationResolution {
  district: DistrictRecord;
  taluka?: TalukaRecord;
  issue: IssueCategoryRecord;
  isFallbackDistrict: boolean;
  tiers: ResolvedTier[];
}

/**
 * Returns all 34 districts with deep pilot districts pinned at the top,
 * followed by remaining districts sorted alphabetically by English name.
 */
export function getOrderedDistricts(): DistrictRecord[] {
  const districts = getDistricts();
  const pilots = districts.filter((d) => d.isPilot);
  const others = districts.filter((d) => !d.isPilot).sort((a, b) =>
    a.name.en.localeCompare(b.name.en)
  );
  return [...pilots, ...others];
}

export function getDistrictById(id?: string): DistrictRecord | undefined {
  if (!id) return undefined;
  return getDistricts().find((d) => d.id === id);
}

export function getIssueById(id?: string): IssueCategoryRecord | undefined {
  if (!id) return undefined;
  return getIssueCategories().find((i) => i.id === id);
}

export function getAuthorityById(id?: string): AuthorityRecord | undefined {
  if (!id) return undefined;
  return getAllAuthorities().find((a) => a.id === id);
}

/** Index-only PIN match; needs no district file. */
export function lookupPincode(rawInput: string): PincodeEntry | null {
  const pin = rawInput.replace(/\D/g, '').trim();
  if (pin.length !== 6) {
    return null;
  }
  return getCore()?.pincodes[pin] ?? null;
}

/**
 * Full PIN match with district and taluka records.
 * Returns null if unmapped, or if that district is not loaded yet.
 */
export function lookupByPincode(rawInput: string): PincodeLookupResult | null {
  const entry = lookupPincode(rawInput);
  if (!entry) return null;
  const district = getDistrictById(entry.districtId);
  const taluka = district?.talukas.find((t) => t.id === entry.talukaId);
  if (!district || !taluka) return null;
  return { district, taluka, matchedPincode: rawInput.replace(/\D/g, '') };
}

/**
 * Synthesizes a transparent official-portal fallback record for the 32 non-pilot districts.
 * Never fabricates phone numbers or email addresses.
 */
export function buildDistrictCollectorFallback(district: DistrictRecord): AuthorityRecord {
  return {
    id: `${district.id}-collector-fallback`,
    level: 'district',
    department: 'collector',
    districtId: district.id,
    designation: {
      en: `District Collectorate — ${district.name.en}`,
      gu: `જિલ્લા કલેક્ટર કચેરી — ${district.name.gu}`,
      hi: `ज़िला कलेक्ट्रेट — ${district.name.hi}`,
    },
    officeName: `${district.name.en} Collector Office (${district.hq} HQ)`,
    phones: [],
    emails: [],
    address: `District Headquarters: ${district.hq}, Gujarat. Open official portal or IGOD directory for live contacts.`,
    portalUrl: district.portalUrl ?? getIgodPortalUrl(),
    filingWindowNote: {
      en: `Also browse verified Gujarat statewide directory: ${getIgodPortalUrl()}`,
      gu: `ગુજરાતની ૩૪ જિલ્લાની સત્તાવાર ડિરેક્ટરી જુઓ: ${getIgodPortalUrl()}`,
      hi: `गुजरात की आधिकारिक 34-ज़िला डायरेक्टरी देखें: ${getIgodPortalUrl()}`,
    },
    acceptsAnonymous: false,
    lastVerifiedDate: null,
    verificationStatus: 'needs_review',
    verificationNote: 'Pilot expansion district — verify local taluka phone/email on official district portal.',
  };
}

/** The Talati's desk: a place to hand in a letter, so it carries no contacts to invent. */
function buildGramPanchayatDesk(district: DistrictRecord, taluka?: TalukaRecord): AuthorityRecord {
  return {
    id: `${district.id}-gram-panchayat`,
    level: 'village',
    department: 'gram-panchayat',
    districtId: district.id,
    designation: {
      en: 'Talati-cum-Mantri & Sarpanch, Gram Panchayat',
      gu: 'તલાટી કમ મંત્રી અને સરપંચ, ગ્રામ પંચાયત',
      hi: 'तलाटी-कम-मंत्री एवं सरपंच, ग्राम पंचायत',
    },
    officeName: `Gram Panchayat Office${taluka ? `, ${taluka.name.en} Taluka` : ''}, ${district.name.en}`,
    phones: [],
    emails: [],
    address: null,
    filingWindowNote: {
      en: 'If you live in a town with a municipality, go to the municipal office instead.',
      gu: 'જો તમે નગરપાલિકાવાળા શહેરમાં રહેતા હો, તો નગરપાલિકા કચેરીએ જાઓ.',
      hi: 'यदि आप नगरपालिका वाले कस्बे में रहते हैं, तो नगरपालिका कार्यालय जाएँ।',
    },
    acceptsAnonymous: false,
    lastVerifiedDate: null,
    verificationStatus: 'needs_review',
  };
}

/** Where no police office is on file, name the desk without inventing a contact for it. */
function buildPoliceOfficeDesk(district: DistrictRecord): AuthorityRecord {
  return {
    id: `${district.id}-police-office`,
    level: 'district',
    department: 'sp-police',
    districtId: district.id,
    designation: {
      en: 'Superintendent / Commissioner of Police',
      gu: 'પોલીસ અધિક્ષક / પોલીસ કમિશનર',
      hi: 'पुलिस अधीक्षक / पुलिस आयुक्त',
    },
    officeName: `District or City Police Office, ${district.name.en}`,
    phones: [],
    emails: [],
    address: null,
    acceptsAnonymous: false,
    lastVerifiedDate: null,
    verificationStatus: 'needs_review',
  };
}

const DEFAULT_GUIDES: Record<string, string> = {
  swagat: 'swagat',
  cpgrams: 'cpgrams',
  'gpcb-ho': 'gpcb',
  'gpcb-ro': 'gpcb',
  'gram-panchayat': 'gram-panchayat',
  mamlatdar: 'taluka-office',
  sdm: 'taluka-office',
  collector: 'collectorate',
};

export function getGuideById(id: string): SubmissionGuide | undefined {
  const guide = getCore()?.submissionGuides[id];
  return guide?.verificationStatus === 'verified' ? guide : undefined;
}

export function resolveSubmissionGuide(authority: AuthorityRecord): SubmissionGuide | undefined {
  // Unchecked placeholder cards get no process advice; the Gram Panchayat desk is the exception.
  if (authority.lastVerifiedDate === null && authority.department !== 'gram-panchayat') return undefined;
  if (authority.submissionGuideId === null) return undefined;
  const id = authority.submissionGuideId ?? DEFAULT_GUIDES[authority.department];
  return id ? getGuideById(id) : undefined;
}

/** Municipal Corporations whose town has no separate city taluka. */
const CORPORATION_TOWN: Record<string, string> = { 'gj-surendranagar': 'wadhwan' };

const isCity = (taluka: TalukaRecord) =>
  taluka.type === 'urban' || taluka.id === 'ahd-east' || taluka.id === 'ahd-west';

/**
 * Districts with two offices and no published jurisdiction: only the office's own town is mapped
 * (plus Mundra with Kutch East, by the maintainer's decision). Every other taluka is shown both.
 */
const TOWN_OFFICES: Record<string, Record<string, Record<string, string>>> = {
  'gj-kutch': {
    'gpcb-ro': { bhuj: 'kut-gpcb-ro-west', 'bhuj-city': 'kut-gpcb-ro-west', gandhidham: 'kut-gpcb-ro-east', mundra: 'kut-gpcb-ro-east' },
    'sp-police': { bhuj: 'kut-sp-west', 'bhuj-city': 'kut-sp-west', gandhidham: 'kut-sp-east' },
  },
  'gj-bharuch': { 'gpcb-ro': { ankleshwar: 'bha-gpcb-ro-ankleshwar' } },
  'gj-valsad': {
    'gpcb-ro': { vapi: 'val-gpcb-ro-vapi', 'vapi-city': 'val-gpcb-ro-vapi', umbergaon: 'val-gpcb-ro-sarigam' },
  },
};

/**
 * True when more than one office of the same department is on offer and nothing says which serves
 * this place, so the citizen has to pick one; the app must not pre-select for them.
 */
export function needsOfficeChoice(authority: AuthorityRecord, offered: AuthorityRecord[]): boolean {
  return offered.filter((a) => a.department === authority.department).length > 1;
}

/** No taluka is chosen for the citizen: a letter must not assert a place they never picked. */
export function defaultTalukaId(district: DistrictRecord | undefined): string | undefined {
  return district ? '' : undefined;
}

/** A town body without a listed office: named, with no contact invented for it. */
function buildMunicipalDesk(district: DistrictRecord, taluka: TalukaRecord): AuthorityRecord {
  return {
    id: `${district.id}-municipal-office`,
    level: 'taluka',
    department: 'municipal',
    districtId: district.id,
    designation: { en: 'Chief Officer / Municipal Commissioner', gu: 'ચીફ ઓફિસર / મ્યુનિસિપલ કમિશનર', hi: 'मुख्य अधिकारी / नगर आयुक्त' },
    officeName: `Municipal Office, ${taluka.name.en}`,
    phones: [],
    emails: [],
    address: null,
    acceptsAnonymous: false,
    lastVerifiedDate: null,
    verificationStatus: 'needs_review',
  };
}

function matchAuthoritiesForDepartment(
  deptKey: string,
  district: DistrictRecord,
  taluka?: TalukaRecord
): AuthorityRecord[] {
  // Statewide, central, and NGO desks apply across all 34 districts.
  if (
    deptKey === 'police' ||
    deptKey === 'forest' ||
    deptKey === 'gpcb-ho' ||
    deptKey === 'swagat' ||
    deptKey === 'cpgrams' ||
    deptKey === 'ngt' ||
    deptKey === 'ngo'
  ) {
    return (getCore()?.stateAuthorities ?? []).filter(
      (a) => a.department === deptKey && !a.districtId
    );
  }

  if (deptKey === 'gram-panchayat') {
    return taluka && isCity(taluka) ? [] : [buildGramPanchayatDesk(district, taluka)];
  }
  // City civic desks do not serve rural talukas, except where a corporation's own town sits in one.
  // The ACP noise officer is a city police post.
  const corporationTown = deptKey === 'municipal' && taluka?.id === CORPORATION_TOWN[district.id];
  if ((deptKey === 'municipal' || deptKey === 'noise-police') && taluka && !isCity(taluka) && !corporationTown) return [];

  // The district's own records: its file, plus state-file entries scoped to it (GPCB ROs).
  const districtPool = [
    ...(getDistrictData(district.id)?.authorities ?? []),
    ...(getCore()?.stateAuthorities ?? []).filter((a) => a.districtId === district.id),
  ].filter((a) => a.department === deptKey);

  // A district with no listed office still gets an official route, never an invented one.
  if (districtPool.length === 0) {
    if (deptKey === 'municipal' && taluka && district.hasAuthorities) {
      return [buildMunicipalDesk(district, taluka)];
    }
    if (deptKey === 'sp-police') {
      // Skip where a noise officer already covers this place.
      const hasNoiseOfficer =
        (!taluka || isCity(taluka)) &&
        (getDistrictData(district.id)?.authorities ?? []).some((a) => a.department === 'noise-police');
      return hasNoiseOfficer ? [] : [buildPoliceOfficeDesk(district)];
    }
    if (deptKey === 'gpcb-ro') {
      return (getCore()?.stateAuthorities ?? []).filter((a) => a.id === 'gpcb-ho');
    }
    if (!district.hasAuthorities && ['collector', 'sdm', 'mamlatdar', 'ddo'].includes(deptKey)) {
      return [buildDistrictCollectorFallback(district)];
    }
  }

  if (districtPool.length === 0) {
    return [];
  }

  const townOffices = TOWN_OFFICES[district.id]?.[deptKey];
  if (townOffices) {
    const own = districtPool.filter((a) => a.id === townOffices[taluka?.id ?? '']);
    return own.length > 0 ? own : districtPool;
  }

  if (taluka) {
    const exactTalukaMatches = districtPool.filter((a) => a.talukaId === taluka.id);
    if (exactTalukaMatches.length > 0) {
      return exactTalukaMatches;
    }

    // These offices each serve their own taluka; never offer a neighbour's.
    if (deptKey === 'sdm' || deptKey === 'mamlatdar' || deptKey === 'tdo') {
      return districtPool.filter((a) => !a.talukaId);
    }
    if (deptKey === 'municipal') {
      return districtPool;
    }
    // Ahmedabad has City, East and Rural offices: West goes to City, other talukas to Rural.
    if (deptKey === 'gpcb-ro' && district.id === 'gj-ahmedabad') {
      const id = isCity(taluka) ? 'ahd-gpcb-city' : 'ahd-gpcb-rural';
      return districtPool.filter((a) => a.id === id);
    }
    // For talukas without a dedicated RO, return the district-level or closest ROs
    if (deptKey === 'gpcb-ro') {
      const generic = districtPool.filter((a) => !a.talukaId);
      return generic.length > 0 ? generic : districtPool;
    }
  }

  // Prefer district-wide entries when no taluka is chosen
  const districtWide = districtPool.filter((a) => !a.talukaId);
  return districtWide.length > 0 ? districtWide : districtPool;
}

/**
 * Resolves a complete 3-tier escalation ladder for any Gujarat district,
 * optional taluka/zone, and issue category.
 */
export function resolveEscalationLadder(
  districtId: string,
  issueCategoryId: string,
  talukaId?: string
): EscalationResolution | null {
  const district = getDistrictById(districtId);
  const issue = getIssueById(issueCategoryId);
  if (!district || !issue || !getDistrictData(district.id)) {
    return null;
  }

  const taluka = talukaId
    ? district.talukas.find((t) => t.id === talukaId)
    : undefined;

  const tiers: ResolvedTier[] = issue.tiers.map((tier) => {
    const seen = new Set<string>();
    const authorities: AuthorityRecord[] = [];

    for (const deptKey of tier.departmentKeys) {
      const matched = matchAuthoritiesForDepartment(deptKey, district, taluka);
      for (const rec of matched) {
        if (!seen.has(rec.id)) {
          seen.add(rec.id);
          authorities.push(rec);
        }
      }
    }

    // Guarantee non-pilot users always see their district portal card in Level 2
    if (!district.hasAuthorities && tier.level === 2 && !seen.has(`${district.id}-collector-fallback`)) {
      authorities.unshift(buildDistrictCollectorFallback(district));
    }

    return { tier, authorities };
  });

  return {
    district,
    taluka,
    issue,
    isFallbackDistrict: !district.hasAuthorities,
    tiers,
  };
}

/**
 * Formats an AuthorityRecord into clean plain text for one-tap clipboard copy.
 */
export function formatAuthorityForClipboard(
  authority: AuthorityRecord,
  lang: 'gu' | 'en' | 'hi'
): string {
  const lines = [
    authority.designation[lang],
    authority.officeName,
  ];
  if (authority.phones.length > 0) {
    lines.push(`Phone: ${authority.phones.join(', ')}`);
  }
  if (authority.whatsapp) {
    lines.push(`WhatsApp: ${authority.whatsapp}`);
  }
  if (authority.emails.length > 0) {
    lines.push(`Email: ${authority.emails.join(', ')}`);
  }
  if (authority.address) {
    lines.push(`Address: ${authority.address}`);
  }
  if (authority.portalUrl) {
    lines.push(`Portal: ${authority.portalUrl}`);
  }
  return lines.join('\n');
}
