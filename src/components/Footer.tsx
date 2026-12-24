import { Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { ORG_CONTACT } from '../data/emergencyContacts';
import type { AppRoute } from '../types/app';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { t } = useLanguage();

  return (
    <footer className="no-print relative overflow-hidden border-t border-[#dde8d0]/14 bg-[#111d14] text-[#faf8f3] pb-28 md:pb-12">
      {/* Oversized subtle archival background wordmark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 bottom-2 flex justify-center overflow-hidden px-4 opacity-[0.04]"
      >
        <span className="font-editorial whitespace-nowrap text-[clamp(2.25rem,8.4vw,7.75rem)] font-semibold uppercase leading-none tracking-[0.06em] text-[#dde8d0]">
          Paryavaran Mitra
        </span>
      </div>

      <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-10 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          {/* Organization identity & Gandhian epigraph */}
          <div className="md:col-span-5">
            <p className="font-editorial text-2xl font-medium text-[#faf8f3] sm:text-3xl">
              {t.brandName}
            </p>
            <p className="mt-2 text-sm text-[#dde8d0]/72">{t.footerOrgLine}</p>

            <div className="mt-6 border-t border-[#dde8d0]/16 pt-5">
              <p className="font-editorial text-xl text-[#d98a73]" lang="gu">
                {t.epigraphGujarati}
              </p>
              <p className="mt-1 text-xs text-[#dde8d0]/68">{t.epigraphMeaning}</p>
            </div>
          </div>

          {/* Direct Ahmedabad HQ Contact */}
          <div className="md:col-span-4">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d98a73]">
              {t.footerContactHeading}
            </h2>
            <address className="mt-4 space-y-3 text-sm not-italic text-[#dde8d0]/88">
              <p className="flex items-start gap-2.5 leading-relaxed">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#a3b18a]" aria-hidden="true" />
                <span>{t.footerAddress}</span>
              </p>
              <p>
                <a
                  href={ORG_CONTACT.phoneHref}
                  className="inline-flex min-h-[36px] items-center gap-2.5 tabular-nums text-[#faf8f3] transition-colors hover:text-[#d98a73]"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[#a3b18a]" aria-hidden="true" />
                  <span>{ORG_CONTACT.phone}</span>
                </a>
              </p>
              <p>
                <a
                  href={ORG_CONTACT.emailHref}
                  className="inline-flex min-h-[36px] items-center gap-2.5 break-all text-[#faf8f3] transition-colors hover:text-[#d98a73]"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#a3b18a]" aria-hidden="true" />
                  <span>{ORG_CONTACT.email}</span>
                </a>
              </p>
            </address>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d98a73]">
              {t.footerNavHeading}
            </h2>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="min-h-[34px] text-[#dde8d0]/85 transition-colors hover:text-[#faf8f3] cursor-pointer"
                >
                  {t.navHome}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('router')}
                  className="min-h-[34px] text-[#dde8d0]/85 transition-colors hover:text-[#faf8f3] cursor-pointer"
                >
                  {t.navFindAuthority}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('draft')}
                  className="min-h-[34px] text-[#dde8d0]/85 transition-colors hover:text-[#faf8f3] cursor-pointer"
                >
                  {t.navDraftLetter}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('boards')}
                  className="min-h-[34px] text-[#dde8d0]/85 transition-colors hover:text-[#faf8f3] cursor-pointer"
                >
                  {t.navBoards}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-[#dde8d0]/14 pt-6 text-xs text-[#dde8d0]/60 sm:flex-row sm:items-center sm:justify-between">
          <p>{t.footerCopyright}</p>
          <p>{t.footerSinceNote}</p>
        </div>
      </div>
    </footer>
  );
}
