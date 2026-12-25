import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  FileDown,
  Mail,
  MessageCircle,
  Phone,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DataGate, DataPending } from '../components/DataStates';
import { SubmissionGuidePanel } from '../components/SubmissionGuidePanel';
import { WorkspaceBanner } from '../components/WorkspaceBanner';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../hooks/useData';
import type {
  AppRoute,
  AuthorityRecord,
  BoardsSubTab,
  CivicContextDraft,
  ComplaintFormValues,
  LetterLanguage,
  TrackedCaseRecord,
} from '../types/app';
import {
  createTrackedCaseFromDraft,
  saveTrackedCase,
} from '../utils/caseTracker';
import {
  buildMailto,
  buildWhatsAppShareUrl,
  generateComplaintLetter,
  getSampleDescription,
  isUneditedSample,
  supportsEpaSec19Notice,
  canAddEpaSec19Notice,
} from '../utils/complaintGenerator';
import {
  getIssueCategories,
  getOrderedDistricts,
  resolveEscalationLadder,
  needsOfficeChoice,
  defaultTalukaId,
  resolveSubmissionGuide,
} from '../utils/routingEngine';

export interface ComplaintStudioViewProps {
  /** Active handoff payload populated by AuthorityRouterView. */
  draftContext?: CivicContextDraft;
  onNavigate: (route: AppRoute, options?: { boardsTab?: BoardsSubTab }) => void;
  /** The letter as it was left, if this tab has one. */
  savedDraft?: ComplaintFormValues | null;
  onDraftChange?: (values: ComplaintFormValues) => void;
  onSelectContext?: (patch: CivicContextDraft) => void;
}

const PASTE_HINT = {
  en: 'This letter is too long for an email link. Tapping Email copies it, so paste it into the message.',
  gu: 'આ અરજી ઈમેલ લિંક માટે લાંબી છે. ઈમેલ દબાવતાં તે કૉપી થશે; સંદેશમાં પેસ્ટ કરો.',
  hi: 'यह पत्र ईमेल लिंक के लिए लंबा है। ईमेल दबाने पर यह कॉपी हो जाएगा; संदेश में पेस्ट करें।',
};
const COPY_FAILED_HINT = {
  en: 'Copying is blocked in this browser. Select the letter below and copy it by hand, or use Print.',
  gu: 'આ બ્રાઉઝરમાં કૉપી બંધ છે. નીચેની અરજી પસંદ કરી જાતે કૉપી કરો, અથવા પ્રિન્ટ કરો.',
  hi: 'इस ब्राउज़र में कॉपी बंद है। नीचे का पत्र चुनकर स्वयं कॉपी करें, या प्रिंट करें।',
};
const CLEAR_COPY = {
  en: { clear: 'Clear form', confirm: 'Tap again to clear what you typed' },
  gu: { clear: 'ફોર્મ ખાલી કરો', confirm: 'લખેલું ભૂંસવા ફરી દબાવો' },
  hi: { clear: 'फ़ॉर्म साफ़ करें', confirm: 'लिखा हुआ मिटाने के लिए फिर दबाएँ' },
};
const STORAGE_HINT = {
  en: 'This phone would not save the case: storage is full or blocked. Copy or print the letter to keep it.',
  gu: 'કેસ સાચવી શકાયો નથી: ફોનનો સ્ટોરેજ ભરેલો અથવા બંધ છે. અરજી કૉપી અથવા પ્રિન્ટ કરી રાખો.',
  hi: 'केस सहेजा नहीं जा सका: फ़ोन का स्टोरेज भरा या बंद है। पत्र कॉपी या प्रिंट करके रखें।',
};
const PM_DESK_PHONE = '+919714839280'; // tel: only, never wa.me
const PM_DESK_EMAIL = 'paryavaranmitra@yahoo.com';

const STUDIO_COPY = {
  en: {
    useRouterCta: 'Use 3-Step Router',
    contextLoaded: 'Loaded from Find Authority',
    previewJump: 'Jump to Letter Preview',
    formHeading: 'Complaint Details',
    formSubheading: 'Complete the essentials below. Your formal legal letter updates live.',

    secContext: '01 · District, Issue & Recipient',
    districtLabel: 'District (34 Gujarat Districts)',
    talukaLabel: 'Taluka / Zone',
    talukaAll: 'District-wide / All',
    issueLabel: 'Issue Category',
    authorityLabel: 'Recipient Authority',

    secLanguage: '02 · Letter Language & Privacy',
    letterLangLabel: 'Output Letter Language',
    langGu: 'ગુજરાતી',
    langEn: 'English',
    langBi: 'Bilingual',
    anonymousToggle: 'Submit as Anonymous Public-Interest Representation',
    anonymousAllowedNote:
      'This authority accepts anonymous factual complaints with photo/location proof.',
    anonymousSendNote: 'Sending from your own email, phone or in person shows who you are, even if the letter is unsigned.',
    anonymousKeptNote:
      'Your letter is still anonymous and this office may not act on it. Choose another recipient, or add your details.',
    includeIdentityBtn: 'Include my name and contact',
    anonymousBlockedNote:
      'Formal filings to this office (e.g., SWAGAT / CPGRAMS / Revenue) require applicant identity. If you fear retaliation, consider routing via the Paryavaran Mitra Desk below.',

    secApplicant: '03 · Applicant & Incident Details',
    applicantNameLabel: 'Applicant Name',
    applicantNamePh: 'e.g., Rameshbhai Patel',
    applicantContactLabel: 'Mobile or Email',
    applicantContactPh: 'e.g., +91 98XXX XXXXX or email',
    villageLabel: 'Village / Ward & Landmark',
    villagePh: 'e.g., Ranjitnagar, near primary school',
    surveyLabel: 'Survey / GIDC Plot No. (optional)',
    surveyPh: 'e.g., Plot 1403 or Survey 82',
    dateLabel: 'Incident Date',
    patternLabel: 'Time / Frequency Pattern',
    patternPh: 'e.g., Daily 11 PM – 2 AM',
    descLabel: 'Brief Factual Description',
    descPh: 'Describe what happened, who is affected, and visible impacts calmly and factually.',
    fillExample: 'Fill Realistic Example (sample text)',
    descMissing: 'Describe the incident first. Print, copy, email, share and save stay off until you do.',
    sampleWarning: 'Replace the example text with your real incident details before sending',
    chooseOffice: 'Choose your office',
    chooseOfficeNote: 'This district has more than one such office, and we found no official list of which talukas each covers. Choose your taluka above, or pick the office for your area; phone it to confirm.',
    priorRefLabel: 'Prior Complaint / Inward Ref No. (optional)',
    priorRefPh: 'e.g., AMC-155303-2026 or GPCB inward no.',

    secEvidence: '04 · Evidence Annexures',
    evidenceSub: 'Checked items are automatically added to the letter annexures list.',

    secNotice: '05 · Statutory Notice Option',
    epaNoticeTitle: 'State intent to give a 60-Day EPA Section 19 notice',
    epaNoticeDesc:
      'Adds your intent to give notice. The notice itself must be in Form IV, sent by registered post A.D. to GPCB, the State Government and the Ministry of Environment.',

    previewEyebrow: 'Live Printable Representation',
    previewHeading: 'Formal Legal Letter Preview',
    printBtn: 'Print / Save as PDF',
    copyBtn: 'Copy Letter',
    copiedBtn: 'Copied',
    emailBtn: 'Open in Email',
    emailDisabledHint: 'This authority has no email listed — use Call, Portal, or Copy.',
    whatsappBtn: 'Share on WhatsApp',
    saveBtn: 'Save to My Tracker',
    savedToastPrefix: 'Saved to My Tracker with reference',
    viewTrackerBtn: 'View in My Tracker',
    escalateTitle: 'Severe Environmental Case? Escalate to Paryavaran Mitra Desk',
    escalateDesc:
      'Share your drafted summary directly with the Ahmedabad advocacy desk for guidance before filing an NGT or EPA Section 19 notice.',
    escalateCall: 'Call Desk',
    escalateEmail: 'Email Desk',
    inwardBoxLabel: 'Office Acknowledgement / Inward Stamp Box',
  },
  gu: {
    useRouterCta: '3-પગલાં રાઉટર ખોલો',
    contextLoaded: 'અધિકારી રાઉટરમાંથી માહિતી આવી ગઈ',
    previewJump: 'અરજી પૂર્વાવલોકન જુઓ',
    formHeading: 'ફરિયાદની વિગતો',
    formSubheading: 'નીચેની જરૂરી વિગતો ભરો — તમારી કાયદેસર અરજી તરત જ તૈયાર થશે.',

    secContext: '01 · જિલ્લો, સમસ્યા અને કચેરી',
    districtLabel: 'જિલ્લો (ગુજરાતના 34 જિલ્લા)',
    talukaLabel: 'તાલુકો / ઝોન',
    talukaAll: 'જિલ્લા સ્તરે / બધા',
    issueLabel: 'સમસ્યાનો પ્રકાર',
    authorityLabel: 'અરજી મેળવનાર અધિકારી',

    secLanguage: '02 · અરજીની ભાષા અને ગોપનીયતા',
    letterLangLabel: 'પત્રની ભાષા',
    langGu: 'ગુજરાતી',
    langEn: 'English',
    langBi: 'દ્વિભાષી',
    anonymousToggle: 'જાહેર હિતમાં અનામી અરજી તરીકે રજૂ કરો',
    anonymousAllowedNote:
      'આ કચેરી પુરાવા સાથેની અનામી હકીકતલક્ષી ફરિયાદ સ્વીકારે છે.',
    anonymousSendNote: 'તમારા ઇમેઇલ, ફોન કે રૂબરૂ મોકલવાથી, પત્ર અનામી હોય તો પણ, તમારી ઓળખ છતી થાય છે.',
    anonymousKeptNote:
      'તમારો પત્ર હજી અનામી છે અને આ કચેરી તેના પર કાર્યવાહી ન પણ કરે. બીજી કચેરી પસંદ કરો અથવા તમારી વિગત ઉમેરો.',
    includeIdentityBtn: 'મારું નામ અને સંપર્ક ઉમેરો',
    anonymousBlockedNote:
      'આ કચેરી (જેમ કે સ્વાગત / CPGRAMS / મહેસૂલ) માં અરજદારનું નામ જરૂરી છે. સલામતીની ચિંતા હોય તો નીચે પર્યાવરણ મિત્ર ડેસ્કનો સંપર્ક કરો.',

    secApplicant: '03 · અરજદાર અને ઘટનાની વિગત',
    applicantNameLabel: 'અરજદારનું નામ',
    applicantNamePh: 'દા.ત., રમેશભાઈ પટેલ',
    applicantContactLabel: 'મોબાઇલ અથવા ઈમેલ',
    applicantContactPh: 'દા.ત., +91 98XXX XXXXX',
    villageLabel: 'ગામ / વોર્ડ અને નજીકની ઓળખ',
    villagePh: 'દા.ત., રણજીતનગર, પ્રાથમિક શાળા પાસે',
    surveyLabel: 'સર્વે / GIDC પ્લોટ નં. (વૈકલ્પિક)',
    surveyPh: 'દા.ત., પ્લોટ 1403 કે સર્વે 82',
    dateLabel: 'ઘટનાની તારીખ',
    patternLabel: 'સમય / આવર્તન',
    patternPh: 'દા.ત., દરરોજ રાત્રે 11 થી 2',
    descLabel: 'ટૂંકી હકીકતલક્ષી વિગત',
    descPh: 'શું બન્યું, કોને અસર થઈ અને કેવું નુકસાન થયું તે શાંતિથી અને સ્પષ્ટ લખો.',
    fillExample: 'વાસ્તવિક ઉદાહરણ ભરો (નમૂનાનું લખાણ)',
    descMissing: 'પહેલાં ઘટનાની વિગત લખો. ત્યાં સુધી પ્રિન્ટ, કોપી, ઈમેલ, શેર અને સાચવવાનું બંધ રહેશે.',
    sampleWarning: 'મોકલતા પહેલાં ઉદાહરણના લખાણને બદલે તમારી ખરી ઘટનાની વિગત લખો',
    chooseOffice: 'તમારી કચેરી પસંદ કરો',
    chooseOfficeNote: 'આ જિલ્લામાં આવી એકથી વધુ કચેરીઓ છે, અને કઈ કચેરી કયા તાલુકા સંભાળે છે તેની સત્તાવાર યાદી અમને મળી નથી. ઉપર તમારો તાલુકો પસંદ કરો, અથવા તમારા વિસ્તારની કચેરી પસંદ કરી ફોનથી ખાતરી કરો.',
    priorRefLabel: 'અગાઉની ફરિયાદ / ઇનવર્ડ નંબર (વૈકલ્પિક)',
    priorRefPh: 'દા.ત., AMC-155303 અથવા GPCB નંબર',

    secEvidence: '04 · બિડાણ (પુરાવાની યાદી)',
    evidenceSub: 'પસંદ કરેલ મુદ્દા આપમેળે પત્રના બિડાણ વિભાગમાં ઉમેરાશે.',

    secNotice: '05 · કાયદાકીય નોટિસ વિકલ્પ',
    epaNoticeTitle: 'EPA કલમ 19 હેઠળ 60 દિવસની નોટિસ આપવાનો ઇરાદો જણાવો',
    epaNoticeDesc:
      'આ માત્ર ઇરાદો ઉમેરે છે. ખરી નોટિસ ફોર્મ IV માં, રજિસ્ટર્ડ પોસ્ટ એ.ડી.થી GPCB, રાજ્ય સરકાર અને પર્યાવરણ મંત્રાલયને મોકલવી પડે છે.',

    previewEyebrow: 'પ્રિન્ટ કરી શકાય તેવી અરજી',
    previewHeading: 'ઔપચારિક કાયદેસર પત્ર પૂર્વાવલોકન',
    printBtn: 'પ્રિન્ટ / PDF સાચવો',
    copyBtn: 'પત્ર કોપી કરો',
    copiedBtn: 'કોપી થયો',
    emailBtn: 'ઈમેલમાં ખોલો',
    emailDisabledHint: 'આ કચેરીનો ઈમેલ ઉપલબ્ધ નથી — ફોન, પોર્ટલ અથવા કોપીનો ઉપયોગ કરો.',
    whatsappBtn: 'વોટ્સએપ પર શેર કરો',
    saveBtn: 'મારા ટ્રેકરમાં સાચવો',
    savedToastPrefix: 'ટ્રેકરમાં સાચવાયું — સંદર્ભ નંબર:',
    viewTrackerBtn: 'મારા ટ્રેકરમાં જુઓ',
    escalateTitle: 'ગંભીર પર્યાવરણ સમસ્યા? પર્યાવરણ મિત્ર ડેસ્કનો સંપર્ક કરો',
    escalateDesc:
      'NGT અથવા EPA કલમ 19 નોટિસ પહેલાં અમદાવાદ કાનૂની માર્ગદર્શન ડેસ્ક સાથે તમારી અરજીનો સાર શેર કરો.',
    escalateCall: 'ડેસ્ક પર ફોન કરો',
    escalateEmail: 'ઈમેલ ડેસ્ક',
    inwardBoxLabel: 'પહોંચ / ઇનવર્ડ નંબર બોક્સ',
  },
  hi: {
    useRouterCta: '3-चरणीय राउटर खोलें',
    contextLoaded: 'अधिकारी राउटर से जानकारी लोड हुई',
    previewJump: 'पत्र पूर्वावलोकन देखें',
    formHeading: 'शिकायत का विवरण',
    formSubheading: 'नीचे आवश्यक विवरण भरें — आपका औपचारिक कानूनी पत्र तुरंत अपडेट होगा।',

    secContext: '01 · ज़िला, समस्या और प्राप्तकर्ता',
    districtLabel: 'ज़िला (गुजरात के 34 ज़िले)',
    talukaLabel: 'तालुका / ज़ोन',
    talukaAll: 'ज़िला स्तर / सभी',
    issueLabel: 'समस्या श्रेणी',
    authorityLabel: 'प्राप्तकर्ता अधिकारी',

    secLanguage: '02 · पत्र की भाषा और गोपनीयता',
    letterLangLabel: 'पत्र की आउटपुट भाषा',
    langGu: 'ગુજરાતી',
    langEn: 'English',
    langBi: 'द्विभाषी',
    anonymousToggle: 'जनहित में अनाम आवेदन के रूप में भेजें',
    anonymousAllowedNote:
      'यह कार्यालय प्रमाण सहित अनाम तथ्यात्मक शिकायत स्वीकार करता है।',
    anonymousSendNote: 'अपने ईमेल, फ़ोन या स्वयं जाकर भेजने से, पत्र अनाम होने पर भी, आपकी पहचान ज़ाहिर होती है।',
    anonymousKeptNote:
      'आपका पत्र अभी भी अनाम है और यह कार्यालय उस पर कार्रवाई न भी करे। दूसरा कार्यालय चुनें या अपना विवरण जोड़ें।',
    includeIdentityBtn: 'मेरा नाम और संपर्क जोड़ें',
    anonymousBlockedNote:
      'इस कार्यालय (स्वागत / CPGRAMS / राजस्व) हेतु आवेदक का नाम आवश्यक है। सुरक्षा संबंधी चिंता होने पर नीचे पर्यावरण मित्र डेस्क से संपर्क करें।',

    secApplicant: '03 · आवेदक एवं घटना विवरण',
    applicantNameLabel: 'आवेदक का नाम',
    applicantNamePh: 'जैसे: रमेशभाई पटेल',
    applicantContactLabel: 'मोबाइल या ईमेल',
    applicantContactPh: 'जैसे: +91 98XXX XXXXX',
    villageLabel: 'गाँव / वार्ड और निकटतम पहचान',
    villagePh: 'जैसे: रंजीत नगर, प्राथमिक स्कूल के पास',
    surveyLabel: 'सर्वे / GIDC प्लॉट सं. (वैकल्पिक)',
    surveyPh: 'जैसे: प्लॉट 1403 या सर्वे 82',
    dateLabel: 'घटना की तिथि',
    patternLabel: 'समय / आवृत्ति',
    patternPh: 'जैसे: प्रतिदिन रात 11–2 बजे',
    descLabel: 'संक्षिप्त तथ्यात्मक विवरण',
    descPh: 'क्या हुआ, कौन प्रभावित है और क्या क्षति हुई — शांत एवं तथ्यात्मक ढंग से लिखें।',
    fillExample: 'वास्तविक उदाहरण भरें (नमूना पाठ)',
    descMissing: 'पहले घटना का विवरण लिखें। तब तक प्रिंट, कॉपी, ईमेल, साझा करना और सहेजना बंद रहेगा।',
    sampleWarning: 'भेजने से पहले उदाहरण पाठ की जगह अपनी असली घटना का विवरण लिखें',
    chooseOffice: 'अपना कार्यालय चुनें',
    chooseOfficeNote: 'इस ज़िले में ऐसे एक से अधिक कार्यालय हैं, और कौन-सा कार्यालय किन तालुकों को देखता है इसकी आधिकारिक सूची हमें नहीं मिली। ऊपर अपना तालुका चुनें, या अपने क्षेत्र का कार्यालय चुनकर फ़ोन से पुष्टि करें।',
    priorRefLabel: 'पूर्व शिकायत / आवक संदर्भ सं. (वैकल्पिक)',
    priorRefPh: 'जैसे: AMC-155303 या GPCB नंबर',

    secEvidence: '04 · संलग्न प्रमाण (Annexures)',
    evidenceSub: 'चुने गए बिंदु स्वतः पत्र के संलग्नक अनुभाग में जुड़ जाएंगे।',

    secNotice: '05 · वैधानिक नोटिस विकल्प',
    epaNoticeTitle: 'EPA धारा 19 के तहत 60-दिन की नोटिस देने का इरादा बताएं',
    epaNoticeDesc:
      'यह केवल इरादा जोड़ता है। असली नोटिस फ़ॉर्म IV में, रजिस्टर्ड डाक ए.डी. से GPCB, राज्य सरकार और पर्यावरण मंत्रालय को भेजनी होती है।',

    previewEyebrow: 'प्रिंट करने योग्य आवेदन',
    previewHeading: 'औपचारिक कानूनी पत्र पूर्वावलोकन',
    printBtn: 'प्रिंट / PDF सहेजें',
    copyBtn: 'पत्र कॉपी करें',
    copiedBtn: 'कॉपी हो गया',
    emailBtn: 'ईमेल में खोलें',
    emailDisabledHint: 'इस कार्यालय का ईमेल उपलब्ध नहीं है — कॉल, पोर्टल या कॉपी उपयोग करें।',
    whatsappBtn: 'व्हाट्सएप पर साझा करें',
    saveBtn: 'मेरे ट्रैकर में सहेजें',
    savedToastPrefix: 'ट्रैकर में सहेजा गया — संदर्भ संख्या:',
    viewTrackerBtn: 'मेरे ट्रैकर में देखें',
    escalateTitle: 'गंभीर पर्यावरण मामला? पर्यावरण मित्र डेस्क से जुड़ें',
    escalateDesc:
      'NGT या EPA धारा 19 नोटिस से पहले अहमदाबाद मार्गदर्शन डेस्क के साथ अपना ड्राफ़्ट साझा करें।',
    escalateCall: 'डेस्क को कॉल करें',
    escalateEmail: 'ईमेल डेस्क',
    inwardBoxLabel: 'कार्यालय पावती / आवक मुहर बॉक्स',
  },
};

export function ComplaintStudioView(props: ComplaintStudioViewProps) {
  // The form's initial state needs the starting district's talukas, so wait for that file.
  const [initialId] = useState(() => props.draftContext?.districtId || props.savedDraft?.districtId || 'gj-panchmahal');
  const initial = useData([initialId]);

  if (!initial.ready) {
    return (
      <div className="mx-auto min-h-[60svh] max-w-7xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
        <DataGate state={initial}>{null}</DataGate>
      </div>
    );
  }
  return <StudioWorkspace {...props} />;
}

function StudioWorkspace({ draftContext, savedDraft, onDraftChange, onSelectContext, onNavigate }: ComplaintStudioViewProps) {
  const { language, t } = useLanguage();
  const copy = STUDIO_COPY[language];
  const ISSUE_CATEGORIES = getIssueCategories();

  const blankForm = (districtId: string, talukaId: string, issueId: string): ComplaintFormValues => {
    const issue = ISSUE_CATEGORIES.find((i) => i.id === issueId) ?? ISSUE_CATEGORIES[0];
    return {
      applicantName: '',
      applicantContact: '',
      isAnonymous: false,
      districtId,
      talukaId,
      villageOrLandmark: '',
      surveyOrPlotNo: '',
      // Left blank: the letter must not state a date the citizen never chose.
      incidentDate: '',
      incidentTimeOrPattern: '',
      issueCategoryId: issue.id,
      authorityId: '',
      description: '',
      priorRefNo: '',
      selectedEvidence: issue.evidenceChecklist.slice(0, 2).map((item) => item[language]),
      includeEpaSec19Notice: false,
      letterLanguage: language === 'gu' ? 'gu' : 'bilingual',
    };
  };

  // What was typed comes back as it was; the place and issue follow the router's current choice.
  const [values, setValues] = useState<ComplaintFormValues>(() => {
    const base = savedDraft ?? blankForm('gj-panchmahal', '', 'industrial-pollution');
    const context = draftContext ?? {};
    const issueId = context.issueCategoryId || base.issueCategoryId;
    const placed = context.districtId
      ? { districtId: context.districtId, talukaId: context.talukaId ?? '', villageOrLandmark: context.villageName ?? '' }
      : { districtId: base.districtId, talukaId: base.talukaId, villageOrLandmark: base.villageOrLandmark };
    const samePlace =
      placed.districtId === base.districtId && placed.talukaId === base.talukaId && issueId === base.issueCategoryId;
    const next = {
      ...base,
      ...placed,
      issueCategoryId: issueId,
      authorityId: context.authorityId || (samePlace ? base.authorityId : ''),
    };
    return issueId === base.issueCategoryId ? next : { ...next, selectedEvidence: blankForm('', '', issueId).selectedEvidence };
  });
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => onDraftChange?.(values), [values, onDraftChange]);
  useEffect(() => {
    onSelectContext?.({
      districtId: values.districtId,
      talukaId: values.talukaId,
      villageName: values.villageOrLandmark,
      issueCategoryId: values.issueCategoryId,
    });
  }, [values.districtId, values.talukaId, values.villageOrLandmark, values.issueCategoryId, onSelectContext]);

  const [copied, setCopied] = useState(false);
  const [savedCase, setSavedCase] = useState<TrackedCaseRecord | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  // An imported backup may carry an unknown id; the view then falls back to the first district.
  const known = getOrderedDistricts();
  const data = useData([known.some((d) => d.id === values.districtId) ? values.districtId : known[0].id]);
  const awaitingTalukaFor = useRef<string | null>(null);
  const orderedDistricts = useMemo(() => getOrderedDistricts(), [data.revision]);

  const activeDistrict = useMemo(
    () => orderedDistricts.find((d) => d.id === values.districtId) ?? orderedDistricts[0],
    [orderedDistricts, values.districtId]
  );

  useEffect(() => {
    if (!data.ready || awaitingTalukaFor.current !== values.districtId) return;
    awaitingTalukaFor.current = null;
    const first = defaultTalukaId(activeDistrict) ?? '';
    setValues((prev) => ({ ...prev, talukaId: prev.talukaId || first }));
  }, [data.ready, values.districtId, activeDistrict]);

  const activeIssue = useMemo(
    () => ISSUE_CATEGORIES.find((i) => i.id === values.issueCategoryId) ?? ISSUE_CATEGORIES[0],
    [values.issueCategoryId]
  );

  // Resolve all valid authorities for the selected district/taluka/issue
  const availableAuthorities = useMemo<AuthorityRecord[]>(() => {
    const resolved = resolveEscalationLadder(
      activeDistrict.id,
      activeIssue.id,
      values.talukaId || undefined
    );
    if (!resolved) return [];
    const seen = new Set<string>();
    const list: AuthorityRecord[] = [];
    for (const tier of resolved.tiers) {
      for (const auth of tier.authorities) {
        if (!seen.has(auth.id)) {
          seen.add(auth.id);
          list.push(auth);
        }
      }
    }
    return list;
  }, [activeDistrict.id, activeIssue.id, values.talukaId, data.revision]);

  const activeAuthority = useMemo<AuthorityRecord | undefined>(() => {
    const chosen = availableAuthorities.find((a) => a.id === values.authorityId);
    if (chosen) return chosen;
    const fallback =
      // A written letter defaults to an office that takes one, not to the 112 dispatch line.
      // Pollution letters cite the Water and Air Acts, so they start at the Pollution Board.
      (activeIssue.id === 'industrial-pollution'
        ? availableAuthorities.find((a) => a.department === 'gpcb-ro' || a.department === 'gpcb-ho')
        : availableAuthorities.find((a) => a.department !== 'police')) ??
      availableAuthorities[0];
    return fallback && needsOfficeChoice(fallback, availableAuthorities) ? undefined : fallback;
  }, [availableAuthorities, values.authorityId, activeIssue.id, activeDistrict.id]);
  const activeGuide = activeAuthority ? resolveSubmissionGuide(activeAuthority) : undefined;

  // Keep authorityId valid. Anonymity is the citizen's choice: it is never switched off for
  // them, because that would put their name back into the letter without their noticing.
  useEffect(() => {
    if (!activeAuthority) return;
    setValues((prev) =>
      prev.authorityId === activeAuthority.id ? prev : { ...prev, authorityId: activeAuthority.id }
    );
  }, [activeAuthority]);

  // Keep EPA Sec. 19 toggle off for non-environmental categories
  const canIncludeEpaNotice = canAddEpaSec19Notice(
    activeIssue.id,
    activeAuthority?.department ?? '',
    values.isAnonymous
  );
  useEffect(() => {
    if (!canIncludeEpaNotice && values.includeEpaSec19Notice) {
      setValues((prev) => ({ ...prev, includeEpaSec19Notice: false }));
    }
  }, [canIncludeEpaNotice, values.includeEpaSec19Notice]);

  const generatedLetter = useMemo(() => {
    if (!activeAuthority) return null;
    return generateComplaintLetter(values, activeDistrict, activeAuthority, activeIssue);
  }, [values, activeDistrict, activeAuthority, activeIssue]);

  const handleDistrictChange = (nextDistrictId: string) => {
    const dist = orderedDistricts.find((d) => d.id === nextDistrictId);
    setValues((prev) => ({
      ...prev,
      districtId: nextDistrictId,
      talukaId: defaultTalukaId(dist) ?? '',
      villageOrLandmark: '',
      authorityId: '',
    }));
    // Not loaded yet: pick the first taluka once it arrives.
    awaitingTalukaFor.current = dist && dist.talukas.length === 0 ? nextDistrictId : null;
  };

  const handleIssueChange = (nextIssueId: string) => {
    const nextIssue = ISSUE_CATEGORIES.find((i) => i.id === nextIssueId) ?? ISSUE_CATEGORIES[0];
    setValues((prev) => ({
      ...prev,
      issueCategoryId: nextIssueId,
      authorityId: '',
      includeEpaSec19Notice: supportsEpaSec19Notice(nextIssueId) ? prev.includeEpaSec19Notice : false,
      selectedEvidence: nextIssue.evidenceChecklist.slice(0, 2).map((item) => item[language]),
    }));
  };

  /** Ticks are stored as text; an item counts in whichever language it was ticked. */
  const wordings = (text: string) => {
    const item = activeIssue.evidenceChecklist.find((x) => x.en === text || x.gu === text || x.hi === text);
    return item ? [item.en, item.gu, item.hi] : [text];
  };
  const isTicked = (text: string) => wordings(text).some((w) => values.selectedEvidence.includes(w));

  const handleToggleEvidence = (text: string) => {
    const all = wordings(text);
    setValues((prev) => ({
      ...prev,
      selectedEvidence: all.some((w) => prev.selectedEvidence.includes(w))
        ? prev.selectedEvidence.filter((item) => !all.includes(item))
        : [...prev.selectedEvidence, text],
    }));
  };

  const handleFillExample = () => {
    const langForSample = values.letterLanguage === 'gu' ? 'gu' : 'en';
    // Only the description: an invented place or time would survive the citizen's edits.
    setValues((prev) => ({
      ...prev,
      description: getSampleDescription(activeIssue.id, langForSample),
    }));
  };

  const handleCopy = async () => {
    if (!generatedLetter) return;
    try {
      await navigator.clipboard.writeText(generatedLetter.fullPlainText);
    } catch {
      const area = document.createElement('textarea');
      area.value = generatedLetter.fullPlainText;
      area.setAttribute('readonly', '');
      area.style.position = 'absolute';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      let done = false;
      try {
        done = document.execCommand('copy');
      } catch {
        done = false;
      }
      document.body.removeChild(area);
      if (!done) {
        setCopyFailed(true);
        return;
      }
    }
    setCopyFailed(false);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveToTracker = () => {
    if (!generatedLetter || !activeAuthority) return;
    const record = createTrackedCaseFromDraft(
      values,
      activeDistrict,
      activeAuthority,
      activeIssue,
      generatedLetter
    );
    try {
      saveTrackedCase(record);
      setSavedCase(record);
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  };

  const handleJumpToPreview = () => {
    document.getElementById('letter-preview-sheet')?.scrollIntoView({ behavior: 'smooth' });
  };

  // The bilingual and Gujarati letters need Gujarati type even when the app is in another language.
  useEffect(() => {
    if (values.letterLanguage !== 'en') window.pmFonts?.('gu');
  }, [values.letterLanguage]);

  // An empty description must never leave the device as a complaint. Spaces, invisible
  // characters and punctuation alone are still empty.
  const missingDescription = !/[\p{L}\p{N}]/u.test(values.description);
  const isSampleText = isUneditedSample(values.description);
  const officeUnchosen = !activeAuthority && availableAuthorities.length > 0;
  const sendBlocked = missingDescription || isSampleText || !activeAuthority;
  const blockedReason = officeUnchosen ? copy.chooseOfficeNote : missingDescription ? copy.descMissing : copy.sampleWarning;

  const mail =
    !sendBlocked && generatedLetter && activeAuthority && activeAuthority.emails.length > 0
      ? buildMailto(activeAuthority, generatedLetter)
      : null;
  const mailtoUrl = mail?.url ?? null;

  const whatsappShareUrl =
    !sendBlocked && generatedLetter ? buildWhatsAppShareUrl(generatedLetter) : undefined;
  const pmDeskMail =
    !sendBlocked && generatedLetter && activeAuthority
      ? buildMailto(activeAuthority, generatedLetter, PM_DESK_EMAIL)
      : null;
  const pmDeskMailUrl = pmDeskMail?.url ?? null;

  return (
    <div className="bg-[#efe9dc]/55">
      <WorkspaceBanner
        backLabel={t.shellBackHome}
        onBack={() => onNavigate('home')}
        eyebrow={t.draftShellEyebrow}
        title={t.draftShellTitle}
        subtitle={copy.formSubheading}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            {draftContext?.authorityId && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dde8d0]/25 bg-[#243b28]/70 px-3.5 py-1.5 text-xs font-medium text-[#dde8d0]">
                <Check className="h-3.5 w-3.5 text-[#d98a73]" aria-hidden="true" />
                <span>{copy.contextLoaded}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => onNavigate('router')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#dde8d0]/28 bg-[#111d14]/45 px-4 text-xs font-medium text-[#faf8f3] backdrop-blur-md transition-colors hover:bg-[#243b28]/80 cursor-pointer"
            >
              <span>{copy.useRouterCta}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#d98a73]" aria-hidden="true" />
            </button>
          </div>
        }
        bottomSlot={
          <button
            type="button"
            onClick={handleJumpToPreview}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#dde8d0]/28 bg-[#faf8f3] px-5 text-sm font-medium text-[#111d14] lg:hidden cursor-pointer"
          >
            <FileDown className="h-4 w-4 text-[#3a5a40]" aria-hidden="true" />
            <span>{copy.previewJump}</span>
          </button>
        }
      />

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10">

      {/* Saved Case Confirmation Banner */}
      {savedCase && (
        <div
          role="status"
          className="no-print mt-6 flex flex-col gap-3 rounded-2xl border border-[#3a5a40]/35 bg-[#f0ebe1] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-sm text-[#243b28]">
            <BookmarkCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#3a5a40]" aria-hidden="true" />
            <div>
              <p className="font-medium">
                {copy.savedToastPrefix}{' '}
                <span className="font-semibold tabular-nums">{savedCase.referenceCode}</span>
              </p>
              <p className="text-xs text-[#4a5c4a]">
                Follow-up target: <span className="tabular-nums">{savedCase.nextEscalationDate}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('boards', { boardsTab: 'tracker' })}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#3a5a40] px-5 text-xs font-medium text-[#faf9f6] transition-colors hover:bg-[#243b28] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{copy.viewTrackerBtn}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Split-Screen Workspace: Left Form / Right Printable Document */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* ── LEFT COLUMN: Guided 5-Part Form ──────────────────────────── */}
        <section
          aria-label={copy.formHeading}
          className="no-print space-y-6 rounded-2xl border border-[#e2e8dd] bg-[#f0ebe1]/45 p-5 sm:p-7 lg:col-span-5"
        >
          {/* The only thing that empties what the citizen typed. */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  return;
                }
                setValues((p) => blankForm(p.districtId, p.talukaId, p.issueCategoryId));
                onSelectContext?.({ authorityId: '', escalationLevel: undefined });
                setConfirmClear(false);
                setSavedCase(null);
              }}
              onBlur={() => setConfirmClear(false)}
              className={`inline-flex min-h-[40px] items-center rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                confirmClear
                  ? 'border-[#c87965] bg-[#c87965]/14 text-[#8c4332]'
                  : 'border-[#d6ddd0] bg-[#faf9f6] text-[#4a5c4a] hover:bg-[#f0ebe1]'
              }`}
            >
              {confirmClear ? CLEAR_COPY[language].confirm : CLEAR_COPY[language].clear}
            </button>
          </div>

          {/* Part 01: District, Issue & Recipient */}
          <div className="space-y-4">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4a5c4a]">
              {copy.secContext}
            </h2>

            <div>
              <label htmlFor="studio-district" className="block text-xs font-medium text-[#2c362c]">
                {copy.districtLabel}
              </label>
              <select
                id="studio-district"
                value={values.districtId}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
              >
                {orderedDistricts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name[language]} ({d.code}){d.isPilot ? ` · ${{ en: 'Pilot', gu: 'પાયલટ', hi: 'पायलट' }[language]}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {activeDistrict.talukas.length > 0 && (
              <div>
                <label htmlFor="studio-taluka" className="block text-xs font-medium text-[#2c362c]">
                  {copy.talukaLabel}
                </label>
                <select
                  id="studio-taluka"
                  value={values.talukaId}
                  onChange={(e) => setValues((p) => ({ ...p, talukaId: e.target.value, villageOrLandmark: '', authorityId: '' }))}
                  className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
                >
                  <option value="">{copy.talukaAll}</option>
                  {activeDistrict.talukas.map((tk) => (
                    <option key={tk.id} value={tk.id}>
                      {tk.name[language]}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="studio-issue" className="block text-xs font-medium text-[#2c362c]">
                {copy.issueLabel}
              </label>
              <select
                id="studio-issue"
                value={values.issueCategoryId}
                onChange={(e) => handleIssueChange(e.target.value)}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
              >
                {ISSUE_CATEGORIES.map((iss) => (
                  <option key={iss.id} value={iss.id}>
                    {iss.title[language]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="studio-authority" className="block text-xs font-medium text-[#2c362c]">
                {copy.authorityLabel}
              </label>
              <select
                id="studio-authority"
                value={activeAuthority?.id || ''}
                onChange={(e) => {
                  setValues((p) => ({ ...p, authorityId: e.target.value }));
                  onSelectContext?.({ authorityId: e.target.value });
                }}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
              >
                {officeUnchosen && (
                  <option value="" disabled>
                    {copy.chooseOffice}
                  </option>
                )}
                {availableAuthorities.map((auth) => (
                  <option key={auth.id} value={auth.id}>
                    {auth.designation[language]}
                  </option>
                ))}
              </select>
              {officeUnchosen && (
                <p className="mt-1.5 text-[11px] font-medium leading-snug text-[#8c4332]">{copy.chooseOfficeNote}</p>
              )}
            </div>
          </div>

          {/* Part 02: Output Language & Anonymity */}
          <div className="space-y-4 border-t border-[#d8dfd1] pt-5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4a5c4a]">
              {copy.secLanguage}
            </h2>

            <div>
              <p className="text-xs font-medium text-[#2c362c]">{copy.letterLangLabel}</p>
              <div
                role="group"
                aria-label={copy.letterLangLabel}
                className="mt-2 grid grid-cols-3 gap-1 rounded-full border border-[#d6ddd0] bg-[#faf9f6] p-1"
              >
                {(
                  [
                    { code: 'gu', label: copy.langGu },
                    { code: 'en', label: copy.langEn },
                    { code: 'bilingual', label: copy.langBi },
                  ] as Array<{ code: LetterLanguage; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    aria-pressed={values.letterLanguage === opt.code}
                    onClick={() => setValues((p) => ({ ...p, letterLanguage: opt.code }))}
                    className={`min-h-[40px] rounded-full px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      values.letterLanguage === opt.code
                        ? 'bg-[#3a5a40] text-[#faf9f6]'
                        : 'text-[#4a5c4a] hover:text-[#243b28]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {activeAuthority?.acceptsAnonymous ? (
              <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-[#d6ddd0] bg-[#faf9f6] p-3.5">
                <input
                  type="checkbox"
                  checked={values.isAnonymous}
                  onChange={(e) => setValues((p) => ({ ...p, isAnonymous: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 accent-[#3a5a40]"
                />
                <span className="text-xs leading-relaxed text-[#2c362c]">
                  <span className="block font-medium text-[#243b28]">{copy.anonymousToggle}</span>
                  <span className="text-[#4a5c4a]">{copy.anonymousAllowedNote}</span>
                </span>
              </label>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#c87965]/35 bg-[#faf9f6] p-3.5 text-xs leading-relaxed text-[#4a5c4a]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#a45643]" aria-hidden="true" />
                <div>
                  <span>{copy.anonymousBlockedNote}</span>
                  {values.isAnonymous && (
                    <div className="mt-2.5">
                      <p className="font-medium text-[#8c4332]">{copy.anonymousKeptNote}</p>
                      <button
                        type="button"
                        onClick={() => setValues((p) => ({ ...p, isAnonymous: false }))}
                        className="mt-2 inline-flex min-h-[48px] items-center rounded-full border border-[#c87965]/45 px-4 text-xs font-medium text-[#8c4332] transition-colors hover:bg-[#c87965]/12 cursor-pointer"
                      >
                        {copy.includeIdentityBtn}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Part 03: Applicant & Incident Details */}
          <div className="space-y-4 border-t border-[#d8dfd1] pt-5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4a5c4a]">
              {copy.secApplicant}
            </h2>

            {!values.isAnonymous && (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
                <div>
                  <label htmlFor="studio-name" className="block text-xs font-medium text-[#2c362c]">
                    {copy.applicantNameLabel}
                  </label>
                  <input
                    id="studio-name"
                    type="text"
                    value={values.applicantName}
                    onChange={(e) => setValues((p) => ({ ...p, applicantName: e.target.value }))}
                    placeholder={copy.applicantNamePh}
                    className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="studio-contact" className="block text-xs font-medium text-[#2c362c]">
                    {copy.applicantContactLabel}
                  </label>
                  <input
                    id="studio-contact"
                    type="text"
                    value={values.applicantContact}
                    onChange={(e) => setValues((p) => ({ ...p, applicantContact: e.target.value }))}
                    placeholder={copy.applicantContactPh}
                    className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="studio-village" className="block text-xs font-medium text-[#2c362c]">
                {copy.villageLabel}
              </label>
              <input
                id="studio-village"
                type="text"
                value={values.villageOrLandmark}
                onChange={(e) => setValues((p) => ({ ...p, villageOrLandmark: e.target.value }))}
                placeholder={copy.villagePh}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="studio-survey" className="block text-xs font-medium text-[#2c362c]">
                  {copy.surveyLabel}
                </label>
                <input
                  id="studio-survey"
                  type="text"
                  value={values.surveyOrPlotNo}
                  onChange={(e) => setValues((p) => ({ ...p, surveyOrPlotNo: e.target.value }))}
                  placeholder={copy.surveyPh}
                  className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="studio-date" className="block text-xs font-medium text-[#2c362c]">
                  {copy.dateLabel}
                </label>
                <input
                  id="studio-date"
                  type="date"
                  value={values.incidentDate}
                  onChange={(e) => setValues((p) => ({ ...p, incidentDate: e.target.value }))}
                  className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] tabular-nums focus:border-[#3a5a40] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="studio-pattern" className="block text-xs font-medium text-[#2c362c]">
                {copy.patternLabel}
              </label>
              <input
                id="studio-pattern"
                type="text"
                value={values.incidentTimeOrPattern}
                onChange={(e) => setValues((p) => ({ ...p, incidentTimeOrPattern: e.target.value }))}
                placeholder={copy.patternPh}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="studio-desc" className="block text-xs font-medium text-[#2c362c]">
                  {copy.descLabel}
                </label>
                <button
                  type="button"
                  onClick={handleFillExample}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#d6ddd0] bg-[#faf9f6] px-3 text-[11px] font-medium text-[#3a5a40] transition-colors hover:border-[#3a5a40] cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.fillExample}</span>
                </button>
              </div>
              <textarea
                id="studio-desc"
                rows={4}
                value={values.description}
                onChange={(e) => setValues((p) => ({ ...p, description: e.target.value }))}
                placeholder={copy.descPh}
                className="mt-1.5 w-full rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 py-2.5 text-sm leading-relaxed text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
              />
              {isSampleText && (
                <p className="mt-1.5 text-[11px] font-medium leading-snug text-[#8c4332]">{copy.sampleWarning}</p>
              )}
            </div>

            <div>
              <label htmlFor="studio-ref" className="block text-xs font-medium text-[#2c362c]">
                {copy.priorRefLabel}
              </label>
              <input
                id="studio-ref"
                type="text"
                value={values.priorRefNo}
                onChange={(e) => setValues((p) => ({ ...p, priorRefNo: e.target.value }))}
                placeholder={copy.priorRefPh}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
              />
            </div>
          </div>

          {/* Part 04: Evidence Annexures */}
          <div className="space-y-3 border-t border-[#d8dfd1] pt-5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4a5c4a]">
              {copy.secEvidence}
            </h2>
            <p className="text-xs text-[#4a5c4a]">{copy.evidenceSub}</p>
            <div className="space-y-2">
              {activeIssue.evidenceChecklist.map((item, idx) => {
                const label = item[language];
                const checked = isTicked(label);
                return (
                  <label
                    key={`${activeIssue.id}-ev-${idx}`}
                    className={`flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed transition-colors ${
                      checked
                        ? 'border-[#3a5a40]/45 bg-[#faf9f6] text-[#243b28]'
                        : 'border-[#d6ddd0] bg-[#faf9f6]/60 text-[#4a5c4a]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleEvidence(label)}
                      className="mt-0.5 h-4 w-4 accent-[#3a5a40]"
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Part 05: Statutory EPA Section 19 Notice */}
          {canIncludeEpaNotice && (
            <div className="space-y-2.5 border-t border-[#d8dfd1] pt-5">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4a5c4a]">
                {copy.secNotice}
              </h2>
              <label className="flex min-h-[50px] cursor-pointer items-start gap-3 rounded-xl border border-[#c87965]/40 bg-[#faf9f6] p-3.5">
                <input
                  type="checkbox"
                  checked={values.includeEpaSec19Notice}
                  onChange={(e) =>
                    setValues((p) => ({ ...p, includeEpaSec19Notice: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 accent-[#a45643]"
                />
                <span className="text-xs leading-relaxed">
                  <span className="block font-semibold text-[#8c4332]">{copy.epaNoticeTitle}</span>
                  <span className="text-[#4a5c4a]">{copy.epaNoticeDesc}</span>
                </span>
              </label>
            </div>
          )}
        </section>

        {/* ── RIGHT COLUMN: Printable Formal White-Paper Sheet ─────────── */}
        <section
          id="letter-preview-sheet"
          aria-labelledby="preview-heading"
          className="space-y-5 lg:sticky lg:top-[88px] lg:col-span-7"
        >
          <div className="no-print flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4a5c4a]">
                {copy.previewEyebrow}
              </p>
              <h2 id="preview-heading" className="font-editorial text-xl font-medium text-[#243b28]">
                {copy.previewHeading}
              </h2>
            </div>

            {generatedLetter && (
              <div className="flex flex-wrap gap-1.5">
                {generatedLetter.legalActsCited.slice(0, 3).map((act) => (
                  <span
                    key={act}
                    className="rounded-full border border-[#d6ddd0] bg-[#f0ebe1]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#2c362c]"
                  >
                    {act}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Export & Tracker Action Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                disabled={sendBlocked}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#3a5a40] px-4 text-xs font-medium text-[#faf9f6] transition-colors hover:bg-[#243b28] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.printBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveToTracker}
                disabled={sendBlocked}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#3a5a40]/45 bg-[#f0ebe1] px-4 text-xs font-semibold text-[#243b28] transition-colors hover:bg-[#e5dfd2] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                <BookmarkPlus className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                <span>{copy.saveBtn}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                disabled={sendBlocked}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:bg-[#f0ebe1] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#4a5c4a]" aria-hidden="true" />
                )}
                <span>{copied ? copy.copiedBtn : copy.copyBtn}</span>
              </button>

              {mailtoUrl ? (
                <a
                  href={mailtoUrl}
                  onClick={mail?.needsPaste ? () => void handleCopy() : undefined}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:bg-[#f0ebe1] whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                  <span>{copy.emailBtn}</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  title={sendBlocked ? blockedReason : copy.emailDisabledHint}
                  className="inline-flex min-h-[42px] cursor-not-allowed items-center gap-1.5 rounded-full border border-[#e2e8dd] bg-[#f0ebe1]/60 px-3.5 text-xs font-medium text-[#7c8c7c] whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.emailBtn}</span>
                </button>
              )}

              <a
                href={whatsappShareUrl}
                aria-disabled={sendBlocked}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#2c362c] transition-colors hover:bg-[#f0ebe1] whitespace-nowrap aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                <span>{copy.whatsappBtn}</span>
              </a>
            </div>
          </div>

          {sendBlocked && (
            <p role="status" className="no-print text-xs font-medium leading-relaxed text-[#8c4332]">
              {blockedReason}
            </p>
          )}

          {(mail?.needsPaste || pmDeskMail?.needsPaste) && (
            <p className="no-print text-xs leading-relaxed text-[#4a5c4a]">{PASTE_HINT[language]}</p>
          )}

          {copyFailed && (
            <p role="alert" className="no-print text-xs font-medium leading-relaxed text-[#8c4332]">
              {COPY_FAILED_HINT[language]}
            </p>
          )}

          {saveError && (
            <p role="alert" className="no-print text-xs font-medium leading-relaxed text-[#8c4332]">
              {STORAGE_HINT[language]}
            </p>
          )}

          {activeGuide && (
            <SubmissionGuidePanel guide={activeGuide} language={language} anonymous={values.isAnonymous} />
          )}

          {values.isAnonymous && (
            <p className="no-print text-xs font-medium leading-relaxed text-[#8c4332]">{copy.anonymousSendNote}</p>
          )}

          {/* Stationery-Grade Printable White Paper Document floating on warm khadi desk */}
          {!data.ready && <DataPending state={data} />}
          {generatedLetter && (
            <article
              lang={values.letterLanguage === 'en' ? 'en' : 'gu'}
              className={`printable-complaint-sheet ${sendBlocked ? 'no-print ' : ''}rounded-xl border border-[#3a5a40]/16 bg-[#fffefb] p-7 shadow-[0_18px_48px_rgba(17,29,20,0.09),0_2px_6px_rgba(17,29,20,0.04)] sm:p-10`}
              data-testid="printable-letter-preview"
            >
              <div className="border-b-2 border-double border-[#243b28]/35 pb-4 text-xs text-[#4a5c4a]">
                <p className="font-editorial text-base font-semibold text-[#18291c]">
                  {t.brandName} · {t.brandSubtitle}
                </p>
                <p className="mt-0.5">{t.epigraphGujarati} · {t.epigraphMeaning}</p>
              </div>

              <div className="mt-6 space-y-5 text-[13.5px] leading-[1.72] text-[#1f271f]">
                <pre className="whitespace-pre-wrap break-words font-sans font-medium text-[#243b28]">
                  {generatedLetter.toBlock}
                </pre>

                <pre className="whitespace-pre-wrap break-words font-sans">
                  {generatedLetter.bodyText}
                </pre>

                <pre className="whitespace-pre-wrap break-words border-t border-[#e2e8dd] pt-4 font-sans text-xs text-[#4a5c4a]">
                  {generatedLetter.ccBlock}
                </pre>

                {/* Office Acknowledgement / Inward Stamp Box */}
                <div className="printable-inward-box mt-6 rounded-xl border border-dashed border-[#a3b18a] bg-[#faf9f6] p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4a5c4a]">
                    {copy.inwardBoxLabel}
                  </p>
                  <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-xs text-[#2c362c]">
                    {generatedLetter.inwardBoxText}
                  </pre>
                </div>
              </div>
            </article>
          )}

          {/* Escalate to Paryavaran Mitra Desk Secondary Bar */}
          <div className="no-print flex flex-col gap-3 rounded-2xl border border-[#e2e8dd] bg-[#f0ebe1]/60 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-md">
              <p className="font-editorial text-base font-medium text-[#243b28]">
                {copy.escalateTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#4a5c4a]">{copy.escalateDesc}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`tel:${PM_DESK_PHONE}`}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#3a5a40]/35 bg-[#faf9f6] px-4 text-xs font-medium text-[#243b28] transition-colors hover:bg-white whitespace-nowrap"
              >
                <Phone className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                <span>{copy.escalateCall}</span>
              </a>
              {pmDeskMailUrl ? (
                <a href={pmDeskMailUrl} onClick={pmDeskMail?.needsPaste ? () => void handleCopy() : undefined} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-[#faf9f6] px-4 text-xs font-medium text-[#2c362c] transition-colors hover:bg-white whitespace-nowrap">
                <Mail className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                <span>{copy.escalateEmail}</span>
                </a>
              ) : (
                <button type="button" disabled title={blockedReason} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#d6ddd0] bg-[#faf9f6] px-4 text-xs font-medium text-[#2c362c] transition-colors hover:bg-white whitespace-nowrap cursor-not-allowed opacity-50">
                <Mail className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
                <span>{copy.escalateEmail}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
      </div>
    </div>
  );
}
