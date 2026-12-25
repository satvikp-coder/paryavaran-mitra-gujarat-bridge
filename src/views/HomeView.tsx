import { useEffect, useState } from 'react';
import { ArrowRight, Compass, FileText, NotebookPen, Users } from 'lucide-react';
import { AdaptiveHero } from '../components/AdaptiveHero';
import { EmergencyStrip } from '../components/EmergencyStrip';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../hooks/useData';
import { getCore } from '../utils/dataLoader';
import type { AppRoute, BoardsSubTab, HeroRenderMode } from '../types/app';
import { readTrackedCases } from '../utils/caseTracker';
import { readStaleReports } from '../utils/staleReports';

interface HomeViewProps {
  heroMode: HeroRenderMode;
  isAutoSelected: boolean;
  onSelectMode: (mode: HeroRenderMode) => void;
  onNavigate: (route: AppRoute, options?: { boardsTab?: BoardsSubTab }) => void;
  onCanvasError: () => void;
}

const TIMELINE_ITEMS = {
  en: [
    { num: '01', year: '1990s', title: 'Origins', note: 'Ranjitnagar, Panchmahal community crisis sparks grassroots advocacy.' },
    { num: '02', year: '1997', title: 'Founded', note: 'Paryavaran Mitra formalizes in Ahmedabad as an independent civic voice.' },
    { num: '03', year: '2000s', title: 'Public Hearings', note: 'Supporting villagers across EIA hearings, RTI filings, and legal literacy.' },
    { num: '04', year: '2010s', title: 'Policy & Courts', note: 'Documented representations reaching GPCB, statutory boards, and NGT.' },
    { num: '05', year: '2026', title: 'Digital Bridge', note: 'Open 34-district routing & bilingual legal drafting in every phone.' },
  ],
  gu: [
    { num: '01', year: '૧૯૯૦', title: 'મૂળ', note: 'રણજીતનગર, પંચમહાલના સંઘર્ષમાંથી ગ્રામીણ લોકજાગૃતિની શરૂઆત.' },
    { num: '02', year: '૧૯૯૭', title: 'સ્થાપના', note: 'અમદાવાદમાં સ્વતંત્ર પર્યાવરણ સંસ્થા તરીકે પર્યાવરણ મિત્રની સ્થાપના.' },
    { num: '03', year: '૨૦૦૦', title: 'લોકસુનાવણી', note: 'પર્યાવરણ સુનાવણી, RTI અને કાયદાકીય સાક્ષરતામાં ગ્રામજનોને સહયોગ.' },
    { num: '04', year: '૨૦૧૦', title: 'નીતિ અને કોર્ટ', note: 'GPCB, સરકારી બોર્ડ અને NGT સુધી પુરાવા આધારિત રજૂઆતો.' },
    { num: '05', year: '૨૦૨૬', title: 'ડિજિટલ સેતુ', note: '૩૪ જિલ્લાનું માર્ગદર્શન અને દ્વિભાષી અરજી દરેક મોબાઇલમાં.' },
  ],
  hi: [
    { num: '01', year: '1990', title: 'आरंभ', note: 'रंजीत नगर, पंचमहल संकट से जमीनी जन-आंदोलन की शुरुआत।' },
    { num: '02', year: '1997', title: 'स्थापना', note: 'अहमदाबाद में स्वतंत्र नागरिक संस्था के रूप में पर्यावरण मित्र की स्थापना।' },
    { num: '03', year: '2000', title: 'जन-सुनवाई', note: 'पर्यावरण सुनवाई, RTI और कानूनी जागरूकता में ग्रामीणों का साथ।' },
    { num: '04', year: '2010', title: 'नीति व न्यायालय', note: 'GPCB, वैधानिक बोर्डों और NGT तक प्रमाणित प्रतिवेदन।' },
    { num: '05', year: '2026', title: 'डिजिटल सेतु', note: '34 ज़िलों का मार्गदर्शन और द्विभाषी कानूनी ड्राफ़्टिंग हर फ़ोन पर।' },
  ],
};

export function HomeView({
  heroMode,
  isAutoSelected,
  onSelectMode,
  onNavigate,
  onCanvasError,
}: HomeViewProps) {
  const { language, t } = useLanguage();
  const is3d = heroMode === '3d';

  const [savedCaseCount, setSavedCaseCount] = useState(0);
  const [staleFlagCount, setStaleFlagCount] = useState(0);

  useEffect(() => {
    setSavedCaseCount(readTrackedCases().length);
    setStaleFlagCount(readStaleReports().length);
  }, []);

  useData();
  const needsVerificationCount = getCore()?.meta.directoryStats.needsReview ?? '…';

  const steps = [
    { index: '01', title: t.step1Title, desc: t.step1Desc },
    { index: '02', title: t.step2Title, desc: t.step2Desc },
    { index: '03', title: t.step3Title, desc: t.step3Desc },
  ];

  const flagStatusLabel =
    staleFlagCount > 0
      ? `${needsVerificationCount} ${t.board3VerifyLabel} · ${staleFlagCount} ${
          staleFlagCount === 1 && t.board3FlagsLabel === 'flags' ? 'flag' : t.board3FlagsLabel
        }`
      : `${needsVerificationCount} ${t.board3VerifyLabel}`;

  const trackerStatusLabel =
    savedCaseCount > 0
      ? `${savedCaseCount} ${
          savedCaseCount === 1 && t.board4SavedLabel === 'saved cases' ? 'saved case' : t.board4SavedLabel
        }`
      : t.board4EmptyLabel;

  const timeline = TIMELINE_ITEMS[language];
  const cardLiftClass = is3d
    ? 'hover:-translate-y-1 hover:shadow-[0_18px_48px_rgba(17,29,20,0.12)]'
    : 'hover:border-[#3a5a40]/45';

  return (
    <div>
      {/* ── CHAPTER 1: Full-Bleed Dark Archival Forest Hero ─────────────── */}
      <AdaptiveHero
        mode={heroMode}
        isAutoSelected={isAutoSelected}
        onSelectMode={onSelectMode}
        onNavigate={(route) => onNavigate(route)}
        onCanvasError={onCanvasError}
      />

      {/* ── CHAPTER 2: Swiss Editorial Hairline Emergency Ledger ─────────── */}
      <EmergencyStrip />

      {/* ── CHAPTER 3: Asymmetric "How the Bridge Works" (Warm Alabaster) ── */}
      <section className="bg-[#faf8f3]">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28 lg:px-10">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#954d3c]">
                {t.heroEyebrow}
              </p>
              <h2 className="font-editorial text-balance mt-3 text-[clamp(1.9rem,3.8vw,3.15rem)] font-medium leading-[1.1] text-[#18291c]">
                {t.howTitle}
              </h2>
            </div>
            <p className="text-base leading-relaxed text-[#4a5c4a] lg:col-span-5 lg:pb-1">
              {t.howSubtitle}
            </p>
          </div>

          <ol className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {steps.map((step) => (
              <li
                key={step.index}
                className="relative flex flex-col border-t border-[#3a5a40]/22 pt-7"
              >
                <span
                  aria-hidden="true"
                  className="font-editorial pointer-events-none select-none text-[4rem] font-medium leading-none tabular-nums text-[#3a5a40]/18 sm:text-[4.8rem]"
                >
                  {step.index}
                </span>
                <h3 className="font-editorial -mt-2 text-xl font-medium leading-snug text-[#18291c] sm:text-[1.45rem]">
                  {step.title}
                </h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-[#4a5c4a]">
                  {step.desc}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── CHAPTER 4: Asymmetric Luxury Bento Grid (Khadi Linen Sand) ───── */}
      <section className="border-t border-[#3a5a40]/12 bg-[#efe9dc]">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28 lg:px-10">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#954d3c]">
                {t.boardsSectionEyebrow}
              </p>
              <h2 className="font-editorial text-balance mt-3 text-[clamp(1.9rem,3.6vw,3rem)] font-medium leading-[1.1] text-[#18291c]">
                {t.boardsSectionTitle}
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[#4a5c4a]">
              {t.boardsSectionSubtitle}
            </p>
          </div>

          {/* Asymmetric 12-col editorial bento grid */}
          <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
            {/* Board 01 — Featured Deep Archival Forest Card (7 cols) */}
            <button
              type="button"
              onClick={() => onNavigate('router')}
              className={`group relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl border border-[#243b28] bg-[#18291c] p-[min(1.75rem,8vw)] text-left text-[#faf8f3] transition-all duration-300 sm:p-9 lg:col-span-7 cursor-pointer ${
                is3d
                  ? 'hover:-translate-y-1 hover:shadow-[0_22px_54px_rgba(17,29,20,0.28)]'
                  : 'hover:bg-[#1d3222]'
              }`}
            >
              <span
                aria-hidden="true"
                className="font-editorial pointer-events-none select-none absolute bottom-16 right-6 text-[7.5rem] font-medium leading-none text-[#dde8d0]/[0.055] sm:right-9 sm:text-[9.5rem]"
              >
                01
              </span>
              <div className="relative">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#dde8d0]/78">
                    <span className="font-semibold uppercase tracking-[0.14em] text-[#d98a73]">
                      {t.board1Index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.board1Meta}</span>
                  </div>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#dde8d0]/22 bg-[#243b28]/80 text-[#dde8d0]">
                    <Compass className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                  </span>
                </div>
                <h3 className="font-editorial mt-6 text-[1.8rem] font-medium leading-[1.15] text-[#faf8f3] sm:text-[2.2rem]">
                  {t.board1Title}
                </h3>
                <p className="mt-3.5 max-w-lg text-[0.98rem] leading-relaxed text-[#dde8d0]/78">
                  {t.board1Desc}
                </p>
              </div>
              <div className="relative mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#dde8d0]/16 pt-5">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-[#faf8f3]">
                  <span>{t.boardOpenAction}</span>
                  <ArrowRight
                    className="h-4 w-4 text-[#d98a73] transition-transform duration-200 group-hover:translate-x-1.5"
                    aria-hidden="true"
                  />
                </span>
                <span className="rounded-full border border-[#d98a73]/40 bg-[#d98a73]/14 px-3 py-1 text-[11px] font-medium tabular-nums text-[#f5d5cb]">
                  {t.board1LiveLabel}
                </span>
              </div>
            </button>

            {/* Board 02 — Featured Warm Alabaster Stationery Card (5 cols) */}
            <button
              type="button"
              onClick={() => onNavigate('draft')}
              className={`group relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl border border-[#3a5a40]/18 bg-[#faf8f3] p-[min(1.75rem,8vw)] text-left transition-all duration-300 sm:p-9 lg:col-span-5 cursor-pointer ${cardLiftClass}`}
            >
              <span
                aria-hidden="true"
                className="font-editorial pointer-events-none select-none absolute bottom-16 right-6 text-[6.5rem] font-medium leading-none text-[#3a5a40]/[0.055] sm:right-8 sm:text-[8rem]"
              >
                02
              </span>
              <div className="relative">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4a5c4a]">
                    <span className="font-semibold uppercase tracking-[0.14em] text-[#a45643]">
                      {t.board2Index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.board2Meta}</span>
                  </div>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#3a5a40]/18 bg-[#efe9dc] text-[#18291c] transition-colors group-hover:bg-[#18291c] group-hover:text-[#faf8f3]">
                    <FileText className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                  </span>
                </div>
                <h3 className="font-editorial mt-6 text-[1.6rem] font-medium leading-[1.18] text-[#18291c] sm:text-[1.85rem]">
                  {t.board2Title}
                </h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-[#4a5c4a]">
                  {t.board2Desc}
                </p>
              </div>
              <div className="relative mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#3a5a40]/14 pt-5">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-[#18291c]">
                  <span>{t.boardOpenAction}</span>
                  <ArrowRight
                    className="h-4 w-4 text-[#3a5a40] transition-transform duration-200 group-hover:translate-x-1.5"
                    aria-hidden="true"
                  />
                </span>
                <span className="rounded-full border border-[#3a5a40]/20 bg-[#efe9dc]/80 px-3 py-1 text-[11px] font-medium text-[#18291c]">
                  {t.board2LiveLabel}
                </span>
              </div>
            </button>

            {/* Board 03 — Student & Volunteer Directory Board (6 cols) */}
            <button
              type="button"
              onClick={() => onNavigate('boards', { boardsTab: 'directory' })}
              className={`group flex min-h-[235px] flex-col justify-between rounded-3xl border border-[#3a5a40]/16 bg-[#faf8f3] p-7 text-left transition-all duration-300 sm:p-8 lg:col-span-6 cursor-pointer ${cardLiftClass}`}
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4a5c4a]">
                    <span className="font-semibold uppercase tracking-[0.14em] text-[#a45643]">
                      {t.board3Index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.board3Meta}</span>
                  </div>
                  <Users
                    className="h-5 w-5 shrink-0 text-[#588157] transition-colors group-hover:text-[#18291c]"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-editorial mt-4 text-[1.45rem] font-medium leading-snug text-[#18291c] sm:text-[1.6rem]">
                  {t.board3Title}
                </h3>
                <p className="mt-2.5 text-[0.94rem] leading-relaxed text-[#4a5c4a]">
                  {t.board3Desc}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#3a5a40]/14 pt-4">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-[#18291c]">
                  <span>{t.boardOpenAction}</span>
                  <ArrowRight
                    className="h-4 w-4 text-[#3a5a40] transition-transform duration-200 group-hover:translate-x-1.5"
                    aria-hidden="true"
                  />
                </span>
                <span className="rounded-full border border-[#c87965]/40 bg-[#fdf4f1] px-3 py-1 text-[11px] font-medium tabular-nums text-[#a45643]">
                  {flagStatusLabel}
                </span>
              </div>
            </button>

            {/* Board 04 — Personal Case Tracker (6 cols) */}
            <button
              type="button"
              onClick={() => onNavigate('boards', { boardsTab: 'tracker' })}
              className={`group flex min-h-[235px] flex-col justify-between rounded-3xl border border-[#3a5a40]/16 bg-[#f5f1e6] p-7 text-left transition-all duration-300 sm:p-8 lg:col-span-6 cursor-pointer ${cardLiftClass}`}
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4a5c4a]">
                    <span className="font-semibold uppercase tracking-[0.14em] text-[#a45643]">
                      {t.board4Index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.board4Meta}</span>
                  </div>
                  <NotebookPen
                    className="h-5 w-5 shrink-0 text-[#588157] transition-colors group-hover:text-[#18291c]"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-editorial mt-4 text-[1.45rem] font-medium leading-snug text-[#18291c] sm:text-[1.6rem]">
                  {t.board4Title}
                </h3>
                <p className="mt-2.5 text-[0.94rem] leading-relaxed text-[#4a5c4a]">
                  {t.board4Desc}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#3a5a40]/14 pt-4">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-[#18291c]">
                  <span>{t.boardOpenAction}</span>
                  <ArrowRight
                    className="h-4 w-4 text-[#3a5a40] transition-transform duration-200 group-hover:translate-x-1.5"
                    aria-hidden="true"
                  />
                </span>
                <span className="rounded-full border border-[#3a5a40]/20 bg-[#faf8f3] px-3 py-1 text-[11px] font-medium tabular-nums text-[#243b28]">
                  {trackerStatusLabel}
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* ── CHAPTER 5: Deep Forest Heritage & Manifesto Band ─────────────── */}
      <section className="relative overflow-hidden border-t border-[#dde8d0]/14 bg-[#18291c] text-[#faf8f3]">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28 lg:px-10">
          <div className="mx-auto max-w-4xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d98a73]">
              {t.heritageEyebrow}
            </p>
            <blockquote className="font-editorial text-balance mt-6 text-[clamp(1.6rem,3.2vw,2.55rem)] italic leading-[1.35] text-[#faf8f3]">
              “{t.heritageQuote}”
            </blockquote>
            <p className="mt-5 text-xs font-medium uppercase tracking-[0.14em] text-[#dde8d0]/72">
              {t.heritageAttribution}
            </p>
            <p className="mx-auto mt-7 max-w-2xl text-[0.98rem] leading-relaxed text-[#dde8d0]/78">
              {t.heritageBody}
            </p>
          </div>

          {/* Horizontal 5-milestone archival timeline */}
          <ol className="mt-16 grid grid-cols-1 gap-6 border-t border-[#dde8d0]/18 pt-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
            {timeline.map((m) => (
              <li key={m.num} className="relative flex flex-col">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-editorial text-sm font-medium tabular-nums text-[#d98a73]">
                    {m.num}
                  </span>
                  <span className="h-px flex-1 bg-[#dde8d0]/18" aria-hidden="true" />
                  <span className="tabular-nums text-[#dde8d0]/70">{m.year}</span>
                </div>
                <h3 className="font-editorial mt-3 text-lg font-medium text-[#faf8f3]">
                  {m.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#dde8d0]/72">{m.note}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
