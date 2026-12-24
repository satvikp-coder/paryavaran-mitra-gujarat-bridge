import { Compass, FileText, Home, Layers } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { AppRoute } from '../types/app';

interface MobileBottomNavProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const MOBILE_ITEMS: ReadonlyArray<{
  route: AppRoute;
  labelKey: 'navHome' | 'navMobileRoute' | 'navMobileDraft' | 'navMobileBoards';
  Icon: typeof Home;
}> = [
  { route: 'home', labelKey: 'navHome', Icon: Home },
  { route: 'router', labelKey: 'navMobileRoute', Icon: Compass },
  { route: 'draft', labelKey: 'navMobileDraft', Icon: FileText },
  { route: 'boards', labelKey: 'navMobileBoards', Icon: Layers },
];

export function MobileBottomNav({ activeRoute, onNavigate }: MobileBottomNavProps) {
  const { t } = useLanguage();

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 pb-safe md:hidden">
      <nav
        aria-label={t.mobileNavAria}
        className="pointer-events-auto mx-auto max-w-md rounded-2xl border border-[#dde8d0]/18 bg-[#142117]/92 text-[#faf8f3] shadow-[0_14px_42px_rgba(17,29,20,0.42)] backdrop-blur-xl"
      >
        <div className="grid grid-cols-4 items-stretch p-1">
          {MOBILE_ITEMS.map(({ route, labelKey, Icon }) => {
            const isActive = activeRoute === route;
            return (
              <button
                key={route}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(route)}
                className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#243b28]/75 text-[#faf8f3]'
                    : 'text-[#dde8d0]/68 hover:text-[#faf8f3]'
                }`}
              >
                <Icon
                  className={`h-[19px] w-[19px] ${isActive ? 'text-[#d98a73]' : ''}`}
                  strokeWidth={isActive ? 2.15 : 1.7}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full leading-none">{t[labelKey]}</span>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 h-1 w-1 rounded-full bg-[#d98a73] transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
