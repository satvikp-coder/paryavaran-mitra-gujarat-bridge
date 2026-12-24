import { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { AppRoute, HeroRenderMode } from '../types/app';
import {
  buildEnvironmentalMotes,
  buildLandmarkNodes,
  easeOutQuint,
  projectPoint,
  sampleGujaratElevation,
  sampleRiverPath,
} from '../utils/topography';

interface AdaptiveHeroProps {
  mode: HeroRenderMode;
  isAutoSelected: boolean;
  onSelectMode: (mode: HeroRenderMode) => void;
  onNavigate: (route: AppRoute) => void;
  onCanvasError: () => void;
}

const HERO_COPY = {
  en: {
    headlineLead: 'A quiet, clear path from',
    headlineAccent: 'village concern',
    headlineTail: 'to lawful action.',
    metaDistricts: '34 Gujarat Districts',
    metaPilots: '2 Deep Pilots',
    metaOpen: '₹0 Open Access',
    mode3d: '3D Terrain',
    modeLite: 'Lite Static',
  },
  gu: {
    headlineLead: 'ગામની ચિંતાથી',
    headlineAccent: 'કાયદાકીય ન્યાય',
    headlineTail: 'સુધીનો સ્પષ્ટ માર્ગ.',
    metaDistricts: '૩૪ ગુજરાતના જિલ્લા',
    metaPilots: '૨ ઊંડા પાયલોટ',
    metaOpen: '₹0 ખુલ્લો ઉપયોગ',
    mode3d: '3D ભૂપ્રદેશ',
    modeLite: 'લાઇટ સ્થિર',
  },
  hi: {
    headlineLead: 'गाँव की चिंता से',
    headlineAccent: 'कानूनी कार्रवाई',
    headlineTail: 'तक का स्पष्ट मार्ग।',
    metaDistricts: '34 गुजरात ज़िले',
    metaPilots: '2 गहन पायलट',
    metaOpen: '₹0 निःशुल्क उपयोग',
    mode3d: '3D भू-दृश्य',
    modeLite: 'लाइट स्थिर',
  },
};

/**
 * Luxury Dark-Emerald Static Fallback SVG — zero animation loop, instant first impression.
 */
function StaticDarkEmeraldSvg() {
  return (
    <svg
      viewBox="0 0 1440 860"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="h-full w-full"
      data-testid="hero-static-svg"
    >
      <defs>
        <linearGradient id="pm-night-base" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0f1a12" />
          <stop offset="48%" stopColor="#152419" />
          <stop offset="100%" stopColor="#1d3222" />
        </linearGradient>
        <radialGradient id="pm-emerald-glow" cx="72%" cy="46%" r="46%">
          <stop offset="0%" stopColor="#588157" stopOpacity="0.34" />
          <stop offset="45%" stopColor="#3a5a40" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#111d14" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pm-terracotta-halo" cx="78%" cy="32%" r="28%">
          <stop offset="0%" stopColor="#d98a73" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#d98a73" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pm-river-glow" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#a3b18a" stopOpacity="0.08" />
          <stop offset="45%" stopColor="#d98a73" stopOpacity="0.7" />
          <stop offset="85%" stopColor="#dde8d0" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#d98a73" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      <rect width="1440" height="860" fill="url(#pm-night-base)" />
      <rect width="1440" height="860" fill="url(#pm-emerald-glow)" />
      <rect width="1440" height="860" fill="url(#pm-terracotta-halo)" />

      {/* Precision gold-sage contour lines */}
      <g fill="none" strokeLinecap="round">
        <path
          d="M420 880 C590 710, 740 620, 930 555 C1120 490, 1250 320, 1480 210"
          stroke="#a3b18a"
          strokeWidth="1"
          opacity="0.26"
        />
        <path
          d="M490 880 C650 700, 810 595, 995 522 C1165 456, 1295 290, 1480 175"
          stroke="#dde8d0"
          strokeWidth="1.15"
          opacity="0.28"
        />
        <path
          d="M565 880 C725 695, 875 568, 1055 488 C1210 418, 1320 265, 1480 142"
          stroke="#a3b18a"
          strokeWidth="1.2"
          opacity="0.32"
        />
        <path
          d="M650 880 C800 688, 945 545, 1118 456 C1260 382, 1355 240, 1480 112"
          stroke="#dde8d0"
          strokeWidth="1"
          opacity="0.22"
        />
        <path
          d="M745 880 C885 690, 1020 530, 1185 432 C1310 356, 1390 225, 1480 95"
          stroke="#a3b18a"
          strokeWidth="0.95"
          opacity="0.22"
        />

        {/* Pavagadh / Panchmahal highland contour rings */}
        <path
          d="M990 365 C1030 280, 1145 235, 1245 268 C1335 298, 1358 378, 1295 442 C1225 512, 1088 522, 1015 466 C970 432, 970 404, 990 365 Z"
          stroke="#a3b18a"
          strokeWidth="1.1"
          opacity="0.36"
        />
        <path
          d="M1044 364 C1074 308, 1152 276, 1218 298 C1278 318, 1294 374, 1250 416 C1202 464, 1114 468, 1062 430 C1032 408, 1030 388, 1044 364 Z"
          stroke="#dde8d0"
          strokeWidth="1.15"
          opacity="0.38"
        />
        <path
          d="M1098 368 C1118 332, 1166 314, 1204 328 C1238 340, 1246 374, 1220 398 C1192 424, 1138 426, 1108 404 C1090 390, 1088 378, 1098 368 Z"
          stroke="#d98a73"
          strokeWidth="1.35"
          opacity="0.72"
        />

        {/* Secondary soft ridge */}
        <path
          d="M810 610 C860 555, 955 538, 1020 566 C1076 590, 1082 648, 1032 686 C978 726, 878 728, 826 688 C794 662, 790 632, 810 610 Z"
          stroke="#a3b18a"
          strokeWidth="1"
          opacity="0.28"
        />

        {/* Luminous Gujarat river curve */}
        <path
          d="M360 760 C550 660, 740 600, 920 500 C1090 406, 1210 340, 1460 220"
          stroke="url(#pm-river-glow)"
          strokeWidth="2.4"
        />
      </g>

      {/* Terracotta & luminous sage survey beacons */}
      <g>
        <circle cx="1158" cy="368" r="22" fill="none" stroke="#d98a73" strokeWidth="1" opacity="0.26" />
        <circle cx="1158" cy="368" r="10" fill="none" stroke="#d98a73" strokeWidth="1.2" opacity="0.58" />
        <circle cx="1158" cy="368" r="4" fill="#d98a73" />
        <circle cx="940" cy="628" r="9" fill="none" stroke="#dde8d0" strokeWidth="1" opacity="0.36" />
        <circle cx="940" cy="628" r="3" fill="#dde8d0" opacity="0.82" />
        <circle cx="1290" cy="240" r="2.6" fill="#d98a73" opacity="0.78" />
        <circle cx="1010" cy="482" r="2.2" fill="#dde8d0" opacity="0.6" />
      </g>
    </svg>
  );
}

/**
 * Glowing Dark-Emerald 3D Watershed Canvas.
 * Smooth 1.4s ease-out rise, depth-faded sage ridges, shimmering river ribbon,
 * warm terracotta pulse beacons, drifting botanical motes, mouse parallax,
 * and automatic IntersectionObserver / visibilitychange pause.
 */
function DarkEmeraldWatershedCanvas({ onError }: { onError: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      onErrorRef.current();
      return;
    }

    const landmarks = buildLandmarkNodes();
    const motes = buildEnvironmentalMotes(34);
    const cols = 30;
    const rows = 20;
    const minFrameGapMs = 30;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;
    let stopped = false;
    let isVisible = true;
    let isPageActive = !document.hidden;
    let lastDraw = 0;
    let startTime = performance.now();
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerX = 0;
    let pointerY = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const emergence = easeOutQuint(Math.min(1, elapsedSec / 1.4));

      // Gentle pointer damping
      pointerX += (pointerTargetX - pointerX) * 0.06;
      pointerY += (pointerTargetY - pointerY) * 0.06;

      const yaw = -0.34 + Math.sin(elapsedSec * 0.14) * 0.06 + pointerX * 0.12;
      const pitch = 0.56 + pointerY * 0.08;

      // Deep archival emerald background + atmospheric crest glow
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#0f1a12');
      bgGrad.addColorStop(0.5, '#152419');
      bgGrad.addColorStop(1, '#1d3222');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(
        width * 0.72,
        height * 0.44,
        20,
        width * 0.72,
        height * 0.44,
        Math.max(width, height) * 0.52
      );
      glow.addColorStop(0, 'rgba(88, 129, 87, 0.32)');
      glow.addColorStop(0.45, 'rgba(58, 90, 64, 0.14)');
      glow.addColorStop(1, 'rgba(17, 29, 20, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      const warmHalo = ctx.createRadialGradient(
        width * 0.78,
        height * 0.34,
        10,
        width * 0.78,
        height * 0.34,
        Math.max(width, height) * 0.3
      );
      warmHalo.addColorStop(0, 'rgba(217, 138, 115, 0.2)');
      warmHalo.addColorStop(1, 'rgba(217, 138, 115, 0)');
      ctx.fillStyle = warmHalo;
      ctx.fillRect(0, 0, width, height);

      // Compute projected terrain vertices
      const grid: Array<Array<{ x: number; y: number; depth: number; elev: number }>> = [];
      for (let r = 0; r <= rows; r += 1) {
        const ny = r / rows;
        const rowPts: Array<{ x: number; y: number; depth: number; elev: number }> = [];
        for (let c = 0; c <= cols; c += 1) {
          const nx = c / cols;
          const elev = sampleGujaratElevation(nx, ny, elapsedSec) * emergence;
          const pt = projectPoint(nx, ny, elev, width, height, yaw, pitch);
          rowPts.push({ ...pt, elev });
        }
        grid.push(rowPts);
      }

      // Draw longitudinal luminous sage ridges with atmospheric depth fade
      ctx.lineCap = 'round';
      for (let r = 0; r <= rows; r += 1) {
        const rowPts = grid[r];
        const rowAlpha = 0.12 + (r / rows) * 0.38;
        ctx.beginPath();
        for (let c = 0; c <= cols; c += 1) {
          const p = rowPts[c];
          if (c === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        const isHighRidge = r % 4 === 0;
        ctx.strokeStyle = isHighRidge
          ? `rgba(221, 232, 208, ${(rowAlpha * 0.95).toFixed(3)})`
          : `rgba(163, 177, 138, ${(rowAlpha * 0.72).toFixed(3)})`;
        ctx.lineWidth = isHighRidge ? 1.2 : 0.75;
        ctx.stroke();
      }

      // Subtle cross-meridian ribs
      for (let c = 0; c <= cols; c += 3) {
        ctx.beginPath();
        for (let r = 0; r <= rows; r += 1) {
          const p = grid[r][c];
          if (r === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = 'rgba(163, 177, 138, 0.12)';
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }

      // Glowing Gujarat river ribbon (Mahi / Narmada inspired)
      ctx.save();
      ctx.beginPath();
      const riverSteps = 44;
      for (let i = 0; i <= riverSteps; i += 1) {
        const rp = sampleRiverPath(i / riverSteps, elapsedSec);
        const pt = projectPoint(rp.nx, rp.ny, rp.z * emergence, width, height, yaw, pitch);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = 'rgba(217, 138, 115, 0.28)';
      ctx.lineWidth = 9;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(221, 232, 208, 0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Animated current shimmer dashes
      ctx.setLineDash([12, 22]);
      ctx.lineDashOffset = -elapsedSec * 36;
      ctx.strokeStyle = 'rgba(217, 138, 115, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // Terracotta & sage pulsing sanctuary crest beacons
      for (const node of landmarks) {
        const elev = sampleGujaratElevation(node.nx, node.ny, elapsedSec) * emergence;
        const pt = projectPoint(node.nx, node.ny, elev, width, height, yaw, pitch);
        const pulse = (elapsedSec * 0.55 + node.phase) % 1;
        const ringRadius = 6 + pulse * 30;
        const ringAlpha = (1 - pulse) * (node.accent ? 0.62 : 0.35);

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = node.accent
          ? `rgba(217, 138, 115, ${ringAlpha.toFixed(3)})`
          : `rgba(221, 232, 208, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, node.accent ? 4 : 2.8, 0, Math.PI * 2);
        ctx.fillStyle = node.accent ? '#d98a73' : '#dde8d0';
        ctx.fill();
      }

      // Floating translucent botanical light motes & leaves
      for (const m of motes) {
        const driftX = (m.x + elapsedSec * m.speed * 0.6 + Math.sin(elapsedSec * 0.7 + m.phase) * m.swayAmp) % 1;
        const driftY = (m.y - elapsedSec * m.speed * 0.45 + 10) % 1;
        const sx = driftX * width;
        const sy = driftY * height;
        const alpha = (0.18 + m.z * 0.42) * emergence;

        ctx.save();
        ctx.translate(sx, sy);
        if (m.kind === 'leaf') {
          ctx.rotate(elapsedSec * 0.5 + m.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, m.size * 1.4, m.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(221, 232, 208, ${(alpha * 0.65).toFixed(3)})`;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, m.size, 0, Math.PI * 2);
          ctx.fillStyle =
            m.phase > 3.2
              ? `rgba(217, 138, 115, ${(alpha * 0.85).toFixed(3)})`
              : `rgba(221, 232, 208, ${(alpha * 0.75).toFixed(3)})`;
          ctx.fill();
        }
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      if (stopped || !isVisible || !isPageActive) {
        rafId = null;
        return;
      }
      if (now - lastDraw >= minFrameGapMs) {
        lastDraw = now;
        try {
          drawFrame(now);
        } catch {
          stopped = true;
          rafId = null;
          onErrorRef.current();
          return;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (!stopped && isVisible && isPageActive && rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    resize();
    startTime = performance.now();
    drawFrame(startTime);
    ensureLoop();

    const handleResize = () => {
      resize();
      if (isVisible && isPageActive) drawFrame(performance.now());
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerTargetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerTargetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const handleVisibility = () => {
      isPageActive = !document.hidden;
      if (isPageActive) ensureLoop();
      else stopLoop();
    };

    let observer: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0] ? entries[0].isIntersecting : true;
          if (isVisible) ensureLoop();
          else stopLoop();
        },
        { threshold: 0.05 }
      );
      observer.observe(canvas);
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      stopped = true;
      stopLoop();
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="block h-full w-full"
      data-testid="hero-3d-canvas"
    />
  );
}

export function AdaptiveHero({
  mode,
  isAutoSelected,
  onSelectMode,
  onNavigate,
  onCanvasError,
}: AdaptiveHeroProps) {
  const { language, t } = useLanguage();
  const copy = HERO_COPY[language];

  return (
    <section
      className="relative flex min-h-[calc(100svh-5.75rem)] flex-col justify-between overflow-hidden bg-[#111d14] text-[#faf8f3] md:min-h-[88vh]"
      data-hero-mode={mode}
      aria-labelledby="hero-headline"
    >
      {/* Background Dark-Emerald 3D Watershed or Luxury Static SVG */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {mode === '3d' ? (
          <DarkEmeraldWatershedCanvas onError={onCanvasError} />
        ) : (
          <StaticDarkEmeraldSvg />
        )}

        {/* Measured readability veil on the left keeping the right watershed glowing */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#111d14]/92 via-[#111d14]/65 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#111d14] via-[#111d14]/55 to-transparent" />
      </div>

      {/* Main asymmetric editorial hero composition */}
      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pt-24 pb-6 sm:px-8 md:pt-32 md:pb-10 lg:px-10">
        <div className="max-w-3xl">
          {/* Eyebrow + Gandhian Gujarati Epigraph hairline pill */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 animate-editorial-in">
            <span className="inline-flex items-center rounded-full border border-[#dde8d0]/25 bg-[#18291c]/75 px-3.5 py-1 text-xs font-medium text-[#dde8d0] backdrop-blur-md" lang="gu">
              {t.epigraphGujarati}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d98a73]">
              {t.heroEyebrow}
            </span>
          </div>

          {/* Dramatic magazine-scale Lora display headline with italic luminous sage accent */}
          <h1
            id="hero-headline"
            className="font-editorial text-balance mt-5 text-[clamp(2.25rem,6.1vw,5.15rem)] font-medium leading-[1.06] text-[#faf8f3] sm:mt-7 animate-editorial-delay-1"
          >
            {copy.headlineLead}{' '}
            <em className="italic font-normal text-[#dde8d0]">{copy.headlineAccent}</em>{' '}
            {copy.headlineTail}
          </h1>

          <p className="mt-4 max-w-xl text-[0.96rem] leading-relaxed text-[#dde8d0]/80 sm:mt-7 sm:text-[1.1rem] animate-editorial-delay-2">
            {t.heroSubtitle}
          </p>

          {/* Sculptural Primary & Frosted Secondary CTAs */}
          <div className="mt-7 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:items-center sm:gap-4 animate-editorial-delay-2">
            <button
              type="button"
              onClick={() => onNavigate('router')}
              className="group inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-full bg-[#faf8f3] px-7 text-sm font-semibold text-[#111d14] transition-all duration-200 hover:bg-[#d98a73] hover:text-[#111d14] whitespace-nowrap cursor-pointer"
            >
              <span>{t.heroCtaPrimary}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('draft')}
              className="inline-flex min-h-[54px] items-center justify-center rounded-full border border-[#dde8d0]/28 bg-[#18291c]/55 px-7 text-sm font-medium text-[#faf8f3] backdrop-blur-md transition-colors duration-200 hover:border-[#dde8d0]/60 hover:bg-[#243b28]/75 whitespace-nowrap cursor-pointer"
            >
              {t.heroCtaSecondary}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom frosted-glass archival metadata rail */}
      <div className="relative border-t border-[#dde8d0]/14 bg-[#111d14]/45 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs sm:gap-4 sm:px-8 sm:py-4 lg:px-10">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#dde8d0]/82">
            <span className="font-medium tabular-nums">{copy.metaDistricts}</span>
            <span className="text-[#d98a73]" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">{copy.metaPilots}</span>
            <span className="text-[#d98a73]" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">{copy.metaOpen}</span>
          </div>

          <div
            role="group"
            aria-label={t.modeToggleAria}
            className="inline-flex items-center rounded-full border border-[#dde8d0]/22 bg-[#18291c]/75 p-0.5"
          >
            <button
              type="button"
              aria-pressed={mode === '3d'}
              onClick={() => onSelectMode('3d')}
              title={isAutoSelected ? t.modeAutoNote : t.modeManualNote}
              className={`min-h-[32px] rounded-full px-3.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                mode === '3d'
                  ? 'bg-[#d98a73] text-[#111d14]'
                  : 'text-[#dde8d0]/80 hover:text-[#faf8f3]'
              }`}
            >
              {copy.mode3d}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'static'}
              onClick={() => onSelectMode('static')}
              title={isAutoSelected ? t.modeAutoNote : t.modeManualNote}
              className={`min-h-[32px] rounded-full px-3.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'static'
                  ? 'bg-[#d98a73] text-[#111d14]'
                  : 'text-[#dde8d0]/80 hover:text-[#faf8f3]'
              }`}
            >
              {copy.modeLite}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
