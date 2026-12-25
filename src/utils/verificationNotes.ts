import type { SupportedLanguage } from '../types/app';

type Text = Record<SupportedLanguage, string>;

const GENERIC: Text = {
  en: 'Please confirm these details with the office before relying on them.',
  gu: 'આ વિગત પર આધાર રાખતા પહેલાં કચેરી સાથે ખાતરી કરો.',
  hi: 'इस जानकारी पर भरोसा करने से पहले कार्यालय से पुष्टि करें।',
};

const leftOut = (en: string, gu: string, hi: string): Text => ({
  en: `A phone number is not shown: ${en}`,
  gu: `ફોન નંબર દર્શાવ્યો નથી: ${gu}`,
  hi: `फ़ोन नंबर नहीं दिखाया गया: ${hi}`,
});

/** Data files keep one English note per record; this gives each the citizen's language. */
const NOTES: Record<string, Text> = {
  'Only 079-23232152 and the chairman mailbox were found on an official .gov.in page.': {
    en: 'Only 079-23232152 and the Chairman’s email could be confirmed on an official website.',
    gu: 'સત્તાવાર વેબસાઇટ પર ફક્ત 079-23232152 અને અધ્યક્ષના ઈમેલની ખાતરી થઈ છે.',
    hi: 'आधिकारिक वेबसाइट पर केवल 079-23232152 और अध्यक्ष के ईमेल की पुष्टि हुई है।',
  },
  'File on the official portal. No confirmed public helpline number.': {
    en: 'File on the official portal. No confirmed public helpline number.',
    gu: 'સત્તાવાર પોર્ટલ પર ફરિયાદ નોંધો. કોઈ પુષ્ટિ થયેલો હેલ્પલાઇન નંબર નથી.',
    hi: 'आधिकारिक पोर्टल पर शिकायत दर्ज करें। कोई पुष्ट हेल्पलाइन नंबर नहीं है।',
  },
  'Confirm current registry desk extension before courier dispatch.': {
    en: 'Confirm the registry desk’s current extension before sending anything by courier.',
    gu: 'કુરિયર મોકલતા પહેલાં રજિસ્ટ્રી વિભાગનો હાલનો એક્સ્ટેન્શન નંબર જાણી લો.',
    hi: 'कूरियर भेजने से पहले रजिस्ट्री का वर्तमान एक्सटेंशन नंबर पता करें।',
  },
  'Secondary source; confirm phone, email and block number.': {
    en: 'Not from an official page. Confirm the phone, email and block number first.',
    gu: 'સત્તાવાર પાન પરથી નથી. પહેલાં ફોન, ઈમેલ અને બ્લોક નંબરની ખાતરી કરો.',
    hi: 'आधिकारिक पृष्ठ से नहीं। पहले फ़ोन, ईमेल और ब्लॉक नंबर की पुष्टि करें।',
  },
  '155303 is on the official helpline page; the complaint mailbox was not found there.': {
    en: '155303 is the official helpline. The complaint email is not confirmed.',
    gu: '155303 સત્તાવાર હેલ્પલાઇન છે. ફરિયાદ માટેના ઈમેલની પુષ્ટિ થઈ નથી.',
    hi: '155303 आधिकारिक हेल्पलाइन है। शिकायत ईमेल की पुष्टि नहीं हुई है।',
  },
  'The Board’s office page shows no phone for this office, so this number is unconfirmed.': {
    en: 'The Board’s office page shows no phone for this office, so this number is unconfirmed.',
    gu: 'બોર્ડના પાન પર આ કચેરીનો ફોન નથી, તેથી આ નંબરની પુષ્ટિ થઈ નથી.',
    hi: 'बोर्ड के पृष्ठ पर इस कार्यालय का फ़ोन नहीं है, इसलिए यह नंबर अपुष्ट है।',
  },
  'Confirm current phone number for Moraiya rural office.': {
    en: 'Confirm the Moraiya rural office’s current phone number.',
    gu: 'મોરૈયા ગ્રામ્ય કચેરીનો હાલનો ફોન નંબર જાણી લો.',
    hi: 'मोरैया ग्रामीण कार्यालय का वर्तमान फ़ोन नंबर पता करें।',
  },
  'No confirmed phone or email for this officer. Dial 112, or deliver your letter to a police station.': {
    en: 'No confirmed phone or email for this officer. Dial 112, or deliver your letter to a police station.',
    gu: 'આ અધિકારીનો પુષ્ટિ થયેલો ફોન કે ઈમેલ નથી. 112 પર ફોન કરો અથવા પોલીસ સ્ટેશનમાં અરજી આપો.',
    hi: 'इस अधिकारी का पुष्ट फ़ोन या ईमेल नहीं है। 112 पर फ़ोन करें या थाने में पत्र दें।',
  },
  'Verify active direct extension at the District Panchayat.': {
    en: 'Confirm the direct extension with the District Panchayat.',
    gu: 'સીધા એક્સ્ટેન્શન નંબરની જિલ્લા પંચાયતમાં ખાતરી કરો.',
    hi: 'सीधे एक्सटेंशन नंबर की ज़िला पंचायत से पुष्टि करें।',
  },
  'A value is left out: the source prints it truncated.': {
    en: 'One detail is not shown because the official page prints it incomplete.',
    gu: 'સત્તાવાર પાન પર અધૂરી હોવાથી એક વિગત દર્શાવી નથી.',
    hi: 'आधिकारिक पृष्ठ पर अधूरी होने से एक जानकारी नहीं दिखाई गई।',
  },
  'A phone number is left out: the source lists it for more than one taluka.': leftOut(
    'the official page lists it for more than one taluka.',
    'સત્તાવાર પાન તે એકથી વધુ તાલુકા માટે દર્શાવે છે.',
    'आधिकारिक पृष्ठ इसे एक से अधिक तालुकों के लिए दिखाता है।',
  ),
  'A phone number is left out: its STD code is not the one the district publishes for this taluka.': leftOut(
    'its STD code does not match this taluka.',
    'તેનો STD કોડ આ તાલુકા સાથે મેળ ખાતો નથી.',
    'उसका STD कोड इस तालुका से मेल नहीं खाता।',
  ),
  'A value is left out: the source prints it in a form that cannot be this office.': {
    en: 'One detail is not shown because it cannot belong to this office as printed.',
    gu: 'છાપેલી વિગત આ કચેરીની હોઈ શકે નહીં, તેથી દર્શાવી નથી.',
    hi: 'छपी जानकारी इस कार्यालय की नहीं हो सकती, इसलिए नहीं दिखाई गई।',
  },
  'A phone number is left out: its area code belongs to another taluka.': leftOut(
    'its area code belongs to another taluka.',
    'તેનો એરિયા કોડ બીજા તાલુકાનો છે.',
    'उसका एरिया कोड दूसरे तालुका का है।',
  ),
  'An email is left out: offices in two districts are listed with the same mailbox.': {
    en: 'An email is not shown: offices in two districts are listed with the same address.',
    gu: 'ઈમેલ દર્શાવ્યો નથી: બે જિલ્લાની કચેરીઓ માટે એક જ સરનામું છપાયું છે.',
    hi: 'ईमेल नहीं दिखाया गया: दो ज़िलों के कार्यालयों का एक ही पता छपा है।',
  },
  'Confirm landline after recent district panchayat directory update.': {
    en: 'The directory changed recently. Confirm the landline number.',
    gu: 'ડિરેક્ટરી તાજેતરમાં બદલાઈ છે. લેન્ડલાઇન નંબરની ખાતરી કરો.',
    hi: 'निर्देशिका हाल में बदली है। लैंडलाइन नंबर की पुष्टि करें।',
  },
  'These contacts were not found on a .gov.in or .nic.in page.': {
    en: 'These contacts could not be confirmed on an official website.',
    gu: 'સત્તાવાર વેબસાઇટ પર આ સંપર્કોની ખાતરી થઈ નથી.',
    hi: 'आधिकारिक वेबसाइट पर इन संपर्कों की पुष्टि नहीं हुई।',
  },
  'GPCB lists this office at Halol GIDC, not Civil Lines Godhra. The phone printed there carries a Bhavnagar STD code, so no phone is shown.': {
    en: 'This office is at Halol GIDC, not Civil Lines Godhra. No phone is shown because the printed one has a Bhavnagar STD code.',
    gu: 'આ કચેરી હાલોલ GIDC માં છે, ગોધરા સિવિલ લાઇન્સમાં નહીં. છાપેલા નંબરમાં ભાવનગરનો STD કોડ હોવાથી ફોન દર્શાવ્યો નથી.',
    hi: 'यह कार्यालय हालोल GIDC में है, गोधरा सिविल लाइन्स में नहीं। छपे नंबर में भावनगर का STD कोड है, इसलिए फ़ोन नहीं दिखाया गया।',
  },
  'Direct landline not yet verified — email or visit the Mamlatdar office.': {
    en: 'No confirmed direct landline. Email or visit the Mamlatdar office.',
    gu: 'સીધો લેન્ડલાઇન નંબર પુષ્ટ નથી. ઈમેલ કરો અથવા મામલતદાર કચેરીએ જાઓ.',
    hi: 'सीधा लैंडलाइन नंबर पुष्ट नहीं है। ईमेल करें या मामलतदार कार्यालय जाएँ।',
  },
  'A mobile number is left out: the source lists it for officers of two districts.': {
    en: 'A mobile number is not shown: it is listed for officers of two districts.',
    gu: 'મોબાઇલ નંબર દર્શાવ્યો નથી: તે બે જિલ્લાના અધિકારીઓ માટે છપાયો છે.',
    hi: 'मोबाइल नंबर नहीं दिखाया गया: वह दो ज़िलों के अधिकारियों के लिए छपा है।',
  },
  'The source lists one mailbox for two talukas; confirm by phone before relying on it.': {
    en: 'Two talukas share this email address. Confirm by phone before relying on it.',
    gu: 'બે તાલુકા માટે એક જ ઈમેલ છે. આધાર રાખતા પહેલાં ફોનથી ખાતરી કરો.',
    hi: 'दो तालुकों का एक ही ईमेल है। भरोसा करने से पहले फ़ोन से पुष्टि करें।',
  },
};

export const hasVerificationNote = (note: string): boolean => note in NOTES;

/** An unknown note is never shown as written: it may be an internal remark. */
export function verificationNoteText(note: string, language: SupportedLanguage): string {
  return (NOTES[note] ?? GENERIC)[language];
}
