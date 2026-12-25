import type { CivicContextDraft, ComplaintFormValues } from '../types/app';

/**
 * The letter being written and the place it is about, kept for this browser tab so that switching
 * sections, pressing Back or reloading never loses what the citizen typed.
 */
export const DRAFT_KEY = 'pm_draft_v1';
export const SELECTION_KEY = 'pm_selection_v1';

function read(key: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(window.sessionStorage.getItem(key) ?? 'null');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function writeSession(key: string, value: object | null): void {
  try {
    if (value) window.sessionStorage.setItem(key, JSON.stringify(value));
    else window.sessionStorage.removeItem(key);
  } catch {
    // Storage blocked or full: the copy held in memory still covers this visit.
  }
}

const DRAFT_STRINGS = [
  'applicantName', 'applicantContact', 'districtId', 'talukaId', 'villageOrLandmark', 'surveyOrPlotNo',
  'incidentDate', 'incidentTimeOrPattern', 'issueCategoryId', 'authorityId', 'description', 'priorRefNo',
] as const;

export function readDraft(): ComplaintFormValues | null {
  const raw = read(DRAFT_KEY);
  if (!raw || !DRAFT_STRINGS.every((k) => typeof raw[k] === 'string')) return null;
  const { selectedEvidence, letterLanguage } = raw;
  if (!Array.isArray(selectedEvidence) || !selectedEvidence.every((x) => typeof x === 'string')) return null;
  if (letterLanguage !== 'gu' && letterLanguage !== 'en' && letterLanguage !== 'bilingual') return null;
  return {
    ...(Object.fromEntries(DRAFT_STRINGS.map((k) => [k, raw[k]])) as Record<(typeof DRAFT_STRINGS)[number], string>),
    selectedEvidence,
    letterLanguage,
    isAnonymous: raw.isAnonymous === true,
    includeEpaSec19Notice: raw.includeEpaSec19Notice === true,
  };
}

export function readSelection(): CivicContextDraft {
  const raw = read(SELECTION_KEY) ?? {};
  const out: Record<string, unknown> = {};
  for (const k of ['districtId', 'talukaId', 'villageName', 'pincode', 'issueCategoryId', 'authorityId']) {
    if (typeof raw[k] === 'string') out[k] = raw[k];
  }
  return out as CivicContextDraft;
}

const PLACE = ['districtId', 'talukaId', 'issueCategoryId'] as const;

/** Merges a change into the shared selection. A new place or issue drops the previously chosen office. */
export function mergeSelection(prev: CivicContextDraft, patch: CivicContextDraft): CivicContextDraft {
  const keys = Object.keys(patch) as (keyof CivicContextDraft)[];
  if (keys.every((k) => (prev[k] ?? '') === (patch[k] ?? ''))) return prev;
  const moved = PLACE.some((k) => k in patch && (prev[k] ?? '') !== (patch[k] ?? ''));
  return { ...prev, ...(moved ? { authorityId: undefined, escalationLevel: undefined } : {}), ...patch };
}

const TYPED_FIELDS = [
  'applicantName', 'applicantContact', 'villageOrLandmark', 'surveyOrPlotNo',
  'incidentDate', 'incidentTimeOrPattern', 'description', 'priorRefNo',
] as const;

/** True when the citizen has entered anything that discarding the draft would lose. */
export function hasTypedText(draft: ComplaintFormValues | null | undefined): boolean {
  return Boolean(draft) && TYPED_FIELDS.some((k) => draft![k].trim() !== '');
}
