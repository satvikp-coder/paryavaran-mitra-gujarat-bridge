import type {
  AuthorityRecord,
  ComplaintFormValues,
  DistrictRecord,
  GeneratedComplaintLetter,
  IssueCategoryRecord,
  TrackedCaseRecord,
  TrackedCaseStatus,
} from '../types/app';

export const TRACKED_CASES_STORAGE_KEY = 'pm_tracked_cases_v1';

const VALID_STATUSES: ReadonlySet<TrackedCaseStatus> = new Set([
  'drafted',
  'filed',
  'escalated',
  'resolved',
]);

const VALID_LETTER_LANGUAGES: ReadonlySet<string> = new Set([
  'gu',
  'en',
  'bilingual',
]);

export const MAX_IMPORT_CASES = 500;
export const STORAGE_FAILED_MESSAGE = 'This browser would not save the data: storage is full or blocked.';

/** False when the browser refuses to store (full, or private browsing). */
function persistTrackedCases(cases: TrackedCaseRecord[]): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    window.localStorage.setItem(TRACKED_CASES_STORAGE_KEY, JSON.stringify(cases));
    return true;
  } catch {
    return false;
  }
}

/** Keeps the known fields only: a number or object where text belongs would break the screen. */
function cleanCase(c: TrackedCaseRecord): TrackedCaseRecord {
  const text = (v: unknown) => (typeof v === 'string' ? v : undefined);
  return {
    id: c.id,
    referenceCode: c.referenceCode,
    createdAt: c.createdAt,
    nextEscalationDate: c.nextEscalationDate,
    status: c.status,
    districtId: c.districtId,
    talukaId: text(c.talukaId),
    villageOrLandmark: c.villageOrLandmark,
    issueCategoryId: c.issueCategoryId,
    authorityId: c.authorityId,
    authorityName: c.authorityName,
    subject: c.subject,
    letterLanguage: c.letterLanguage,
    letterText: c.letterText,
    userInwardNo: text(c.userInwardNo),
    notes: text(c.notes),
  };
}

export function readTrackedCases(): TrackedCaseRecord[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(TRACKED_CASES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidTrackedCase).map(cleanCase) : [];
  } catch {
    return [];
  }
}

export function saveTrackedCase(record: TrackedCaseRecord): TrackedCaseRecord[] {
  const existing = readTrackedCases();
  const next = [record, ...existing.filter((item) => item.id !== record.id)];
  if (!persistTrackedCases(next)) throw new Error(STORAGE_FAILED_MESSAGE);
  return next;
}

export function updateTrackedCase(
  id: string,
  patch: Partial<
    Pick<TrackedCaseRecord, 'status' | 'userInwardNo' | 'notes' | 'nextEscalationDate'>
  >
): TrackedCaseRecord[] {
  const existing = readTrackedCases();
  const next = existing.map((item) => {
    if (item.id !== id) return item;
    return {
      ...item,
      ...patch,
      userInwardNo:
        patch.userInwardNo !== undefined ? patch.userInwardNo.trim() || undefined : item.userInwardNo,
      notes: patch.notes !== undefined ? patch.notes.trim() || undefined : item.notes,
    };
  });
  if (!persistTrackedCases(next)) throw new Error(STORAGE_FAILED_MESSAGE);
  return next;
}

export function deleteTrackedCase(id: string): TrackedCaseRecord[] {
  const existing = readTrackedCases();
  const next = existing.filter((item) => item.id !== id);
  if (!persistTrackedCases(next)) throw new Error(STORAGE_FAILED_MESSAGE);
  return next;
}

export function exportTrackedCasesJson(now: Date = new Date()): string {
  const payload = {
    schemaVersion: 1,
    exportedAt: now.toISOString(),
    cases: readTrackedCases(),
  };
  return JSON.stringify(payload, null, 2);
}

function isValidTrackedCase(candidate: unknown): candidate is TrackedCaseRecord {
  if (!candidate || typeof candidate !== 'object') return false;
  const c = candidate as Record<string, unknown>;
  const hasStrings =
    typeof c.id === 'string' &&
    c.id.trim().length > 0 &&
    typeof c.referenceCode === 'string' &&
    c.referenceCode.trim().length > 0 &&
    typeof c.createdAt === 'string' &&
    typeof c.nextEscalationDate === 'string' &&
    typeof c.districtId === 'string' &&
    typeof c.villageOrLandmark === 'string' &&
    typeof c.issueCategoryId === 'string' &&
    typeof c.authorityId === 'string' &&
    typeof c.authorityName === 'string' &&
    typeof c.subject === 'string' &&
    typeof c.letterText === 'string';

  if (!hasStrings) return false;
  if (!VALID_STATUSES.has(c.status as TrackedCaseStatus)) return false;
  if (!VALID_LETTER_LANGUAGES.has(c.letterLanguage as string)) return false;
  return true;
}

export function importTrackedCasesJson(rawJson: string): { added: number; total: number } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file. Please select a valid Paryavaran Mitra backup JSON.');
  }

  let incomingList: unknown;
  if (Array.isArray(parsed)) {
    incomingList = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).cases)) {
    incomingList = (parsed as Record<string, unknown>).cases;
  } else {
    throw new Error('Backup format not recognized. Expected a JSON object containing a "cases" array.');
  }

  if ((incomingList as unknown[]).length > MAX_IMPORT_CASES) {
    throw new Error(`This file holds more than ${MAX_IMPORT_CASES} cases, so it was not imported.`);
  }
  const validIncoming = (incomingList as unknown[]).filter(isValidTrackedCase).map(cleanCase);
  if ((incomingList as unknown[]).length > 0 && validIncoming.length === 0) {
    throw new Error('No valid tracked case records were found in this backup file.');
  }

  const existing = readTrackedCases();
  const existingIds = new Set(existing.map((c) => c.id));
  const newlyAdded = validIncoming.filter((c) => {
    const fresh = !existingIds.has(c.id);
    existingIds.add(c.id);
    return fresh;
  });
  const merged = [...newlyAdded, ...existing];
  if (!persistTrackedCases(merged)) throw new Error(STORAGE_FAILED_MESSAGE);

  return {
    added: newlyAdded.length,
    total: merged.length,
  };
}

export function getEscalationCountdown(
  nextEscalationDate: string,
  now: Date = new Date()
): { daysRemaining: number; isOverdue: boolean } {
  const targetMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(nextEscalationDate);
  if (!targetMatch) {
    return { daysRemaining: 0, isOverdue: false };
  }
  const targetUtc = Date.UTC(
    Number(targetMatch[1]),
    Number(targetMatch[2]) - 1,
    Number(targetMatch[3])
  );
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const diffDays = Math.round((targetUtc - todayUtc) / (24 * 60 * 60 * 1000));
  return {
    daysRemaining: diffDays,
    isOverdue: diffDays <= 0,
  };
}

export function generateReferenceCode(now: Date = new Date()): string {
  const year = now.getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `PM-${year}-${suffix}`;
}

export function createTrackedCaseFromDraft(
  values: ComplaintFormValues,
  district: DistrictRecord,
  authority: AuthorityRecord,
  issue: IssueCategoryRecord,
  letter: GeneratedComplaintLetter,
  now: Date = new Date()
): TrackedCaseRecord {
  const escalationDays = letter.suggestedEscalationDays || (issue.tiers[0]?.isUrgent ? 7 : 15);
  const nextEscalation = new Date(now.getTime() + escalationDays * 24 * 60 * 60 * 1000);

  return {
    id: `case-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    referenceCode: generateReferenceCode(now),
    createdAt: now.toISOString(),
    nextEscalationDate: nextEscalation.toISOString().slice(0, 10),
    status: 'drafted',
    districtId: district.id,
    talukaId: values.talukaId || undefined,
    villageOrLandmark: values.villageOrLandmark.trim() || district.name.en,
    issueCategoryId: issue.id,
    authorityId: authority.id,
    authorityName: authority.officeName,
    subject: letter.subject,
    letterLanguage: values.letterLanguage,
    letterText: letter.fullPlainText,
    userInwardNo: values.priorRefNo.trim() || undefined,
    notes: values.isAnonymous ? 'Anonymous public-interest representation' : undefined,
  };
}
