import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Flag,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { verificationNoteText } from '../utils/verificationNotes';
import type { AuthorityRecord, SupportedLanguage } from '../types/app';
import { formatAuthorityForClipboard, resolveSubmissionGuide } from '../utils/routingEngine';
import { SubmissionGuidePanel } from './SubmissionGuidePanel';

interface AuthorityCardProps {
  authority: AuthorityRecord;
  language: SupportedLanguage;
  escalationLevel: 1 | 2 | 3;
  onDraftLetter: (authority: AuthorityRecord, escalationLevel: 1 | 2 | 3) => void;
  onFlagOutdated: (authority: AuthorityRecord) => void;
}

const CARD_COPY = {
  en: {
    verified: 'Verified',
    verifyLive: 'Verify Live',
    anonymousOk: 'Anonymous OK',
    call: 'Call',
    email: 'Email',
    whatsapp: 'WhatsApp',
    portal: 'Official Portal',
    copy: 'Copy Details',
    copied: 'Copied',
    flag: 'Flag Outdated',
    draftCta: 'Draft Legal Letter',
    noPhoneNote: 'Use official email or portal below for direct contact.',
    lastChecked: 'Checked',
  },
  gu: {
    verified: 'ચકાસાયેલ',
    verifyLive: 'ચકાસણી બાકી',
    anonymousOk: 'અનામી અરજી માન્ય',
    call: 'ફોન કરો',
    email: 'ઈમેલ',
    whatsapp: 'વોટ્સએપ',
    portal: 'સત્તાવાર પોર્ટલ',
    copy: 'વિગત કોપી',
    copied: 'કોપી થઈ',
    flag: 'જૂની માહિતી',
    draftCta: 'કાયદેસર અરજી લખો',
    noPhoneNote: 'સીધા સંપર્ક માટે ઈમેલ અથવા સત્તાવાર પોર્ટલનો ઉપયોગ કરો.',
    lastChecked: 'ચકાસણી',
  },
  hi: {
    verified: 'सत्यापित',
    verifyLive: 'लाइव जाँचें',
    anonymousOk: 'अनाम स्वीकार्य',
    call: 'कॉल करें',
    email: 'ईमेल',
    whatsapp: 'व्हाट्सएप',
    portal: 'आधिकारिक पोर्टल',
    copy: 'विवरण कॉपी',
    copied: 'कॉपी हो गया',
    flag: 'पुरानी जानकारी',
    draftCta: 'कानूनी पत्र लिखें',
    noPhoneNote: 'सीधे संपर्क हेतु ईमेल या आधिकारिक पोर्टल का उपयोग करें।',
    lastChecked: 'सत्यापन',
  },
};

export function AuthorityCard({
  authority,
  language,
  escalationLevel,
  onDraftLetter,
  onFlagOutdated,
}: AuthorityCardProps) {
  const copy = CARD_COPY[language];
  const [copied, setCopied] = useState(false);

  const primaryPhone = authority.phones[0];
  const primaryEmail = authority.emails[0];
  const whatsappDigits = authority.whatsapp?.replace(/[^\d]/g, '');

  const handleCopy = async () => {
    const text = formatAuthorityForClipboard(authority, language);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback textarea copy
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'absolute';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const isVerified = authority.verificationStatus === 'verified';
  const guide = resolveSubmissionGuide(authority);

  return (
    <article className="rounded-2xl border border-[#e2e8dd] bg-[#faf9f6] p-5 transition-colors hover:border-[#3a5a40]/40 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h4 className="font-editorial text-lg font-medium leading-snug text-[#243b28] sm:text-[1.2rem]">
            {authority.designation[language]}
          </h4>
          <p className="mt-0.5 text-sm font-medium text-[#4a5c4a]">{authority.officeName}</p>
        </div>

        {/* Status & Anonymity pills */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <span
            title={authority.verificationNote && verificationNoteText(authority.verificationNote, language)}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${
              isVerified
                ? 'border-[#3a5a40]/25 bg-[#3a5a40]/8 text-[#243b28]'
                : 'border-[#c87965]/40 bg-[#c87965]/12 text-[#8c4332]'
            }`}
          >
            {isVerified ? (
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{isVerified ? copy.verified : copy.verifyLive}</span>
          </span>

          {authority.acceptsAnonymous && (
            <span className="inline-flex items-center rounded-full border border-[#588157]/25 bg-[#f0ebe1] px-2.5 py-0.5 text-[11px] font-medium text-[#2c362c] whitespace-nowrap">
              {copy.anonymousOk}
            </span>
          )}
        </div>
      </div>

      {/* Contact lines */}
      <div className="mt-4 space-y-1.5 text-sm text-[#2c362c]">
        {authority.phones.length > 0 && (
          <p className="tabular-nums">
            <span className="text-[#4a5c4a]">Tel: </span>
            {authority.phones.join(' · ')}
          </p>
        )}
        {authority.emails.length > 0 && (
          <p className="break-all">
            <span className="text-[#4a5c4a]">Email: </span>
            {authority.emails.join(' · ')}
          </p>
        )}
        {authority.phones.length === 0 && authority.emails.length === 0 && guide?.mode !== 'in_person' && authority.portalUrl && (
          <p className="text-xs italic text-[#4a5c4a]">{copy.noPhoneNote}</p>
        )}
        {authority.address && (
          <p className="text-xs leading-relaxed text-[#4a5c4a]">{authority.address}</p>
        )}

        {authority.filingWindowNote && (
          <p className="mt-2 rounded-xl bg-[#f0ebe1]/80 px-3 py-2 text-xs leading-relaxed text-[#2c362c]">
            {authority.filingWindowNote[language]}
          </p>
        )}
        {authority.verificationNote && (
          <p className="mt-1.5 text-xs text-[#8c4332]">
            {verificationNoteText(authority.verificationNote, language)}
          </p>
        )}
      </div>

      {guide && (
        <div className="mt-4">
          <SubmissionGuidePanel guide={guide} language={language} />
        </div>
      )}

      {/* One-tap action bar */}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#e2e8dd] pt-4">
        {primaryPhone && (
          <a
            href={`tel:${primaryPhone.replace(/[^\d+]/g, '')}`}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#3a5a40]/35 bg-[#faf9f6] px-3.5 text-xs font-medium text-[#243b28] tabular-nums transition-colors hover:bg-[#f0ebe1] whitespace-nowrap"
          >
            <Phone className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
            <span>{copy.call}</span>
          </a>
        )}

        {primaryEmail && (
          <a
            href={`mailto:${primaryEmail}`}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#e2e8dd] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:border-[#3a5a40]/35 hover:bg-[#f0ebe1] whitespace-nowrap"
          >
            <Mail className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
            <span>{copy.email}</span>
          </a>
        )}

        {whatsappDigits && (
          <a
            href={`https://wa.me/${whatsappDigits}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#e2e8dd] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:border-[#3a5a40]/35 hover:bg-[#f0ebe1] whitespace-nowrap"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
            <span>{copy.whatsapp}</span>
          </a>
        )}

        {authority.portalUrl && authority.portalUrl !== guide?.officialSubmitUrl && (
          <a
            href={authority.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#e2e8dd] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:border-[#3a5a40]/35 hover:bg-[#f0ebe1] whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
            <span>{copy.portal}</span>
          </a>
        )}

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#e2e8dd] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:border-[#3a5a40]/35 hover:bg-[#f0ebe1] whitespace-nowrap cursor-pointer"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-[#4a5c4a]" aria-hidden="true" />
          )}
          <span>{copied ? copy.copied : copy.copy}</span>
        </button>

        <button
          type="button"
          onClick={() => onFlagOutdated(authority)}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#8c4332] transition-colors hover:bg-[#c87965]/12 whitespace-nowrap cursor-pointer"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.flag}</span>
        </button>

        <button
          type="button"
          onClick={() => onDraftLetter(authority, escalationLevel)}
          className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#3a5a40] px-4.5 text-xs font-medium text-[#faf9f6] transition-colors hover:bg-[#243b28] whitespace-nowrap cursor-pointer"
        >
          <span>{copy.draftCta}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {authority.lastVerifiedDate && (
        <p className="mt-3 text-[11px] text-[#4a5c4a] tabular-nums">
          {copy.lastChecked}: {authority.lastVerifiedDate}
        </p>
      )}
    </article>
  );
}
