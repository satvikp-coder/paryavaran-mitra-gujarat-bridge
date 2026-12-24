import { useEffect, useState } from 'react';
import { CloudOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const COPY = {
  en: 'Offline Mode — Cached districts & your saved cases remain available',
  gu: 'ઑફલાઇન મોડ — અગાઉ ખોલેલા જિલ્લા અને તમારા સાચવેલા કેસ ઉપલબ્ધ છે',
  hi: 'ऑफ़लाइन मोड — पहले खोले गए ज़िले और आपके सहेजे गए केस उपलब्ध हैं',
};

export function OfflinePill() {
  const { language } = useLanguage();
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    update();
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  return (
    // The live region stays mounted so screen readers announce the change.
    <div role="status" className="no-print pointer-events-none fixed inset-x-0 bottom-28 z-40 flex justify-center px-4 md:bottom-6">
      {offline && (
        <p className="flex max-w-md items-center gap-2 rounded-full border border-[#c87965]/40 bg-[#18291c]/95 px-4 py-2 text-center text-xs font-medium leading-snug text-[#faf8f3] shadow-lg">
          <CloudOff className="h-4 w-4 shrink-0 text-[#d98a73]" aria-hidden="true" />
          <span>{COPY[language]}</span>
        </p>
      )}
    </div>
  );
}
