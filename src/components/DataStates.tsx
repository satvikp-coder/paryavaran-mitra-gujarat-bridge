import type { ReactNode } from 'react';
import { RotateCw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { DataState } from '../hooks/useData';

const COPY = {
  en: {
    loading: 'Opening the directory…',
    title: 'Directory could not be loaded',
    body: 'Check your connection and try again. For emergencies, dial 112.',
    retry: 'Try again',
  },
  gu: {
    loading: 'ડિરેક્ટરી ખુલી રહી છે…',
    title: 'ડિરેક્ટરી લોડ થઈ શકી નથી',
    body: 'ઇન્ટરનેટ તપાસી ફરી પ્રયાસ કરો. કટોકટીમાં 112 ડાયલ કરો.',
    retry: 'ફરી પ્રયાસ કરો',
  },
  hi: {
    loading: 'डायरेक्टरी खुल रही है…',
    title: 'डायरेक्टरी लोड नहीं हो सकी',
    body: 'इंटरनेट जाँचकर दोबारा प्रयास करें। आपात स्थिति में 112 डायल करें।',
    retry: 'दोबारा प्रयास करें',
  },
};

/** Calm placeholder while data loads, or a retry card if it failed. */
export function DataPending({ state, className = '' }: { state: DataState; className?: string }) {
  const { language } = useLanguage();
  const copy = COPY[language];

  if (state.failed) {
    return (
      <div
        role="alert"
        className={`no-print rounded-2xl border border-[#c87965]/40 bg-[#faf9f6] p-6 text-center ${className}`}
      >
        <p className="font-editorial text-lg font-medium text-[#243b28]">{copy.title}</p>
        <p className="mt-1 text-sm text-[#4a5c4a]">{copy.body}</p>
        <button
          type="button"
          onClick={state.retry}
          className="mt-4 inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[#3a5a40] px-5 text-xs font-medium text-[#faf9f6] transition-colors hover:bg-[#243b28] cursor-pointer"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.retry}</span>
        </button>
      </div>
    );
  }

  return (
    <div role="status" className={`no-print space-y-3 ${className}`}>
      <p className="text-xs text-[#4a5c4a]">{copy.loading}</p>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="h-24 animate-pulse rounded-2xl border border-[#e2e8dd] bg-[#efe9dc]/70 motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

export function DataGate({ state, children }: { state: DataState; children: ReactNode }) {
  return state.ready ? <>{children}</> : <DataPending state={state} />;
}
