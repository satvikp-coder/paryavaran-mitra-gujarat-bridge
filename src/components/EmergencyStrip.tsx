import { ArrowUpRight, Phone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { EMERGENCY_CONTACTS } from '../data/emergencyContacts';

export function EmergencyStrip() {
  const { t } = useLanguage();

  return (
    <section
      aria-label={t.emergencyStripTitle}
      className="border-b border-[#3a5a40]/14 bg-[#faf8f3]"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 divide-y divide-[#3a5a40]/14 sm:grid-cols-3 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
          <div className="flex items-center py-5 sm:col-span-3 sm:border-r-0 sm:py-3 lg:col-span-1 lg:border-r lg:py-5 lg:pr-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a45643]">
              {t.emergencyStripTitle}
            </p>
          </div>

          {EMERGENCY_CONTACTS.map((contact) => (
            <a
              key={contact.id}
              href={contact.href}
              className="group flex min-h-[68px] items-center justify-between gap-3 py-5 transition-colors duration-200 hover:bg-[#efe9dc]/45 sm:px-4 lg:px-6"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Phone
                    className={`h-3.5 w-3.5 shrink-0 ${
                      contact.urgent ? 'text-[#a45643]' : 'text-[#3a5a40]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium leading-snug text-[#4a5c4a]">
                    {t[contact.labelKey]}
                  </span>
                </div>
                <p
                  className={`font-editorial mt-1 whitespace-nowrap text-[min(1.125rem,6.5vw)] font-medium tabular-nums lg:text-xl ${
                    contact.urgent ? 'text-[#8c4332]' : 'text-[#18291c]'
                  }`}
                >
                  {contact.number}
                </p>
              </div>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[#a3b18a] transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#18291c]"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
