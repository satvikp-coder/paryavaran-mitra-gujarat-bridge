import { type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

interface WorkspaceBannerProps {
  backLabel: string;
  onBack: () => void;
  eyebrow: string;
  title: string;
  subtitle: string;
  rightSlot?: ReactNode;
  bottomSlot?: ReactNode;
}

/**
 * Cohesive Deep Archival Forest editorial banner shared by Find Authority,
 * Bilingual Complaint Studio, and Boards & Tracker workspaces.
 */
export function WorkspaceBanner({
  backLabel,
  onBack,
  eyebrow,
  title,
  subtitle,
  rightSlot,
  bottomSlot,
}: WorkspaceBannerProps) {
  return (
    <section className="no-print relative overflow-hidden border-b border-[#dde8d0]/14 bg-[#18291c] text-[#faf8f3]">
      {/* Subtle static dark-emerald topographic lines */}
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
      >
        <defs>
          <radialGradient id="wb-glow" cx="85%" cy="35%" r="42%">
            <stop offset="0%" stopColor="#588157" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#18291c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1440" height="320" fill="url(#wb-glow)" />
        <g fill="none" stroke="#a3b18a" strokeWidth="1" opacity="0.28">
          <path d="M720 340 C900 220, 1120 180, 1460 70" />
          <path d="M840 340 C1020 225, 1200 185, 1460 115" />
          <path d="M960 340 C1120 245, 1280 210, 1460 165" />
          <ellipse cx="1220" cy="120" rx="140" ry="62" stroke="#d98a73" opacity="0.38" />
          <ellipse cx="1220" cy="120" rx="84" ry="36" stroke="#dde8d0" opacity="0.32" />
        </g>
      </svg>

      <div className="relative mx-auto max-w-6xl px-5 pt-22 pb-9 sm:px-8 sm:pt-26 sm:pb-12 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[#dde8d0]/85 transition-colors hover:text-[#faf8f3] cursor-pointer sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </button>
          {rightSlot}
        </div>

        <div className="mt-5 max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d98a73]">
            {eyebrow}
          </p>
          <h1 className="font-editorial text-balance mt-3 text-[clamp(1.95rem,4vw,3.1rem)] font-medium leading-[1.1] text-[#faf8f3]">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#dde8d0]/80 sm:text-base">
            {subtitle}
          </p>
        </div>

        {bottomSlot && <div className="mt-7">{bottomSlot}</div>}
      </div>
    </section>
  );
}
