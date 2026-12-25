import { useEffect, useState } from 'react';
import { Phone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { AppRoute } from '../types/app';
import { LanguageSwitcher } from './LanguageSwitcher';

interface HeaderProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const NAV_ITEMS: ReadonlyArray<{
  route: AppRoute;
  labelKey: 'navHome' | 'navFindAuthority' | 'navDraftLetter' | 'navBoards';
}> = [
  { route: 'home', labelKey: 'navHome' },
  { route: 'router', labelKey: 'navFindAuthority' },
  { route: 'draft', labelKey: 'navDraftLetter' },
  { route: 'boards', labelKey: 'navBoards' },
];

export function Header({ activeRoute, onNavigate }: HeaderProps) {
  const { t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Floating dark-emerald glass at top (every view opens with a dark archival band!)
  const isDarkSurface = !scrolled;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        isDarkSurface
          ? 'border-b border-[#dde8d0]/12 bg-[#111d14]/60 text-[#faf8f3] backdrop-blur-xl'
          : 'border-b border-[#3a5a40]/14 bg-[#faf8f3]/92 text-[#1d261f] shadow-[0_6px_28px_rgba(17,29,20,0.06)] backdrop-blur-xl'
      }`}
    >
      <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 sm:px-8 md:min-h-[74px] lg:gap-8 lg:px-10">
        {/* Refined Lora brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="flex flex-col">
            <span
              className={`font-editorial text-[1.08rem] font-medium leading-none tracking-tight sm:text-[1.22rem] transition-colors ${
                isDarkSurface ? 'text-[#faf8f3]' : 'text-[#18291c]'
              }`}
            >
              {t.brandName}
            </span>
            <span
              className={`mt-1 hidden text-[10px] font-medium uppercase tracking-[0.14em] sm:block leading-none transition-colors ${
                isDarkSurface ? 'text-[#d98a73]' : 'text-[#4a5c4a]'
              }`}
            >
              {t.brandSubtitle}
            </span>
          </span>
        </button>

        {/* Minimal underlined desktop navigation */}
        <nav
          aria-label={t.primaryNavAria}
          className="hidden md:flex items-center gap-7 lg:gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.route)}
                className={`relative py-2 text-[13.5px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isDarkSurface
                    ? isActive
                      ? 'text-[#faf8f3]'
                      : 'text-[#dde8d0]/72 hover:text-[#faf8f3]'
                    : isActive
                      ? 'text-[#18291c]'
                      : 'text-[#4a5c4a] hover:text-[#18291c]'
                }`}
              >
                {t[item.labelKey]}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-[1.5px] transition-all duration-200 ${
                    isDarkSurface ? 'bg-[#d98a73]' : 'bg-[#3a5a40]'
                  } ${isActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-50'}`}
                />
              </button>
            );
          })}
        </nav>

        {/* Right utility controls: adaptive language switcher + terracotta emergency badge */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:block">
            <LanguageSwitcher variant={isDarkSurface ? 'dark' : 'light'} />
          </div>
          <div className="md:hidden">
            <LanguageSwitcher compact variant={isDarkSurface ? 'dark' : 'light'} />
          </div>
          {([['112', t.emergencyPolice], ['1926', t.emergencyForest]] as const).map(([number, label]) => (
            <a
              key={number}
              href={`tel:${number}`}
              aria-label={`${label}: ${number}`}
              title={label}
              className={`hidden lg:inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold tabular-nums transition-colors duration-150 whitespace-nowrap shrink-0 ${
                isDarkSurface
                  ? 'border-[#d98a73]/45 bg-[#d98a73]/14 text-[#f5d5cb] hover:bg-[#d98a73]/25'
                  : 'border-[#c87965]/45 bg-[#c87965]/10 text-[#8c4332] hover:bg-[#c87965]/18'
              }`}
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{number}</span>
            </a>
          ))}
        </div>
      </div>
    </header>
  );
}
