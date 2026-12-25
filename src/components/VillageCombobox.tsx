import React, { useState } from 'react';
import type { SupportedLanguage } from '../types/app';
import type { VillageRecord } from '../types/app';
import { filterVillages } from '../utils/villageSearch';

const COPY = {
  en: { pending: 'Village list pending verification. Type your village name.', custom: 'Not listed? Your typed name is used as it is.', all: (n: number) => `Showing ${n} villages — type to filter`, some: (n: number, total: number) => `Showing ${n} of ${total} villages` },
  gu: { pending: 'ગામની યાદી ચકાસણી બાકી છે. તમારા ગામનું નામ લખો.', custom: 'યાદીમાં નથી? તમે લખેલું નામ જ વપરાશે.', all: (n: number) => `${n} ગામ દર્શાવ્યાં છે — શોધવા માટે લખો`, some: (n: number, total: number) => `${total} માંથી ${n} ગામ` },
  hi: { pending: 'गाँव की सूची का सत्यापन बाकी है। अपने गाँव का नाम लिखें।', custom: 'सूची में नहीं? आपका लिखा नाम ही इस्तेमाल होगा।', all: (n: number) => `${n} गाँव दिखाए गए — खोजने के लिए लिखें`, some: (n: number, total: number) => `${total} में से ${n} गाँव` },
};

interface VillageComboboxProps {
  id: string;
  value: string;
  onChange: (next: string) => void;
  villages: VillageRecord[];
  language: SupportedLanguage;
  placeholder: string;
  /** False while the district file is still loading, so no premature "pending" hint shows. */
  ready: boolean;
}

/** Free-text village field with tappable suggestions from the taluka's list. */
export const VillageCombobox: React.FC<VillageComboboxProps> = ({
  id,
  value,
  onChange,
  villages,
  language,
  placeholder,
  ready,
}) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = open ? filterVillages(villages, value) : [];
  const listId = `${id}-list`;
  const copy = COPY[language];

  const choose = (village: VillageRecord) => {
    onChange(village.name[language]);
    setOpen(false);
    setActive(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const next = Math.max(0, Math.min(matches.length - 1, active + step));
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && open && matches[active]) {
      e.preventDefault();
      choose(matches[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={matches.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={matches[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] placeholder:text-[#7c8c7c] focus:border-[#3a5a40] focus:outline-none"
      />
      {matches.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-y-auto overscroll-contain rounded-xl border border-[#d6ddd0] bg-[#faf9f6] py-1 shadow-lg"
        >
          <li role="presentation" className="sticky top-0 z-10 -mt-1 border-b border-[#e2e8dd] bg-[#f0ebe1] px-3.5 py-2 text-[11px] font-medium text-[#4a5c4a]">
            {matches.length === villages.length ? copy.all(villages.length) : copy.some(matches.length, villages.length)}
          </li>
          {matches.map((village, index) => (
            <li
              key={village.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // Keep focus on the input so the tap lands before the list closes.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(village)}
              className={`flex min-h-[48px] cursor-pointer items-center justify-between gap-3 px-3.5 text-sm text-[#2c362c] hover:bg-[#f0ebe1] ${
                index === active ? 'bg-[#efe9dc]' : ''
              }`}
            >
              <span>{village.name[language]}</span>
              {village.name.gu !== village.name.en && (
                <span className="text-xs text-[#4a5c4a]">{language === 'en' ? village.name.gu : village.name.en}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {ready && villages.length === 0 && (
        <p className="mt-1.5 text-[11px] leading-snug text-[#4a5c4a]">{copy.pending}</p>
      )}
      {ready && villages.length > 0 && value.trim() && filterVillages(villages, value, 1).length === 0 && (
        <p className="mt-1.5 text-[11px] leading-snug text-[#4a5c4a]">{copy.custom}</p>
      )}
    </div>
  );
};
