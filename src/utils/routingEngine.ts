import { getCore, getDistrictData } from './dataLoader';
import type {
  AuthorityRecord,
  DistrictRecord,
  IssueCategoryRecord,
  IssueTierRecord,
  PincodeEntry,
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

  // The district's own records: its file, plus state-file entries scoped to it (GPCB ROs).
  const districtPool = [
    ...(getDistrictData(district.id)?.authorities ?? []),
    ...(getCore()?.stateAuthorities ?? []).filter((a) => a.districtId === district.id),
  ].filter((a) => a.department === deptKey);

  // Non-pilot fallback: map collector/revenue/regional requests to official portals.
  if (!district.isPilot && districtPool.length === 0) {
    if (deptKey === 'collector' || deptKey === 'sdm' || deptKey === 'mamlatdar' || deptKey === 'ddo') {
      return [buildDistrictCollectorFallback(district)];
    }
    if (deptKey === 'gpcb-ro') {
      return (getCore()?.stateAuthorities ?? []).filter((a) => a.id === 'gpcb-ho');
    }
    return [];
  }

  if (districtPool.length === 0) {
    return [];
  }

  if (taluka) {
    const exactTalukaMatches = districtPool.filter((a) => a.talukaId === taluka.id);
    if (exactTalukaMatches.length > 0) {
      return exactTalukaMatches;
    }

    // Ahmedabad's Prant offices are listed per zone; never offer another zone's SDM.
    if (deptKey === 'sdm' && district.id === 'gj-ahmedabad') {
      return [];
    }

    // For Ahmedabad East/West zones, reuse AMC Urban civic desk & Noise nodal officer cleanly
    if (deptKey === 'municipal') {
      return districtPool;
    }
    // For talukas without a dedicated RO (e.g., Daskroi/Dholka), return district-level or closest pilot ROs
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
    if (!district.isPilot && tier.level === 2 && !seen.has(`${district.id}-collector-fallback`)) {
      authorities.unshift(buildDistrictCollectorFallback(district));
    }

    return { tier, authorities };
  });

  return {
    district,
    taluka,
    issue,
    isFallbackDistrict: !district.isPilot,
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
