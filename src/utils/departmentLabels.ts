import type { SupportedLanguage } from '../types/app';

const LABELS: Record<string, Record<SupportedLanguage, string>> = {
  police: { en: 'Police emergency', gu: 'પોલીસ ઇમરજન્સી', hi: 'पुलिस आपातकाल' },
  forest: { en: 'Forest Department', gu: 'વન વિભાગ', hi: 'वन विभाग' },
  'gpcb-ho': { en: 'Pollution Board head office', gu: 'પ્રદૂષણ બોર્ડ વડી કચેરી', hi: 'प्रदूषण बोर्ड मुख्यालय' },
  'gpcb-ro': { en: 'Pollution Board regional office', gu: 'પ્રદૂષણ બોર્ડ પ્રાદેશિક કચેરી', hi: 'प्रदूषण बोर्ड क्षेत्रीय कार्यालय' },
  swagat: { en: 'SWAGAT grievance programme', gu: 'સ્વાગત ફરિયાદ કાર્યક્રમ', hi: 'स्वागत शिकायत कार्यक्रम' },
  cpgrams: { en: 'Central grievance portal', gu: 'કેન્દ્રીય ફરિયાદ પોર્ટલ', hi: 'केंद्रीय शिकायत पोर्टल' },
  ngt: { en: 'National Green Tribunal', gu: 'નેશનલ ગ્રીન ટ્રિબ્યુનલ', hi: 'राष्ट्रीय हरित अधिकरण' },
  ngo: { en: 'Civil society help', gu: 'સ્વૈચ્છિક સંસ્થા મદદ', hi: 'स्वयंसेवी संस्था सहायता' },
  collector: { en: 'District Collector', gu: 'જિલ્લા કલેક્ટર', hi: 'ज़िला कलेक्टर' },
  sdm: { en: 'Prant officer (SDM)', gu: 'પ્રાંત અધિકારી (SDM)', hi: 'प्रांत अधिकारी (SDM)' },
  mamlatdar: { en: 'Mamlatdar office', gu: 'મામલતદાર કચેરી', hi: 'मामलतदार कार्यालय' },
  tdo: { en: 'Taluka Development Officer', gu: 'તાલુકા વિકાસ અધિકારી', hi: 'तालुका विकास अधिकारी' },
  ddo: { en: 'District Development Officer', gu: 'જિલ્લા વિકાસ અધિકારી', hi: 'ज़िला विकास अधिकारी' },
  municipal: { en: 'Municipal body', gu: 'મ્યુનિસિપલ કચેરી', hi: 'नगर निकाय' },
  'sp-police': { en: 'District police office', gu: 'જિલ્લા પોલીસ કચેરી', hi: 'ज़िला पुलिस कार्यालय' },
  'noise-police': { en: 'Police noise officer', gu: 'પોલીસ ધ્વનિ અધિકારી', hi: 'पुलिस ध्वनि अधिकारी' },
  'water-resources': { en: 'Water resources department', gu: 'જળ સંપત્તિ વિભાગ', hi: 'जल संसाधन विभाग' },
  'gram-panchayat': { en: 'Gram Panchayat', gu: 'ગ્રામ પંચાયત', hi: 'ग्राम पंचायत' },
};

const OTHER = { en: 'Public office', gu: 'સરકારી કચેરી', hi: 'सरकारी कार्यालय' };

/** A readable name for the internal office code. The code itself is never shown to citizens. */
export function departmentLabel(code: string, language: SupportedLanguage): string {
  return (LABELS[code] ?? OTHER)[language];
}

export const hasDepartmentLabel = (code: string): boolean => code in LABELS;
