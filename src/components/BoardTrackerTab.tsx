import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  Download,
  FileText,
  MessageCircle,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getDataRevision } from '../utils/dataLoader';
import { getIssueCategories } from '../utils/routingEngine';
import type {
  AppRoute,
  TrackedCaseRecord,
  TrackedCaseStatus,
} from '../types/app';
import {
  deleteTrackedCase,
  exportTrackedCasesJson,
  getEscalationCountdown,
  importTrackedCasesJson,
  readTrackedCases,
  updateTrackedCase,
} from '../utils/caseTracker';
import { clipText, safeEncode } from '../utils/complaintGenerator';

type StatusFilter = 'all' | TrackedCaseStatus;

const COPY = {
  en: {
    privacyBanner:
      'Stored privately on this phone/browser only (localStorage) — zero login, zero server storage.',
    exportJsonBtn: 'Export Backup (JSON)',
    importJsonBtn: 'Import Backup (JSON)',
    importSuccess: 'Backup imported:',
    importAdded: 'new added',
    importTotal: 'total',
    importErrorPrefix: 'Could not import backup:',
    replaceDraftBtn: 'Tap again: this replaces the letter you are writing',
    storageFailed: 'Not saved: this phone’s storage is full or blocked. Export a backup and free some space.',

    filters: {
      all: 'All',
      drafted: 'Drafted',
      filed: 'Filed',
      escalated: 'Escalated',
      resolved: 'Resolved',
    } as Record<StatusFilter, string>,

    statusLabel: 'Case Status',
    escalationDue: 'Escalation Due — Move to Next Tier',
    daysRemaining: 'days until escalation',
    dayRemaining: 'day until escalation',
    resolvedBadge: 'Resolved',

    inwardLabel: 'Official Inward / SWAGAT / CPGRAMS No.',
    inwardPlaceholder: 'e.g., SWG-2026-00412 or GPCB inward no.',
    notesLabel: 'Personal Follow-Up Notes',
    notesPlaceholder: 'e.g., Submitted at Mamlatdar desk, stamped receipt kept in folder.',
    saveDetailsBtn: 'Save Details',
    savedFeedback: 'Saved',

    previewShow: 'View Saved Letter',
    previewHide: 'Hide Saved Letter',
    copyLetterBtn: 'Copy Letter',
    copiedBtn: 'Copied',
    whatsappBtn: 'Share on WhatsApp',
    openStudioBtn: 'Open in Draft Studio',
    deleteBtn: 'Delete Case',
    confirmDeleteBtn: 'Confirm Delete',
    cancelBtn: 'Cancel',

    emptyTitle: 'Your Private Case Journal Is Quiet',
    emptyDesc:
      'When you draft an environmental complaint in the Complaint Studio, save it here to track dispatch dates, inward numbers, and escalation reminders — solely on your device.',
    emptyFindCta: 'Find Authority',
    emptyDraftCta: 'Draft Letter',
  },
  gu: {
    privacyBanner:
      'ફક્ત તમારા ફોન/બ્રાઉઝરમાં ખાનગી રીતે સાચવેલ છે (localStorage) — કોઈ લોગિન નહીં, કોઈ સર્વર સંગ્રહ નહીં.',
    exportJsonBtn: 'બેકઅપ નિકાસ (JSON)',
    importJsonBtn: 'બેકઅપ આયાત (JSON)',
    importSuccess: 'બેકઅપ ઉમેરાયું:',
    importAdded: 'નવા ઉમેરાયા',
    importTotal: 'કુલ',
    importErrorPrefix: 'બેકઅપ આયાત કરી શકાયું નહીં:',
    replaceDraftBtn: 'ફરી દબાવો: લખાતી અરજી બદલાઈ જશે',
    storageFailed: 'સાચવાયું નથી: ફોનનો સ્ટોરેજ ભરેલો અથવા બંધ છે. બેકઅપ નિકાસ કરો.',

    filters: {
      all: 'બધા',
      drafted: 'ડ્રાફ્ટ',
      filed: 'દાખલ',
      escalated: 'ઉચ્ચ સ્તરે',
      resolved: 'ઉકેલાયેલ',
    } as Record<StatusFilter, string>,

    statusLabel: 'કેસની સ્થિતિ',
    escalationDue: 'ઉચ્ચ સ્તરે જવાની તારીખ આવી — આગલું પગલું લો',
    daysRemaining: 'દિવસ બાકી',
    dayRemaining: 'દિવસ બાકી',
    resolvedBadge: 'ઉકેલાયેલ',

    inwardLabel: 'સત્તાવાર ઇનવર્ડ / સ્વાગત / CPGRAMS નંબર',
    inwardPlaceholder: 'દા.ત., SWG-2026-00412 અથવા GPCB નંબર',
    notesLabel: 'અંગત ફોલો-અપ નોંધો',
    notesPlaceholder: 'દા.ત., મામલતદાર કચેરીએ અરજી આપી, પહોંચ પર સિક્કો માર્યો છે.',
    saveDetailsBtn: 'વિગતો સાચવો',
    savedFeedback: 'સાચવાયું',

    previewShow: 'સાચવેલ પત્ર જુઓ',
    previewHide: 'પત્ર છુપાવો',
    copyLetterBtn: 'પત્ર કોપી કરો',
    copiedBtn: 'કોપી થયો',
    whatsappBtn: 'વોટ્સએપ શેર',
    openStudioBtn: 'ડ્રાફ્ટ સ્ટુડિયોમાં ખોલો',
    deleteBtn: 'કેસ દૂર કરો',
    confirmDeleteBtn: 'દૂર કરવાની ખાતરી',
    cancelBtn: 'રદ કરો',

    emptyTitle: 'તમારી ખાનગી કેસ નોંધવહી ખાલી છે',
    emptyDesc:
      'જ્યારે તમે ફરિયાદ સ્ટુડિયોમાં અરજી બનાવો ત્યારે અહીં સાચવો — તારીખ, ઇનવર્ડ નંબર અને રીમાઇન્ડર ફક્ત તમારા ફોનમાં જ રહેશે.',
    emptyFindCta: 'અધિકારી શોધો',
    emptyDraftCta: 'અરજી બનાવો',
  },
  hi: {
    privacyBanner:
      'केवल आपके फ़ोन/ब्राउज़र में निजी रूप से सहेजा गया (localStorage) — कोई लॉगिन नहीं, कोई सर्वर संग्रह नहीं।',
    exportJsonBtn: 'बैकअप निर्यात (JSON)',
    importJsonBtn: 'बैकअप आयात (JSON)',
    importSuccess: 'बैकअप आयात हुआ:',
    importAdded: 'नए जोड़े गए',
    importTotal: 'कुल',
    importErrorPrefix: 'बैकअप आयात नहीं हो सका:',
    replaceDraftBtn: 'फिर दबाएँ: लिखा जा रहा पत्र बदल जाएगा',
    storageFailed: 'सहेजा नहीं गया: फ़ोन का स्टोरेज भरा या बंद है। बैकअप निर्यात करें।',

    filters: {
      all: 'सभी',
      drafted: 'ड्राफ़्ट',
      filed: 'दर्ज',
      escalated: 'उच्च स्तर',
      resolved: 'हल हुआ',
    } as Record<StatusFilter, string>,

    statusLabel: 'मामले की स्थिति',
    escalationDue: 'एस्केलेशन देय — अगले स्तर पर बढ़ें',
    daysRemaining: 'दिन शेष',
    dayRemaining: 'दिन शेष',
    resolvedBadge: 'हल हुआ',

    inwardLabel: 'आधिकारिक आवक / स्वागत / CPGRAMS नं.',
    inwardPlaceholder: 'जैसे: SWG-2026-00412 या GPCB संख्या',
    notesLabel: 'निजी अनुवर्ती नोट्स',
    notesPlaceholder: 'जैसे: तहसील कार्यालय में जमा किया, मुहर लगी पावती सुरक्षित है।',
    saveDetailsBtn: 'विवरण सहेजें',
    savedFeedback: 'सहेजा गया',

    previewShow: 'सहेजा गया पत्र देखें',
    previewHide: 'पत्र छिपाएँ',
    copyLetterBtn: 'पत्र कॉपी करें',
    copiedBtn: 'कॉपी हुआ',
    whatsappBtn: 'व्हाट्सएप साझा',
    openStudioBtn: 'ड्राफ़्ट स्टूडियो में खोलें',
    deleteBtn: 'मामला हटाएँ',
    confirmDeleteBtn: 'हटाने की पुष्टि',
    cancelBtn: 'रद्द करें',

    emptyTitle: 'आपकी निजी केस डायरी अभी खाली है',
    emptyDesc:
      'शिकायत स्टूडियो में पत्र तैयार करते समय इसे यहाँ सहेजें — संदर्भ संख्या, पावती और अनुस्मारक केवल आपके डिवाइस पर सुरक्षित रहेंगे।',
    emptyFindCta: 'अधिकारी खोजें',
    emptyDraftCta: 'पत्र बनाएँ',
  },
};

function downloadJsonFile(filename: string, jsonContent: string) {
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface BoardTrackerTabProps {
  onNavigate: (route: AppRoute) => void;
  onOpenCaseInDraft?: (trackedCase: TrackedCaseRecord) => void;
  /** True when opening a case would discard a letter the citizen has typed. */
  hasTypedDraft?: boolean;
  onCasesChange?: (count: number) => void;
}

export function BoardTrackerTab({
  onNavigate,
  onOpenCaseInDraft,
  hasTypedDraft,
  onCasesChange,
}: BoardTrackerTabProps) {
  const { language } = useLanguage();
  const copy = COPY[language];

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cases, setCases] = useState<TrackedCaseRecord[]>(() => readTrackedCases());
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmOpenId, setConfirmOpenId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedFeedbackId, setSavedFeedbackId] = useState<string | null>(null);
  const [draftEdits, setDraftEdits] = useState<Record<string, { inward: string; notes: string }>>({});
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  // A failure can happen far down the list, so bring a new message into view once.
  useEffect(() => {
    if (banner?.kind === 'err') bannerRef.current?.scrollIntoView({ block: 'center' });
  }, [banner]);

  const issueTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const i of getIssueCategories()) {
      map.set(i.id, i.title[language]);
    }
    return map;
  }, [language, getDataRevision()]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: cases.length,
      drafted: 0,
      filed: 0,
      escalated: 0,
      resolved: 0,
    };
    for (const c of cases) {
      counts[c.status] += 1;
    }
    return counts;
  }, [cases]);

  const filteredCases = useMemo(
    () => (statusFilter === 'all' ? cases : cases.filter((c) => c.status === statusFilter)),
    [cases, statusFilter]
  );

  const getFieldValue = (record: TrackedCaseRecord) => {
    const pending = draftEdits[record.id];
    return {
      inward: pending ? pending.inward : record.userInwardNo ?? '',
      notes: pending ? pending.notes : record.notes ?? '',
    };
  };

  const handleFieldChange = (record: TrackedCaseRecord, key: 'inward' | 'notes', value: string) => {
    const current = getFieldValue(record);
    setDraftEdits((prev) => ({
      ...prev,
      [record.id]: { ...current, [key]: value },
    }));
  };

  const handleSaveDetails = (record: TrackedCaseRecord) => {
    const { inward, notes } = getFieldValue(record);
    let updated: TrackedCaseRecord[];
    try {
      updated = updateTrackedCase(record.id, { userInwardNo: inward, notes });
    } catch {
      // The typed text stays in the form, so nothing the citizen wrote is lost.
      setBanner({ kind: 'err', text: copy.storageFailed });
      return;
    }
    setBanner(null);
    setCases(updated);
    onCasesChange?.(updated.length);
    setSavedFeedbackId(record.id);
    window.setTimeout(() => {
      setSavedFeedbackId((prev) => (prev === record.id ? null : prev));
    }, 2000);
  };

  const handleStatusChange = (id: string, status: TrackedCaseStatus) => {
    let updated: TrackedCaseRecord[];
    try {
      updated = updateTrackedCase(id, { status });
    } catch {
      setBanner({ kind: 'err', text: copy.storageFailed });
      return;
    }
    setBanner(null);
    setCases(updated);
    onCasesChange?.(updated.length);
  };

  const handleDeleteConfirmed = (id: string) => {
    let updated: TrackedCaseRecord[];
    try {
      updated = deleteTrackedCase(id);
    } catch {
      setBanner({ kind: 'err', text: copy.storageFailed });
      return;
    }
    setBanner(null);
    setCases(updated);
    setConfirmDeleteId(null);
    onCasesChange?.(updated.length);
  };

  const handleCopyLetter = async (record: TrackedCaseRecord) => {
    try {
      await navigator.clipboard.writeText(record.letterText);
      setCopiedId(record.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === record.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable.
    }
  };

  const handleExportJson = () => {
    downloadJsonFile('paryavaran-mitra-cases-backup.json', exportTrackedCasesJson());
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importTrackedCasesJson(text);
      const next = readTrackedCases();
      setCases(next);
      onCasesChange?.(next.length);
      setBanner({
        kind: 'ok',
        text: `${copy.importSuccess} +${result.added} ${copy.importAdded} (${result.total} ${copy.importTotal}).`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid backup file.';
      setBanner({ kind: 'err', text: `${copy.importErrorPrefix} ${message}` });
    } finally {
      e.target.value = '';
    }
  };

  const filterOrder: StatusFilter[] = ['all', 'drafted', 'filed', 'escalated', 'resolved'];

  return (
    <div className="space-y-7">
      {/* Privacy Assurance Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#3a5a40]/25 bg-[#eef3ec]/70 px-4 py-3.5 text-xs leading-relaxed text-[#243b28] sm:items-center sm:px-5 sm:text-sm">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#3a5a40] sm:mt-0" aria-hidden="true" />
        <span>{copy.privacyBanner}</span>
      </div>

      {/* Status Filter Pills + Backup Export/Import */}
      <div className="flex flex-col gap-4 border-b border-[#e2e8dd] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label={copy.statusLabel}>
          {filterOrder.map((key) => {
            const active = statusFilter === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(key)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#3a5a40] bg-[#3a5a40] text-[#faf9f6]'
                    : 'border-[#d6ddd0] bg-[#faf9f6] text-[#2c362c] hover:border-[#3a5a40]/45'
                }`}
              >
                <span>{copy.filters[key]}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    active ? 'text-[#e2e8dd]' : 'text-[#5b6c5b]'
                  }`}
                >
                  {statusCounts[key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-[#faf9f6] px-4 text-xs font-medium text-[#2c362c] transition-colors hover:bg-[#f0ebe1] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
            <span>{copy.exportJsonBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-[#faf9f6] px-4 text-xs font-medium text-[#2c362c] transition-colors hover:bg-[#f0ebe1] whitespace-nowrap cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
            <span>{copy.importJsonBtn}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
            aria-label={copy.importJsonBtn}
          />
        </div>
      </div>

      {banner && (
        <div
          ref={bannerRef}
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs font-medium sm:text-sm ${
            banner.kind === 'ok'
              ? 'border-[#3a5a40]/35 bg-[#eef3ec] text-[#243b28]'
              : 'border-[#c87965]/45 bg-[#fdf4f1] text-[#8c4332]'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Empty State */}
      {filteredCases.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#c9d2c1] bg-[#faf9f6] px-6 py-14 text-center sm:px-10">
          <p className="font-editorial text-2xl font-medium text-[#243b28]">
            {copy.emptyTitle}
          </p>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#4a5c4a]">
            {copy.emptyDesc}
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => onNavigate('router')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#3a5a40] px-6 text-sm font-medium text-[#faf9f6] transition-colors hover:bg-[#243b28] cursor-pointer"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>{copy.emptyFindCta}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('draft')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#3a5a40]/35 bg-[#faf9f6] px-6 text-sm font-medium text-[#243b28] transition-colors hover:bg-[#f0ebe1] cursor-pointer"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{copy.emptyDraftCta}</span>
            </button>
          </div>
        </div>
      ) : (
        <ul className="space-y-5">
          {filteredCases.map((record) => {
            const countdown = getEscalationCountdown(record.nextEscalationDate);
            const isResolved = record.status === 'resolved';
            const isExpanded = expandedId === record.id;
            const fields = getFieldValue(record);
            const issueLabel = issueTitleMap.get(record.issueCategoryId) ?? record.issueCategoryId;
            const whatsappUrl = `https://wa.me/?text=${safeEncode(clipText(record.letterText, 1400))}`;

            return (
              <li
                key={record.id}
                className="overflow-hidden rounded-2xl border border-[#e2e8dd] bg-[#faf9f6] shadow-[0_1px_2px_rgba(36,59,40,0.03)]"
              >
                {/* Card Header */}
                <div className="flex flex-col gap-3 border-b border-[#e2e8dd] bg-[#f5f1e9]/55 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-[#d6ddd0] bg-white px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#243b28]">
                        {record.referenceCode}
                      </span>
                      <span className="rounded-full border border-[#d6ddd0] bg-[#f0ebe1] px-2.5 py-0.5 text-[11px] font-medium text-[#3a5a40]">
                        {issueLabel}
                      </span>
                    </div>
                    <h3 className="font-editorial text-lg font-medium leading-snug text-[#243b28] sm:text-xl">
                      {record.authorityName}
                    </h3>
                    <p className="text-xs text-[#4a5c4a]">
                      {record.villageOrLandmark} · {record.createdAt.slice(0, 10)}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    {isResolved ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#588157]/35 bg-[#eef3ec] px-3 py-1 text-xs font-medium text-[#243b28]">
                        <Check className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                        <span>{copy.resolvedBadge}</span>
                      </span>
                    ) : countdown.isOverdue ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c87965]/45 bg-[#fdf4f1] px-3 py-1 text-xs font-medium text-[#a45643]">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{copy.escalationDue}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3a5a40]/25 bg-[#eef3ec] px-3 py-1 text-xs font-medium tabular-nums text-[#243b28]">
                        <Clock className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                        <span>
                          {countdown.daysRemaining}{' '}
                          {countdown.daysRemaining === 1 ? copy.dayRemaining : copy.daysRemaining}
                        </span>
                      </span>
                    )}

                    <label className="sr-only" htmlFor={`status-${record.id}`}>
                      {copy.statusLabel}
                    </label>
                    <select
                      id={`status-${record.id}`}
                      value={record.status}
                      onChange={(e) =>
                        handleStatusChange(record.id, e.target.value as TrackedCaseStatus)
                      }
                      className="min-h-[38px] rounded-full border border-[#d6ddd0] bg-white px-3.5 text-xs font-medium text-[#243b28] focus:border-[#3a5a40] focus:outline-none cursor-pointer"
                    >
                      <option value="drafted">{copy.filters.drafted}</option>
                      <option value="filed">{copy.filters.filed}</option>
                      <option value="escalated">{copy.filters.escalated}</option>
                      <option value="resolved">{copy.filters.resolved}</option>
                    </select>
                  </div>
                </div>

                {/* Inline Editable Inward Number & Notes */}
                <div className="space-y-4 p-5 sm:p-6">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`inward-${record.id}`}
                        className="block text-xs font-medium text-[#2c362c]"
                      >
                        {copy.inwardLabel}
                      </label>
                      <input
                        id={`inward-${record.id}`}
                        type="text"
                        value={fields.inward}
                        onChange={(e) => handleFieldChange(record, 'inward', e.target.value)}
                        onBlur={() => handleSaveDetails(record)}
                        placeholder={copy.inwardPlaceholder}
                        className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-white px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`notes-${record.id}`}
                        className="block text-xs font-medium text-[#2c362c]"
                      >
                        {copy.notesLabel}
                      </label>
                      <input
                        id={`notes-${record.id}`}
                        type="text"
                        value={fields.notes}
                        onChange={(e) => handleFieldChange(record, 'notes', e.target.value)}
                        onBlur={() => handleSaveDetails(record)}
                        placeholder={copy.notesPlaceholder}
                        className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-white px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e2e8dd] pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveDetails(record)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#3a5a40] px-4 text-xs font-medium text-[#faf9f6] transition-colors hover:bg-[#243b28] whitespace-nowrap cursor-pointer"
                      >
                        {savedFeedbackId === record.id && (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {savedFeedbackId === record.id
                            ? copy.savedFeedback
                            : copy.saveDetailsBtn}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : record.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-white px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:bg-[#f0ebe1] whitespace-nowrap cursor-pointer"
                      >
                        <span>{isExpanded ? copy.previewHide : copy.previewShow}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyLetter(record)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-white px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:bg-[#f0ebe1] whitespace-nowrap cursor-pointer"
                      >
                        {copiedId === record.id ? (
                          <Check className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#4a5c4a]" aria-hidden="true" />
                        )}
                        <span>
                          {copiedId === record.id ? copy.copiedBtn : copy.copyLetterBtn}
                        </span>
                      </button>

                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-white px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:bg-[#f0ebe1] whitespace-nowrap"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                        <span>{copy.whatsappBtn}</span>
                      </a>

                      {onOpenCaseInDraft && (
                        <button
                          type="button"
                          onClick={() => {
                            if (hasTypedDraft && confirmOpenId !== record.id) setConfirmOpenId(record.id);
                            else onOpenCaseInDraft(record);
                          }}
                          onBlur={() => setConfirmOpenId(null)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-white px-3.5 text-xs font-medium text-[#243b28] transition-colors hover:bg-[#f0ebe1] cursor-pointer"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                          <span>{confirmOpenId === record.id ? copy.replaceDraftBtn : copy.openStudioBtn}</span>
                        </button>
                      )}
                    </div>

                    {/* Safe two-step delete */}
                    {confirmDeleteId === record.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDeleteConfirmed(record.id)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#a45643] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#884434] whitespace-nowrap cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{copy.confirmDeleteBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="inline-flex min-h-[40px] items-center rounded-full border border-[#d6ddd0] bg-white px-3 text-xs font-medium text-[#4a5c4a] hover:bg-[#f0ebe1] cursor-pointer"
                        >
                          {copy.cancelBtn}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(record.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-white px-3.5 text-xs font-medium text-[#6b4036] transition-colors hover:border-[#c87965]/50 hover:bg-[#fdf4f1] whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copy.deleteBtn}</span>
                      </button>
                    )}
                  </div>

                  {/* Expandable Saved Letter Preview */}
                  {isExpanded && (
                    <div
                      lang={record.letterLanguage === 'en' ? 'en' : 'gu'}
                      className="rounded-xl border border-[#e2e8dd] bg-white p-5 sm:p-6"
                    >
                      <pre className="whitespace-pre-wrap break-words font-sans text-[13px] leading-[1.7] text-[#1f271f]">
                        {record.letterText}
                      </pre>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
