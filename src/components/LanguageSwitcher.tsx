import { useLanguage } from '../context/LanguageContext';
import { LANGUAGE_OPTIONS } from '../i18n/translations';

interface LanguageSwitcherProps {
  compact?: boolean;
  variant?: 'light' | 'dark';
}

export function LanguageSwitcher({
  compact = false,
  variant = 'light',
}: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useLanguage();
  const isDark = variant === 'dark';

  return (
    <div
      role="group"
      aria-label={t.langSwitcherAria}
      className={`inline-flex max-w-full flex-wrap items-center rounded-full border p-0.5 shrink-0 transition-colors duration-200 ${
        isDark
          ? 'border-[#dde8d0]/22 bg-[#18291c]/70 backdrop-blur-md'
          : 'border-[#3a5a40]/16 bg-[#efe9dc]/80'
      }`}
    >
      {LANGUAGE_OPTIONS.map((option) => {
        const isActive = language === option.code;
        return (
          <button
            key={option.code}
            type="button"
            lang={option.code}
            aria-label={option.fullName}
            aria-pressed={isActive}
            onClick={() => setLanguage(option.code)}
            className={`rounded-full font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              compact ? 'min-h-[36px] px-2.5 text-[11px]' : 'min-h-[34px] px-3 text-xs'
            } ${
              isActive
                ? isDark
                  ? 'bg-[#faf8f3] text-[#111d14]'
                  : 'bg-[#18291c] text-[#faf8f3]'
                : isDark
                  ? 'text-[#dde8d0]/80 hover:text-[#faf8f3]'
                  : 'text-[#4a5c4a] hover:text-[#1d261f]'
            }`}
          >
            {option.nativeLabel}
          </button>
        );
      })}
    </div>
  );
}
