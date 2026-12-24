/** The volunteers' checklist: everything the directory cannot yet confirm. */
import type { CoreData, DistrictData } from '../types/app';
import { escapeCsvCell } from './staleReports';

export function buildGapRows(core: CoreData, districts: DistrictData[]): string[][] {
  const rows: string[][] = [];
  const names = new Map(core.meta.districts.map((d) => [d.id, d.name.en]));
  const byId = new Map(districts.map((d) => [d.id, d]));
  const add = (type: string, district: string, taluka: string, id: string, name: string, check: string, contacts = '', source = '') =>
    rows.push([type, district, taluka, id, name, check, contacts, source]);

  for (const meta of core.meta.districts) {
    const data = byId.get(meta.id);
    if (!data?.authorities.some((a) => a.department === 'sp-police')) {
      add('missing_sp_office', meta.name.en, '', meta.id, 'Superintendent of Police', 'Find the official phone and email', '', meta.portalUrl ?? '');
    }
    if (meta.portalStatus !== 'verified') {
      add('unchecked_portal', meta.name.en, '', meta.id, 'District portal', 'Open the link and confirm it is the official site', '', meta.portalUrl ?? '');
    }
  }
  const authorities = [...core.stateAuthorities, ...districts.flatMap((d) => d.authorities)];
  for (const a of authorities.filter((x) => x.verificationStatus === 'needs_review')) {
    const taluka = byId.get(a.districtId ?? '')?.talukas.find((t) => t.id === a.talukaId);
    add('authority_needs_review', names.get(a.districtId ?? '') ?? 'State / Central', taluka?.name.en ?? '', a.id, a.designation.en,
      a.verificationNote ?? 'Confirm the contact by phone or on the official page', [...a.phones, ...a.emails].join('; '), a.sourceRef ?? '');
  }
  for (const district of districts) {
    for (const taluka of district.talukas) {
      const unverified = taluka.villagesOrWards.filter((v) => v.verificationStatus === 'needs_review').length;
      const name = names.get(district.id) ?? district.id;
      if (!taluka.villagesOrWards.length) {
        add('missing_village_list', name, taluka.name.en, taluka.id, taluka.name.en, 'No village list found on an official page');
      } else if (unverified) {
        add('village_names_need_review', name, taluka.name.en, taluka.id, taluka.name.en,
          `${unverified} village names need their Gujarati and English spelling confirmed`);
      }
    }
  }
  for (const [pin, entry] of Object.entries(core.pincodes)) {
    if (entry.verificationStatus === 'needs_review') {
      add('pin_needs_review', names.get(entry.districtId) ?? entry.districtId, entry.talukaId, pin, `PIN ${pin}`, 'Confirm the PIN with India Post or the district site');
    }
  }
  for (const [id, guide] of Object.entries(core.submissionGuides)) {
    if (guide.verificationStatus === 'needs_review') {
      add('guide_needs_review', 'State / Central', '', id, guide.officialPortalLabel?.en ?? id, 'Confirm how this office accepts complaints');
    }
  }
  return rows;
}

export function formatGapListCsv(rows: string[][]): string {
  const header = ['Item Type', 'District', 'Taluka', 'Record ID', 'Name', 'What To Check', 'Current Contacts', 'Source URL'];
  // The byte-order mark makes Excel read Gujarati correctly.
  return `\uFEFF${[header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')}`;
}
