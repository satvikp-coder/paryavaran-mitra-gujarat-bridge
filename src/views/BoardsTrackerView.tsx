import { useEffect, useState } from 'react';
import { NotebookPen, Users } from 'lucide-react';
import { BoardDirectoryTab } from '../components/BoardDirectoryTab';
import { BoardTrackerTab } from '../components/BoardTrackerTab';
import { DataGate } from '../components/DataStates';
import { WorkspaceBanner } from '../components/WorkspaceBanner';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../hooks/useData';
import type { AppRoute, BoardsSubTab, TrackedCaseRecord } from '../types/app';
import { readTrackedCases } from '../utils/caseTracker';
import { getCore } from '../utils/dataLoader';
import { readStaleReports } from '../utils/staleReports';

export interface BoardsTrackerViewProps {
  activeSubTab: BoardsSubTab;
  onChangeSubTab: (tab: BoardsSubTab) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenCaseInDraft?: (trackedCase: TrackedCaseRecord) => void;
  hasTypedDraft?: boolean;
}

export function BoardsTrackerView({
  activeSubTab,
  onChangeSubTab,
  onNavigate,
  onOpenCaseInDraft,
  hasTypedDraft,
}: BoardsTrackerViewProps) {
  const { t } = useLanguage();
  const isDirectory = activeSubTab === 'directory';

  const [flagCount, setFlagCount] = useState(0);
  const [caseCount, setCaseCount] = useState(0);

  useEffect(() => {
    setFlagCount(readStaleReports().length);
    setCaseCount(readTrackedCases().length);
  }, [activeSubTab]);

  // The directory lists every record, so it also needs the district files that hold some.
  const data = useData(
    isDirectory
      ? (getCore()?.meta.districts.filter((d) => d.hasAuthorities).map((d) => d.id) ?? [])
      : []
  );
  const needsReviewCount = getCore()?.meta.directoryStats.needsReview ?? 0;

  return (
    <div className="bg-[#faf8f3]">
      <WorkspaceBanner
        backLabel={t.shellBackHome}
        onBack={() => onNavigate('home')}
        eyebrow={t.boardsShellEyebrow}
        title={t.boardsShellTitle}
        subtitle={t.boardsShellSubtitle}
        bottomSlot={
          <div
            role="tablist"
            aria-label={t.boardsShellTitle}
            className="grid w-full grid-cols-1 gap-1 rounded-2xl border border-[#dde8d0]/20 bg-[#111d14]/65 p-1 backdrop-blur-md sm:inline-flex sm:w-auto sm:rounded-full"
          >
            <button
              type="button"
              role="tab"
              id="tab-directory"
              aria-selected={isDirectory}
              aria-controls="panel-boards"
              onClick={() => onChangeSubTab('directory')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-medium transition-colors sm:rounded-full sm:px-5 sm:text-sm whitespace-nowrap cursor-pointer ${
                isDirectory
                  ? 'bg-[#faf8f3] text-[#111d14]'
                  : 'text-[#dde8d0]/78 hover:text-[#faf8f3]'
              }`}
            >
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.boardsTabDirectory}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                  isDirectory
                    ? 'bg-[#d98a73]/25 text-[#8c4332]'
                    : 'bg-[#d98a73]/20 text-[#f5d5cb]'
                }`}
              >
                {needsReviewCount + flagCount}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-tracker"
              aria-selected={!isDirectory}
              aria-controls="panel-boards"
              onClick={() => onChangeSubTab('tracker')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-medium transition-colors sm:rounded-full sm:px-5 sm:text-sm whitespace-nowrap cursor-pointer ${
                !isDirectory
                  ? 'bg-[#faf8f3] text-[#111d14]'
                  : 'text-[#dde8d0]/78 hover:text-[#faf8f3]'
              }`}
            >
              <NotebookPen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.boardsTabTracker}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                  !isDirectory
                    ? 'bg-[#3a5a40]/18 text-[#18291c]'
                    : 'bg-[#dde8d0]/18 text-[#dde8d0]'
                }`}
              >
                {caseCount}
              </span>
            </button>
          </div>
        }
      />

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
        <section
          id="panel-boards"
          role="tabpanel"
          aria-labelledby={isDirectory ? 'tab-directory' : 'tab-tracker'}
        >
          <div className="mb-7 flex items-baseline justify-between gap-4 border-b border-[#3a5a40]/14 pb-4">
            <h2 className="font-editorial text-2xl font-medium text-[#18291c] sm:text-3xl">
              {isDirectory ? t.directorySlotTitle : t.trackerSlotTitle}
            </h2>
            <span aria-hidden="true" className="font-editorial shrink-0 whitespace-nowrap text-3xl font-medium tabular-nums text-[#3a5a40]/24 sm:text-4xl">
              {isDirectory ? '03' : '04'}
            </span>
          </div>

          {/* The tracker is on-device data: never hide it behind a directory download. */}
          {isDirectory ? (
            <DataGate state={data}>
              <BoardDirectoryTab onFlagsChange={setFlagCount} />
            </DataGate>
          ) : (
            <BoardTrackerTab
              onNavigate={onNavigate}
              onOpenCaseInDraft={onOpenCaseInDraft}
              hasTypedDraft={hasTypedDraft}
              onCasesChange={setCaseCount}
            />
          )}
        </section>
      </div>
    </div>
  );
}
