import { useCallback, useEffect, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflinePill } from './components/OfflinePill';
import { LanguageProvider } from './context/LanguageContext';
import { useDeviceCapability } from './hooks/useDeviceCapability';
import type { AppRoute, BoardsSubTab, CivicContextDraft, ComplaintFormValues, SupportedLanguage, TrackedCaseRecord } from './types/app';
import { DRAFT_KEY, hasTypedText, mergeSelection, readDraft, readSelection, SELECTION_KEY, writeSession } from './utils/studioDraft';
import { AuthorityRouterView } from './views/AuthorityRouterView';
import { BoardsTrackerView } from './views/BoardsTrackerView';
import { ComplaintStudioView } from './views/ComplaintStudioView';
import { HomeView } from './views/HomeView';

/** The tab lives in the address, so the phone's Back button steps through tabs instead of leaving. */
function routeFromAddress(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const name = window.location.hash.slice(1);
  return name === 'router' || name === 'draft' || name === 'boards' ? name : 'home';
}

function AppShell() {
  const [activeRoute, setRoute] = useState<AppRoute>(routeFromAddress);

  useEffect(() => {
    const onPop = () => setRoute(routeFromAddress());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const setActiveRoute = (route: AppRoute) => {
    if (route !== activeRoute) {
      const address = route === 'home' ? window.location.pathname + window.location.search : `#${route}`;
      window.history.pushState(null, '', address);
    }
    setRoute(route);
  };
  const [boardsSubTab, setBoardsSubTab] = useState<BoardsSubTab>('directory');
  // One place and issue shared by the router and the letter studio; the letter itself survives
  // section switches. Neither is read by the first (home) render, so hydration is unaffected.
  const [civicContext, setCivicContext] = useState<CivicContextDraft>(() =>
    typeof window === 'undefined' ? {} : readSelection()
  );
  const studioDraft = useRef<ComplaintFormValues | null | undefined>(undefined);
  if (studioDraft.current === undefined) studioDraft.current = typeof window === 'undefined' ? null : readDraft();

  useEffect(() => writeSession(SELECTION_KEY, civicContext), [civicContext]);
  const updateContext = useCallback(
    (patch: CivicContextDraft) => setCivicContext((prev) => mergeSelection(prev, patch)),
    []
  );
  const keepDraft = useCallback((values: ComplaintFormValues) => {
    studioDraft.current = values;
    // An anonymous letter leaves no name or number behind in the browser's storage.
    writeSession(DRAFT_KEY, values.isAnonymous ? { ...values, applicantName: '', applicantContact: '' } : values);
  }, []);

  const {
    activeMode,
    isAutoSelected,
    setModeOverride,
    markCanvasError,
  } = useDeviceCapability();

  const handleNavigate = (route: AppRoute, options?: { boardsTab?: BoardsSubTab }) => {
    if (options?.boardsTab) {
      setBoardsSubTab(options.boardsTab);
    }
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenCaseInDraft = (trackedCase: TrackedCaseRecord) => {
    // A saved case starts its own letter: another complaint's facts must never travel with it.
    // The tracker asks before this discards typed text.
    studioDraft.current = null;
    writeSession(DRAFT_KEY, null);
    setCivicContext({
      districtId: trackedCase.districtId,
      talukaId: trackedCase.talukaId,
      villageName: trackedCase.villageOrLandmark,
      issueCategoryId: trackedCase.issueCategoryId,
      authorityId: trackedCase.authorityId,
    });
    setActiveRoute('draft');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#faf8f3] text-[#1d261f]">
      {/* Subtle tactile archival cotton paper grain overlay (never captures clicks) */}
      <div className="paper-grain pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 flex min-h-dvh flex-col">
        <Header activeRoute={activeRoute} onNavigate={(route) => handleNavigate(route)} />

        <main className="flex-1">
          {activeRoute === 'home' && (
            <HomeView
              heroMode={activeMode}
              isAutoSelected={isAutoSelected}
              onSelectMode={setModeOverride}
              onNavigate={handleNavigate}
              onCanvasError={markCanvasError}
            />
          )}
          {activeRoute === 'router' && (
            <AuthorityRouterView
              initialContext={civicContext}
              onSelectContext={updateContext}
              onNavigate={(route) => handleNavigate(route)}
            />
          )}
          {activeRoute === 'draft' && (
            <ComplaintStudioView
              draftContext={civicContext}
              savedDraft={studioDraft.current}
              onDraftChange={keepDraft}
              onSelectContext={updateContext}
              onNavigate={handleNavigate}
            />
          )}
          {activeRoute === 'boards' && (
            <BoardsTrackerView
              activeSubTab={boardsSubTab}
              onChangeSubTab={setBoardsSubTab}
              onNavigate={handleNavigate}
              onOpenCaseInDraft={handleOpenCaseInDraft}
              hasTypedDraft={hasTypedText(studioDraft.current)}
            />
          )}
        </main>

        <OfflinePill />

        <Footer onNavigate={(route) => handleNavigate(route)} />

        <MobileBottomNav activeRoute={activeRoute} onNavigate={(route) => handleNavigate(route)} />
      </div>
    </div>
  );
}

export default function App({ initialLanguage }: { initialLanguage?: SupportedLanguage }) {
  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <AppShell />
    </LanguageProvider>
  );
}
