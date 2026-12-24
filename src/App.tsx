import { useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflinePill } from './components/OfflinePill';
import { LanguageProvider } from './context/LanguageContext';
import { useDeviceCapability } from './hooks/useDeviceCapability';
import type { AppRoute, BoardsSubTab, CivicContextDraft, TrackedCaseRecord } from './types/app';
import { AuthorityRouterView } from './views/AuthorityRouterView';
import { BoardsTrackerView } from './views/BoardsTrackerView';
import { ComplaintStudioView } from './views/ComplaintStudioView';
import { HomeView } from './views/HomeView';

function AppShell() {
  const [activeRoute, setActiveRoute] = useState<AppRoute>('home');
  const [boardsSubTab, setBoardsSubTab] = useState<BoardsSubTab>('directory');
  const [civicContext, setCivicContext] = useState<CivicContextDraft>({});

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
    <div className="relative flex min-h-screen flex-col bg-[#faf8f3] text-[#1d261f]">
      {/* Subtle tactile archival cotton paper grain overlay (never captures clicks) */}
      <div className="paper-grain pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 flex min-h-screen flex-col">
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
              onSelectContext={setCivicContext}
              onNavigate={(route) => handleNavigate(route)}
            />
          )}
          {activeRoute === 'draft' && (
            <ComplaintStudioView
              draftContext={civicContext}
              onNavigate={handleNavigate}
            />
          )}
          {activeRoute === 'boards' && (
            <BoardsTrackerView
              activeSubTab={boardsSubTab}
              onChangeSubTab={setBoardsSubTab}
              onNavigate={handleNavigate}
              onOpenCaseInDraft={handleOpenCaseInDraft}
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

export default function App() {
  return (
    <LanguageProvider>
      <AppShell />
    </LanguageProvider>
  );
}
