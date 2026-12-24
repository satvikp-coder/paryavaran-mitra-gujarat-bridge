export type SupportedLanguage = 'gu' | 'en' | 'hi';

export type AppRoute = 'home' | 'router' | 'draft' | 'boards';

export type BoardsSubTab = 'directory' | 'tracker';

export type HeroRenderMode = '3d' | 'static';

export type HeroModePreference = 'auto' | HeroRenderMode;

export type FallbackReason =
  | 'low-memory'
  | 'low-cores'
  | 'reduced-motion'
  | 'save-data'
  | 'slow-network'
  | 'no-webgl'
  | 'software-renderer'
  | 'canvas-error'
  | null;

export interface DeviceCapabilityReport {
  recommendedMode: HeroRenderMode;
  reason: FallbackReason;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  reducedMotion: boolean;
  saveData: boolean;
  effectiveType?: string;
  webglRenderer?: string;
}

export interface EmergencyContact {
  id: string;
  number: string;
  href: string;
  labelKey: 'emergencyPolice' | 'emergencyForest' | 'emergencyHelpdesk';
  sublabelKey: 'emergencyPoliceSub' | 'emergencyForestSub' | 'emergencyHelpdeskSub';
  urgent?: boolean;
}

/**
 * Navigation & cross-view handoff payload passed from AuthorityRouterView
 * into ComplaintStudioView (Prompts 1.1 -> 1.2).
 */
export interface CivicContextDraft {
  districtId?: string;
  talukaId?: string;
  villageName?: string;
  pincode?: string;
  issueCategoryId?: string;
  authorityId?: string;
  escalationLevel?: 1 | 2 | 3;
}

export interface LocalizedText {
  gu: string;
  en: string;
  hi: string;
}

export interface TalukaRecord {
  id: string;
  name: LocalizedText;
  type: 'rural' | 'urban' | 'prant';
  pincodes: string[];
  villagesOrWards: VillageRecord[];
}

export type VerificationStatus = 'verified' | 'needs_review';

export interface VillageRecord {
  id: string;
  name: LocalizedText;
  type: 'village' | 'ward' | 'locality';
  pincode: string | null;
  verificationStatus: VerificationStatus;
}

export interface DistrictMeta {
  id: string;
  code: string;
  name: LocalizedText;
  hq: string;
  /** null when the district has no confirmed portal of its own. */
  portalUrl: string | null;
  portalStatus: VerificationStatus;
  isPilot: boolean;
  isNewlyFormed?: boolean;
  /** True when the district file carries authority records. */
  hasAuthorities: boolean;
  dataFile: string;
}

export interface DistrictRecord extends DistrictMeta {
  talukas: TalukaRecord[];
}

export interface DirectoryMeta {
  schemaVersion: string;
  lastSyncedAt: string;
  igodPortalUrl: string;
  directoryStats: { verified: number; needsReview: number };
  districts: DistrictMeta[];
}

export interface DistrictData {
  id: string;
  talukas: TalukaRecord[];
  authorities: AuthorityRecord[];
}

export interface PincodeEntry {
  districtId: string;
  talukaId: string;
  verificationStatus: VerificationStatus;
}

export interface SubmissionGuide {
  mode: 'online_portal' | 'in_person' | 'email' | 'phone';
  officialSubmitUrl?: string;
  officialPortalLabel?: LocalizedText;
  steps: LocalizedText[];
  inwardReceiptTip?: LocalizedText;
  loginRequirement: 'required' | 'not_required' | 'unverified';
  verificationStatus: VerificationStatus;
  lastVerifiedDate: string | null;
  sourceUrls: string[];
}

export interface CoreData {
  submissionGuides: Record<string, SubmissionGuide>;
  meta: DirectoryMeta;
  stateAuthorities: AuthorityRecord[];
  issues: IssueCategoryRecord[];
  pincodes: Record<string, PincodeEntry>;
}

export interface AuthorityRecord {
  id: string;
  level: 'village' | 'taluka' | 'district' | 'state' | 'central' | 'ngo';
  department: string;
  designation: LocalizedText;
  officeName: string;
  districtId?: string;
  talukaId?: string;
  phones: string[];
  whatsapp?: string;
  emails: string[];
  address: string | null;
  portalUrl?: string;
  filingWindowNote?: LocalizedText;
  acceptsAnonymous: boolean;
  /** null only for synthesized fallback cards, which nobody has checked. */
  lastVerifiedDate: string | null;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
  sourceRef?: string;
  /** Overrides the department default; null shows no guide. */
  submissionGuideId?: string | null;
}

export interface IssueTierRecord {
  level: 1 | 2 | 3;
  label: LocalizedText;
  waitBadge: LocalizedText;
  isUrgent?: boolean;
  departmentKeys: string[];
  actionGuidance: LocalizedText;
}

export interface IssueCategoryRecord {
  id: string;
  iconKey: string;
  title: LocalizedText;
  shortDesc: LocalizedText;
  acts: string[];
  /** Same citations in Gujarati, for the Gujarati letter. */
  actsGu?: string[];
  /** Phone helplines for the category; kept apart from statutes so letters never cite them. */
  helplines: string[];
  /** Official routes outside the escalation ladder, e.g. RTI. */
  relatedGuideIds?: string[];
  evidenceChecklist: LocalizedText[];
  anonymityAdvice: LocalizedText;
  tiers: IssueTierRecord[];
}

export type StaleReportIssueType =
  | 'wrong_phone'
  | 'wrong_email'
  | 'transferred'
  | 'broken_link'
  | 'address_changed';

export interface StaleContactReport {
  id: string;
  authorityId: string;
  authorityName: string;
  issueType: StaleReportIssueType;
  note: string;
  createdAt: string;
}

export type LetterLanguage = 'gu' | 'en' | 'bilingual';

export interface ComplaintFormValues {
  applicantName: string;
  applicantContact: string;
  isAnonymous: boolean;
  districtId: string;
  talukaId: string;
  villageOrLandmark: string;
  surveyOrPlotNo: string;
  incidentDate: string;
  incidentTimeOrPattern: string;
  issueCategoryId: string;
  authorityId: string;
  description: string;
  priorRefNo: string;
  selectedEvidence: string[];
  includeEpaSec19Notice: boolean;
  letterLanguage: LetterLanguage;
}

export interface GeneratedComplaintLetter {
  subject: string;
  toBlock: string;
  ccBlock: string;
  bodyText: string;
  inwardBoxText: string;
  fullPlainText: string;
  legalActsCited: string[];
  suggestedEscalationDays: number;
}

export type TrackedCaseStatus = 'drafted' | 'filed' | 'escalated' | 'resolved';

export interface TrackedCaseRecord {
  id: string;
  referenceCode: string;
  createdAt: string;
  nextEscalationDate: string;
  status: TrackedCaseStatus;
  districtId: string;
  talukaId?: string;
  villageOrLandmark: string;
  issueCategoryId: string;
  authorityId: string;
  authorityName: string;
  subject: string;
  letterLanguage: LetterLanguage;
  letterText: string;
  userInwardNo?: string;
  notes?: string;
}

