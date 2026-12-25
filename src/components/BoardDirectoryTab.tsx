import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { departmentLabel } from '../utils/departmentLabels';
import { verificationNoteText } from '../utils/verificationNotes';
import type {
  AuthorityRecord,
  StaleContactReport,
  StaleReportIssueType,
} from '../types/app';
import {
  formatAuthorityForClipboard,
  getAllAuthorities,
  getDistricts,
  getIgodPortalUrl,
} from '../utils/routingEngine';
import {
  deleteStaleReport,
  formatStaleReportsForSheetsCsv,
  readStaleReports,
} from '../utils/staleReports';
import { getCore, getDistrictData } from '../utils/dataLoader';
import { buildGapRows, formatGapListCsv } from '../utils/gapReport';
import { FlagOutdatedModal } from './FlagOutdatedModal';

type DirectoryFilter =
  | 'all'
  | 'verified'
  | 'needs_review'
  | 'gj-panchmahal'
  | 'gj-ahmedabad'
  | 'state_central';

const COPY = {
  en: {
    kpiDistrictsTitle: 'Gujarat Districts',
    kpiDistrictsSub: '2 Deep Pilots: Panchmahal & Ahmedabad',
    kpiVerifiedTitle: 'Verified Contacts',
    kpiVerifiedSub: 'Ready for citizen routing',
    kpiPendingTitle: 'Pending Verification',
    kpiPendingSub: 'Needs live student check',
    kpiFlagsTitle: 'Local Outdated Flags',
    kpiFlagsSub: 'Saved on this device',

    searchPlaceholder: 'Search designation, office, district, phone, or email...',
    searchLabel: 'Search authorities',
    clearSearch: 'Clear',

    filters: {
      all: 'All',
      verified: 'Verified',
      needs_review: 'Needs Verification',
      'gj-panchmahal': 'Panchmahal',
      'gj-ahmedabad': 'Ahmedabad',
      state_central: 'State & Central',
    } as Record<DirectoryFilter, string>,

    ledgerHeading: 'Authority Verification Ledger',
    ledgerSub: 'Showing',
    ledgerOf: 'of',
    ledgerRecords: 'records',
    emptySearch: 'No authorities match your current search and filter.',
    resetFilters: 'Reset filters',

    statusVerified: 'Verified',
    statusNeedsReview: 'Verify Live',
    scopeStateCentral: 'State / Central / NGO',
    lastVerifiedLabel: 'Last checked:',
    copyBtn: 'Copy Contact',
    copiedBtn: 'Copied',
    portalBtn: 'Open Portal',
    flagBtn: 'Flag Outdated',
    flagSavedToast: 'Saved outdated flag locally for:',

    triageHeading: 'Citizen Stale-Contact Triage Queue',
    triageSub: 'Flags submitted from Find Authority or this board, ready for Google Sheets sync.',
    exportCsvBtn: 'Export Flags (CSV)',
    gapCsvBtn: 'Export Verification Gap List (CSV)',
    emptyTriage: 'No outdated contact flags recorded on this device yet.',
    dismissBtn: 'Dismiss / Mark Synced',
    issueTypeLabels: {
      wrong_phone: 'Wrong Phone',
      wrong_email: 'Wrong Email',
      transferred: 'Officer Transferred',
      broken_link: 'Broken Link',
      address_changed: 'Address Changed',
    } as Record<StaleReportIssueType, string>,

    districtsHeading: '34-District Expansion Progress',
    districtsSub: 'Deep Pilots (2) · Official Portal Linked (32)',
    showDistricts: 'View All 34 Districts',
    hideDistricts: 'Hide District List',
    deepPilotBadge: 'Deep Pilot',
    portalLinkedBadge: 'Portal Linked',
    newlyFormedBadge: 'New District',
    visitPortal: 'Portal',
  },
  gu: {
    kpiDistrictsTitle: 'ગુજરાતના જિલ્લા',
    kpiDistrictsSub: '૨ ઊંડા પાયલોટ: પંચમહાલ અને અમદાવાદ',
    kpiVerifiedTitle: 'ચકાસાયેલ સંપર્કો',
    kpiVerifiedSub: 'નાગરિક માર્ગદર્શન માટે તૈયાર',
    kpiPendingTitle: 'ચકાસણી બાકી',
    kpiPendingSub: 'વિદ્યાર્થી લાઇવ તપાસ જરૂરી',
    kpiFlagsTitle: 'સ્થાનિક ફ્લેગ',
    kpiFlagsSub: 'આ ફોનમાં નોંધાયેલા',

    searchPlaceholder: 'હોદ્દો, કચેરી, જિલ્લો, ફોન અથવા ઈમેલ શોધો...',
    searchLabel: 'કચેરી શોધો',
    clearSearch: 'સાફ કરો',

    filters: {
      all: 'બધા',
      verified: 'ચકાસાયેલ',
      needs_review: 'ચકાસણી બાકી',
      'gj-panchmahal': 'પંચમહાલ',
      'gj-ahmedabad': 'અમદાવાદ',
      state_central: 'રાજ્ય અને કેન્દ્ર',
    } as Record<DirectoryFilter, string>,

    ledgerHeading: 'અધિકારી ચકાસણી રજિસ્ટર',
    ledgerSub: 'કુલ',
    ledgerOf: 'માંથી',
    ledgerRecords: 'નોંધો',
    emptySearch: 'તમારી શોધ મુજબ કોઈ કચેરી મળી નથી.',
    resetFilters: 'ફિલ્ટર રીસેટ કરો',

    statusVerified: 'ચકાસાયેલ',
    statusNeedsReview: 'લાઇવ ચકાસો',
    scopeStateCentral: 'રાજ્ય / કેન્દ્ર / સંસ્થા',
    lastVerifiedLabel: 'છેલ્લી ચકાસણી:',
    copyBtn: 'સંપર્ક કોપી કરો',
    copiedBtn: 'કોપી થયો',
    portalBtn: 'પોર્ટલ ખોલો',
    flagBtn: 'જૂની માહિતી જણાવો',
    flagSavedToast: 'આ કચેરી માટે ફ્લેગ સાચવાયો:',

    triageHeading: 'જૂની માહિતીના ફ્લેગ કતાર',
    triageSub: 'આ ઉપકરણમાં નોંધાયેલા સુધારા સૂચનો — માસ્ટર શીટ માટે CSV ડાઉનલોડ કરો.',
    exportCsvBtn: 'ફ્લેગ CSV નિકાસ',
    gapCsvBtn: 'ચકાસણી બાકી યાદી નિકાસ (CSV)',
    emptyTriage: 'હજુ સુધી કોઈ જૂની માહિતીનો ફ્લેગ નોંધાયો નથી.',
    dismissBtn: 'દૂર કરો / સિંક થયું',
    issueTypeLabels: {
      wrong_phone: 'ખોટો ફોન',
      wrong_email: 'ખોટો ઈમેલ',
      transferred: 'અધિકારી બદલી',
      broken_link: 'તૂટેલી લિંક',
      address_changed: 'સરનામું બદલાયું',
    } as Record<StaleReportIssueType, string>,

    districtsHeading: '૩૪ જિલ્લા વિસ્તરણ પ્રગતિ',
    districtsSub: 'ઊંડા પાયલોટ (૨) · સત્તાવાર પોર્ટલ લિંક (૩૨)',
    showDistricts: 'બધા ૩૪ જિલ્લા જુઓ',
    hideDistricts: 'જિલ્લા યાદી છુપાવો',
    deepPilotBadge: 'ઊંડો પાયલોટ',
    portalLinkedBadge: 'પોર્ટલ લિંક',
    newlyFormedBadge: 'નવો જિલ્લો',
    visitPortal: 'પોર્ટલ',
  },
  hi: {
    kpiDistrictsTitle: 'गुजरात के ज़िले',
    kpiDistrictsSub: '2 गहन पायलट: पंचमहल और अहमदाबाद',
    kpiVerifiedTitle: 'सत्यापित संपर्क',
    kpiVerifiedSub: 'नागरिक रूटिंग हेतु तैयार',
    kpiPendingTitle: 'सत्यापन शेष',
    kpiPendingSub: 'विद्यार्थी लाइव जाँच आवश्यक',
    kpiFlagsTitle: 'स्थानीय फ़्लैग',
    kpiFlagsSub: 'इस डिवाइस पर सहेजे गए',

    searchPlaceholder: 'पद, कार्यालय, ज़िला, फ़ोन या ईमेल खोजें...',
    searchLabel: 'कार्यालय खोजें',
    clearSearch: 'साफ़ करें',

    filters: {
      all: 'सभी',
      verified: 'सत्यापित',
      needs_review: 'सत्यापन शेष',
      'gj-panchmahal': 'पंचमहल',
      'gj-ahmedabad': 'अहमदाबाद',
      state_central: 'राज्य और केंद्र',
    } as Record<DirectoryFilter, string>,

    ledgerHeading: 'अधिकारी सत्यापन रजिस्टर',
    ledgerSub: 'कुल',
    ledgerOf: 'में से',
    ledgerRecords: 'रिकॉर्ड',
    emptySearch: 'आपकी खोज से मेल खाने वाला कोई कार्यालय नहीं मिला।',
    resetFilters: 'फ़िल्टर रीसेट करें',

    statusVerified: 'सत्यापित',
    statusNeedsReview: 'लाइव जाँचें',
    scopeStateCentral: 'राज्य / केंद्र / संस्था',
    lastVerifiedLabel: 'अंतिम जाँच:',
    copyBtn: 'संपर्क कॉपी करें',
    copiedBtn: 'कॉपी हुआ',
    portalBtn: 'पोर्टल खोलें',
    flagBtn: 'पुरानी जानकारी बताएँ',
    flagSavedToast: 'इस कार्यालय हेतु फ़्लैग सहेजा गया:',

    triageHeading: 'पुरानी जानकारी फ़्लैग कतार',
    triageSub: 'नागरिकों द्वारा भेजे गए सुधार सुझाव — मास्टर शीट हेतु CSV डाउनलोड करें।',
    exportCsvBtn: 'फ़्लैग CSV निर्यात',
    gapCsvBtn: 'सत्यापन बाकी सूची निर्यात (CSV)',
    emptyTriage: 'इस डिवाइस पर अभी कोई फ़्लैग दर्ज नहीं है।',
    dismissBtn: 'हटाएँ / सिंक पूर्ण',
    issueTypeLabels: {
      wrong_phone: 'ग़लत फ़ोन',
      wrong_email: 'ग़लत ईमेल',
      transferred: 'अधिकारी तबादला',
      broken_link: 'टूटा लिंक',
      address_changed: 'पता बदला',
    } as Record<StaleReportIssueType, string>,

    districtsHeading: '34-ज़िला विस्तार प्रगति',
    districtsSub: 'गहन पायलट (2) · आधिकारिक पोर्टल लिंक (32)',
    showDistricts: 'सभी 34 ज़िले देखें',
    hideDistricts: 'ज़िला सूची छिपाएँ',
    deepPilotBadge: 'गहन पायलट',
    portalLinkedBadge: 'पोर्टल लिंक',
    newlyFormedBadge: 'नया ज़िला',
    visitPortal: 'पोर्टल',
  },
};

function triggerTextDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface BoardDirectoryTabProps {
  onFlagsChange?: (count: number) => void;
}

export function BoardDirectoryTab({ onFlagsChange }: BoardDirectoryTabProps) {
  const { language } = useLanguage();
  const copy = COPY[language];

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DirectoryFilter>('all');
  const [staleReports, setStaleReports] = useState<StaleContactReport[]>(() => readStaleReports());
  const [flagTarget, setFlagTarget] = useState<AuthorityRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [districtsExpanded, setDistrictsExpanded] = useState(false);

  // Mounted only after DataGate has loaded every directory district.
  const authorities = useMemo(() => getAllAuthorities(), []);
  const districts = useMemo(() => getDistricts(), []);
  const verifiedCount = authorities.filter((a) => a.verificationStatus === 'verified').length;
  const needsReviewCount = authorities.length - verifiedCount;

  const districtNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of districts) {
      map.set(d.id, d.name[language]);
    }
    return map;
  }, [language, districts]);

  const filteredAuthorities = useMemo(() => {
    const q = query.trim().toLowerCase();
    return authorities.filter((a) => {
      if (filter === 'verified' && a.verificationStatus !== 'verified') return false;
      if (filter === 'needs_review' && a.verificationStatus !== 'needs_review') return false;
      if (filter === 'gj-panchmahal' && a.districtId !== 'gj-panchmahal') return false;
      if (filter === 'gj-ahmedabad' && a.districtId !== 'gj-ahmedabad') return false;
      if (filter === 'state_central' && a.districtId) return false;

      if (!q) return true;
      const distName = a.districtId ? districtNameMap.get(a.districtId) ?? '' : '';
      const haystack = [
        a.officeName,
        a.designation.en,
        a.designation.gu,
        a.designation.hi,
        a.department,
        departmentLabel(a.department, language),
        a.address ?? '',
        distName,
        ...a.phones,
        ...a.emails,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [authorities, filter, query, districtNameMap, language]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleCopyAuthority = async (authority: AuthorityRecord) => {
    try {
      await navigator.clipboard.writeText(formatAuthorityForClipboard(authority, language));
      setCopiedId(authority.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === authority.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts.
    }
  };

  const handleFlagSubmitted = (authorityName: string) => {
    const refreshed = readStaleReports();
    setStaleReports(refreshed);
    onFlagsChange?.(refreshed.length);
    showToast(`${copy.flagSavedToast} ${authorityName}`);
  };

  const handleDismissReport = (id: string) => {
    const next = deleteStaleReport(id);
    setStaleReports(next);
    onFlagsChange?.(next.length);
  };

  const handleExportGaps = () => {
    const loaded = districts.flatMap((d) => getDistrictData(d.id) ?? []);
    triggerTextDownload('paryavaran-mitra-verification-gaps.csv', formatGapListCsv(buildGapRows(getCore()!, loaded)), 'text/csv;charset=utf-8');
  };

  const handleExportCsv = () => {
    const csv = formatStaleReportsForSheetsCsv(staleReports);
    triggerTextDownload(
      'paryavaran-mitra-stale-flags.csv',
      csv,
      'text/csv;charset=utf-8'
    );
  };

  const filterKeys: DirectoryFilter[] = [
    'all',
    'verified',
    'needs_review',
    'gj-panchmahal',
    'gj-ahmedabad',
    'state_central',
  ];

  return (
    <div className="space-y-10">
      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-[#3a5a40]/35 bg-[#faf9f6] px-4 py-3 text-sm font-medium text-[#243b28] shadow-xs"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3a5a40]" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. Editorial KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-4">
        <div className="rounded-2xl border border-[#e2e8dd] bg-[#faf9f6] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4a5c4a]">
            {copy.kpiDistrictsTitle}
          </p>
          <p className="font-editorial mt-2 text-3xl font-medium tabular-nums text-[#243b28] sm:text-4xl">
            {districts.length}
          </p>
          <p className="mt-1.5 text-xs text-[#4a5c4a]">{copy.kpiDistrictsSub}</p>
        </div>

        <div className="rounded-2xl border border-[#e2e8dd] bg-[#faf9f6] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4a5c4a]">
            {copy.kpiVerifiedTitle}
          </p>
          <p className="font-editorial mt-2 text-3xl font-medium tabular-nums text-[#3a5a40] sm:text-4xl">
            {verifiedCount}
          </p>
          <p className="mt-1.5 text-xs text-[#4a5c4a]">{copy.kpiVerifiedSub}</p>
        </div>

        <div className="rounded-2xl border border-[#c87965]/40 bg-[#fdf7f5] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#a45643]">
            {copy.kpiPendingTitle}
          </p>
          <p className="font-editorial mt-2 text-3xl font-medium tabular-nums text-[#a45643] sm:text-4xl">
            {needsReviewCount}
          </p>
          <p className="mt-1.5 text-xs text-[#7c5045]">{copy.kpiPendingSub}</p>
        </div>

        <div className="rounded-2xl border border-[#e2e8dd] bg-[#f0ebe1]/65 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4a5c4a]">
            {copy.kpiFlagsTitle}
          </p>
          <p className="font-editorial mt-2 text-3xl font-medium tabular-nums text-[#243b28] sm:text-4xl">
            {staleReports.length}
          </p>
          <p className="mt-1.5 text-xs text-[#4a5c4a]">{copy.kpiFlagsSub}</p>
        </div>
      </div>

      {/* 2. Search & Filter Toolbar */}
      <div className="space-y-4 rounded-2xl border border-[#e2e8dd] bg-[#f0ebe1]/50 p-4 sm:p-5">
        <div className="relative">
          <label htmlFor="directory-search" className="sr-only">
            {copy.searchLabel}
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a5c4a]"
            aria-hidden="true"
          />
          <input
            id="directory-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] pl-11 pr-12 text-sm text-[#2c362c] placeholder:text-[#6f7e6f] focus:border-[#3a5a40] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={copy.clearSearch}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#4a5c4a] hover:bg-[#f0ebe1] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label={copy.ledgerHeading}>
          {filterKeys.map((key) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(key)}
                className={`min-h-[38px] rounded-full border px-3.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#3a5a40] bg-[#3a5a40] text-[#faf9f6]'
                    : 'border-[#d6ddd0] bg-[#faf9f6] text-[#2c362c] hover:border-[#3a5a40]/50'
                }`}
              >
                {copy.filters[key]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleExportGaps}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#3a5a40]/35 bg-[#faf9f6] px-5 text-xs font-medium text-[#243b28] transition-colors hover:bg-[#f0ebe1] sm:w-auto cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{copy.gapCsvBtn}</span>
        </button>
      </div>

      {/* 3. Authority Verification Ledger */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e2e8dd] pb-3">
          <h3 className="font-editorial text-xl font-medium text-[#243b28] sm:text-2xl">
            {copy.ledgerHeading}
          </h3>
          <p className="text-xs tabular-nums text-[#4a5c4a]">
            {copy.ledgerSub} {filteredAuthorities.length} {copy.ledgerOf} {authorities.length}{' '}
            {copy.ledgerRecords}
          </p>
        </div>

        {filteredAuthorities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d6ddd0] bg-[#faf9f6] p-8 text-center">
            <p className="text-sm text-[#4a5c4a]">{copy.emptySearch}</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="mt-4 inline-flex min-h-[42px] items-center rounded-full border border-[#3a5a40]/35 px-4 text-xs font-medium text-[#243b28] hover:bg-[#f0ebe1] cursor-pointer"
            >
              {copy.resetFilters}
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#e2e8dd] overflow-hidden rounded-2xl border border-[#e2e8dd] bg-[#faf9f6]">
            {filteredAuthorities.map((authority) => {
              const isVerified = authority.verificationStatus === 'verified';
              const scopeLabel = authority.districtId
                ? districtNameMap.get(authority.districtId) ?? authority.districtId
                : copy.scopeStateCentral;
              const isCopied = copiedId === authority.id;

              return (
                <li
                  key={authority.id}
                  className="p-5 transition-colors hover:bg-[#f7f4ee]/65 sm:p-6"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            isVerified
                              ? 'border-[#588157]/35 bg-[#eef3ec] text-[#243b28]'
                              : 'border-[#c87965]/45 bg-[#fdf4f1] text-[#a45643]'
                          }`}
                        >
                          {isVerified ? (
                            <CheckCircle2 className="h-3 w-3 text-[#3a5a40]" aria-hidden="true" />
                          ) : (
                            <AlertCircle className="h-3 w-3 text-[#a45643]" aria-hidden="true" />
                          )}
                          <span>{isVerified ? copy.statusVerified : copy.statusNeedsReview}</span>
                        </span>

                        <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#4a5c4a]">
                          {scopeLabel}
                        </span>
                        <span className="text-[11px] tabular-nums text-[#5b6c5b]">
                          {copy.lastVerifiedLabel} {authority.lastVerifiedDate}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-editorial text-lg font-medium leading-snug text-[#243b28]">
                          {authority.officeName}
                        </h4>
                        <p className="text-xs text-[#4a5c4a]">
                          {authority.designation[language]} · {departmentLabel(authority.department, language)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#2c362c]">
                        {authority.phones.map((phone) => (
                          <a
                            key={phone}
                            href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                            className="font-medium tabular-nums text-[#3a5a40] hover:underline"
                          >
                            {phone}
                          </a>
                        ))}
                        {authority.emails.map((email) => (
                          <a
                            key={email}
                            href={`mailto:${email}`}
                            className="break-all text-[#4a5c4a] hover:text-[#243b28] hover:underline"
                          >
                            {email}
                          </a>
                        ))}
                      </div>

                      {authority.verificationNote && (
                        <p className="rounded-lg border border-[#c87965]/25 bg-[#fdf7f5] px-3 py-2 text-xs leading-relaxed text-[#6b4036]">
                          {verificationNoteText(authority.verificationNote, language)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
                      <button
                        type="button"
                        onClick={() => handleCopyAuthority(authority)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-white px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:bg-[#f0ebe1] whitespace-nowrap cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#4a5c4a]" aria-hidden="true" />
                        )}
                        <span>{isCopied ? copy.copiedBtn : copy.copyBtn}</span>
                      </button>

                      {authority.portalUrl && (
                        <a
                          href={authority.portalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-white px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:bg-[#f0ebe1] whitespace-nowrap"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                          <span>{copy.portalBtn}</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => setFlagTarget(authority)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#c87965]/40 bg-[#fdf7f5] px-3.5 text-xs font-medium text-[#8c4332] transition-colors hover:bg-[#f9eae5] whitespace-nowrap cursor-pointer"
                      >
                        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copy.flagBtn}</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* 4. Citizen Stale-Contact Triage Queue */}
      <div className="space-y-4 rounded-2xl border border-[#e2e8dd] bg-[#f0ebe1]/45 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-editorial text-xl font-medium text-[#243b28]">
              {copy.triageHeading}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#4a5c4a]">{copy.triageSub}</p>
          </div>
          <button
            type="button"
            disabled={staleReports.length === 0}
            onClick={handleExportCsv}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#3a5a40] px-4 text-xs font-medium text-[#faf9f6] transition-colors hover:bg-[#243b28] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.exportCsvBtn}</span>
          </button>
        </div>

        {staleReports.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#d6ddd0] bg-[#faf9f6]/70 p-5 text-center text-xs text-[#4a5c4a]">
            {copy.emptyTriage}
          </p>
        ) : (
          <ul className="space-y-2.5">
            {staleReports.map((report) => (
              <li
                key={report.id}
                className="flex flex-col gap-3 rounded-xl border border-[#e2e8dd] bg-[#faf9f6] p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#c87965]/40 bg-[#fdf4f1] px-2.5 py-0.5 text-[11px] font-medium text-[#a45643]">
                      {copy.issueTypeLabels[report.issueType]}
                    </span>
                    <span className="text-[11px] tabular-nums text-[#5b6c5b]">
                      {report.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#243b28]">{report.authorityName}</p>
                  {report.note && (
                    <p className="text-xs leading-relaxed text-[#4a5c4a]">{report.note}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDismissReport(report.id)}
                  className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#d6ddd0] bg-white px-3.5 text-xs font-medium text-[#4a5c4a] transition-colors hover:border-[#a45643]/40 hover:text-[#a45643] whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.dismissBtn}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 5. Collapsible 34-District Expansion Progress Strip */}
      <div className="rounded-2xl border border-[#e2e8dd] bg-[#faf9f6]">
        <button
          type="button"
          aria-expanded={districtsExpanded}
          onClick={() => setDistrictsExpanded((prev) => !prev)}
          className="flex w-full min-h-[64px] items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#f5f1e9]/60 cursor-pointer sm:px-6"
        >
          <div>
            <h3 className="font-editorial text-lg font-medium text-[#243b28] sm:text-xl">
              {copy.districtsHeading}
            </h3>
            <p className="mt-0.5 text-xs text-[#4a5c4a]">{copy.districtsSub}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-[#f0ebe1]/75 px-3.5 py-1.5 text-xs font-medium text-[#243b28]">
            <span>{districtsExpanded ? copy.hideDistricts : copy.showDistricts}</span>
            {districtsExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </span>
        </button>

        {districtsExpanded && (
          <div className="border-t border-[#e2e8dd] p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {districts.map((d) => (
                <div
                  key={d.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-xs ${
                    d.isPilot
                      ? 'border-[#3a5a40]/35 bg-[#eef3ec]/70'
                      : 'border-[#e2e8dd] bg-[#faf9f6]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#243b28]">{d.name[language]}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span
                        className={
                          d.isPilot ? 'font-semibold text-[#3a5a40]' : 'text-[#5b6c5b]'
                        }
                      >
                        {d.isPilot ? copy.deepPilotBadge : copy.portalLinkedBadge}
                      </span>
                      {d.isNewlyFormed && (
                        <span className="text-[#a45643]">· {copy.newlyFormedBadge}</span>
                      )}
                    </div>
                  </div>
                  <a
                    href={d.portalUrl ?? getIgodPortalUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#d6ddd0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3a5a40] hover:bg-[#f0ebe1]"
                  >
                    <span>{copy.visitPortal}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {flagTarget && (
        <FlagOutdatedModal
          authority={flagTarget}
          language={language}
          onClose={() => setFlagTarget(null)}
          onSubmitted={handleFlagSubmitted}
        />
      )}
    </div>
  );
}
