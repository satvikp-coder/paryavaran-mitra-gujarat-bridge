import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { AuthorityRecord, StaleReportIssueType, SupportedLanguage } from '../types/app';
import { saveStaleReport } from '../utils/staleReports';

interface FlagOutdatedModalProps {
  authority: AuthorityRecord;
  language: SupportedLanguage;
  onClose: () => void;
  onSubmitted: (authorityName: string) => void;
}

const MODAL_COPY = {
  en: {
    eyebrow: 'Community Verification',
    title: 'Flag Outdated Contact',
    issueLabel: 'What needs correction?',
    noteLabel: 'Helpful detail (optional)',
    notePlaceholder: 'e.g., New officer name, corrected landline, or moved office floor',
    cancel: 'Cancel',
    failed: 'Not saved: this phone’s storage is full or blocked.',
    submit: 'Save Flag Locally',
    options: [
      { value: 'wrong_phone', label: 'Wrong or disconnected phone number' },
      { value: 'wrong_email', label: 'Bounced or incorrect email address' },
      { value: 'transferred', label: 'Officer transferred / office reorganized' },
      { value: 'broken_link', label: 'Official portal link is broken' },
      { value: 'address_changed', label: 'Office address has changed' },
    ] as Array<{ value: StaleReportIssueType; label: string }>,
    privacyNote: 'Saved on this device for Student Directory Board review (no login needed).',
  },
  gu: {
    eyebrow: 'સમુદાય ચકાસણી',
    title: 'જૂની માહિતીની જાણ કરો',
    issueLabel: 'શું સુધારવાની જરૂર છે?',
    noteLabel: 'વધારાની વિગત (વૈકલ્પિક)',
    notePlaceholder: 'દા.ત., નવો ફોન નંબર, અધિકારી બદલી અથવા નવું સરનામું',
    cancel: 'રદ કરો',
    failed: 'સાચવાયું નથી: ફોનનો સ્ટોરેજ ભરેલો અથવા બંધ છે.',
    submit: 'સ્થાનિક રીતે નોંધો',
    options: [
      { value: 'wrong_phone', label: 'ખોટો અથવા બંધ ફોન નંબર' },
      { value: 'wrong_email', label: 'ખોટું અથવા બંધ ઈમેલ સરનામું' },
      { value: 'transferred', label: 'અધિકારીની બદલી થઈ છે' },
      { value: 'broken_link', label: 'સત્તાવાર વેબસાઇટ લિંક ખુલતી નથી' },
      { value: 'address_changed', label: 'કચેરીનું સરનામું બદલાયું છે' },
    ] as Array<{ value: StaleReportIssueType; label: string }>,
    privacyNote: 'વિદ્યાર્થી ડિરેક્ટરી બોર્ડ માટે તમારા ફોનમાં સાચવાશે (લોગિન જરૂરી નથી).',
  },
  hi: {
    eyebrow: 'सामुदायिक सत्यापन',
    title: 'पुरानी जानकारी की सूचना दें',
    issueLabel: 'क्या सुधार की आवश्यकता है?',
    noteLabel: 'सहायक विवरण (वैकल्पिक)',
    notePlaceholder: 'जैसे: नया फ़ोन नंबर, तबादला या बदला हुआ पता',
    cancel: 'रद्द करें',
    failed: 'सहेजा नहीं गया: फ़ोन का स्टोरेज भरा या बंद है।',
    submit: 'यहाँ सहेजें',
    options: [
      { value: 'wrong_phone', label: 'ग़लत या बंद फ़ोन नंबर' },
      { value: 'wrong_email', label: 'ग़लत या अमान्य ईमेल पता' },
      { value: 'transferred', label: 'अधिकारी का तबादला हो गया है' },
      { value: 'broken_link', label: 'आधिकारिक पोर्टल लिंक टूट गया है' },
      { value: 'address_changed', label: 'कार्यालय का पता बदल गया है' },
    ] as Array<{ value: StaleReportIssueType; label: string }>,
    privacyNote: 'विद्यार्थी डायरेक्टरी बोर्ड की समीक्षा हेतु इस डिवाइस पर सहेजा जाएगा।',
  },
};

export function FlagOutdatedModal({
  authority,
  language,
  onClose,
  onSubmitted,
}: FlagOutdatedModalProps) {
  const copy = MODAL_COPY[language];
  const [issueType, setIssueType] = useState<StaleReportIssueType>('wrong_phone');
  const [note, setNote] = useState('');
  const [failed, setFailed] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  // Take focus on opening, hold the page still, and hand both back on closing.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.querySelector('select')?.focus();
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !panel.current) return;
      const stops = panel.current.querySelectorAll<HTMLElement>('button, select, textarea');
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement === edge || !panel.current.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const saved = saveStaleReport({
      authorityId: authority.id,
      authorityName: authority.officeName,
      issueType,
      note,
    });
    // Never say "saved" when the phone refused to store it.
    if (!saved) {
      setFailed(true);
      return;
    }
    onSubmitted(authority.officeName);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#243b28]/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="flag-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        className="max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl border border-[#e2e8dd] bg-[#faf9f6] p-6 pb-8 shadow-lg sm:rounded-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-[#e2e8dd] pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a45643]">
              {copy.eyebrow}
            </p>
            <h2 id="flag-modal-title" className="font-editorial mt-1 text-xl font-medium text-[#243b28]">
              {copy.title}
            </h2>
            <p className="mt-1 text-xs text-[#4a5c4a]">{authority.officeName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.cancel}
            className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-full text-[#4a5c4a] transition-colors hover:bg-[#f0ebe1] hover:text-[#243b28] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="stale-issue-type"
              className="block text-xs font-medium text-[#2c362c]"
            >
              {copy.issueLabel}
            </label>
            <select
              id="stale-issue-type"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value as StaleReportIssueType)}
              className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-white px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
            >
              {copy.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="stale-issue-note"
              className="block text-xs font-medium text-[#2c362c]"
            >
              {copy.noteLabel}
            </label>
            <textarea
              id="stale-issue-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={copy.notePlaceholder}
              className="mt-1.5 w-full rounded-xl border border-[#d6ddd0] bg-white px-3.5 py-2.5 text-sm text-[#2c362c] placeholder:text-[#7c8c7c] focus:border-[#3a5a40] focus:outline-none"
            />
          </div>

          <p className="text-[11px] leading-relaxed text-[#4a5c4a]">{copy.privacyNote}</p>
          {failed && (
            <p role="alert" className="text-xs font-medium leading-relaxed text-[#8c4332]">
              {copy.failed}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-full border border-[#d6ddd0] bg-[#faf9f6] px-5 text-sm font-medium text-[#4a5c4a] transition-colors hover:bg-[#f0ebe1] cursor-pointer"
            >
              {copy.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[48px] rounded-full bg-[#3a5a40] px-6 text-sm font-medium text-[#faf9f6] transition-colors hover:bg-[#243b28] cursor-pointer"
            >
              {copy.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
