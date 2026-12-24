import { ArrowRight, MapPin } from 'lucide-react';
import type { SubmissionGuide, SupportedLanguage } from '../types/app';

const COPY = {
  en: {
    heading: 'Where and how to submit',
    cta: 'Submit Officially Here',
    loginRequired: 'You must register or sign in on this portal.',
    loginUnverified: "Login or OTP may be required; follow the portal's instructions.",
    anonymousClash: 'This portal asks you to sign in, so a filing there is not anonymous.',
    checked: 'Checked',
  },
  gu: {
    heading: 'ક્યાં અને કેવી રીતે રજૂ કરવું',
    cta: 'અહીં સત્તાવાર રીતે રજૂ કરો',
    loginRequired: 'આ પોર્ટલ પર નોંધણી અથવા સાઇન ઇન ફરજિયાત છે.',
    loginUnverified: 'લૉગિન અથવા OTP માગી શકાય; પોર્ટલની સૂચના અનુસરો.',
    anonymousClash: 'આ પોર્ટલ સાઇન ઇન માગે છે, તેથી ત્યાંની રજૂઆત અનામી નથી.',
    checked: 'ચકાસણી',
  },
  hi: {
    heading: 'कहाँ और कैसे जमा करें',
    cta: 'यहाँ आधिकारिक रूप से जमा करें',
    loginRequired: 'इस पोर्टल पर पंजीकरण या साइन इन अनिवार्य है।',
    loginUnverified: 'लॉगिन या OTP माँगा जा सकता है; पोर्टल के निर्देश मानें।',
    anonymousClash: 'यह पोर्टल साइन इन माँगता है, इसलिए वहाँ की शिकायत अनाम नहीं रहती।',
    checked: 'सत्यापन',
  },
};

export function SubmissionGuidePanel({
  guide,
  language,
  anonymous = false,
}: {
  guide: SubmissionGuide;
  language: SupportedLanguage;
  anonymous?: boolean;
}) {
  const copy = COPY[language];
  const url = guide.mode === 'online_portal' ? guide.officialSubmitUrl : undefined;

  return (
    <section className="no-print rounded-xl border border-[#3a5a40]/25 bg-[#f0ebe1]/70 px-4 py-3 text-xs leading-relaxed text-[#2c362c]">
      <p className="flex items-center gap-1.5 font-semibold text-[#243b28]">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#3a5a40]" aria-hidden="true" />
        <span>
          {copy.heading}: {guide.officialPortalLabel?.[language]}
        </span>
      </p>
      <ol className="mt-1.5 list-decimal space-y-0.5 pl-5">
        {guide.steps.map((step) => (
          <li key={step.en}>{step[language]}</li>
        ))}
      </ol>
      {guide.inwardReceiptTip && <p className="mt-1.5 font-medium">{guide.inwardReceiptTip[language]}</p>}
      {guide.loginRequirement === 'required' && <p className="mt-1.5">{copy.loginRequired}</p>}
      {guide.loginRequirement === 'unverified' && <p className="mt-1.5">{copy.loginUnverified}</p>}
      {anonymous && guide.loginRequirement === 'required' && (
        <p className="mt-1.5 font-medium text-[#8c4332]">{copy.anonymousClash}</p>
      )}
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2.5 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#3a5a40] px-4 font-medium text-[#faf9f6] transition-colors hover:bg-[#243b28]"
        >
          <span>{copy.cta}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      )}
      {guide.lastVerifiedDate && (
        <p className="mt-1.5 text-[11px] tabular-nums text-[#4a5c4a]">
          {copy.checked}: {guide.lastVerifiedDate}
        </p>
      )}
    </section>
  );
}
