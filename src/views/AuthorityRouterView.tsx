import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  MapPin,
  Search,
  Shield,
} from 'lucide-react';
import { AuthorityCard } from '../components/AuthorityCard';
import { SubmissionGuidePanel } from '../components/SubmissionGuidePanel';
import { DataGate, DataPending } from '../components/DataStates';
import { FlagOutdatedModal } from '../components/FlagOutdatedModal';
import { IssueIcon } from '../components/IssueIcon';
import { WorkspaceBanner } from '../components/WorkspaceBanner';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../hooks/useData';
import type {
  AppRoute,
  AuthorityRecord,
  CivicContextDraft,
} from '../types/app';
import {
  getIssueCategories,
  getOrderedDistricts,
  lookupByPincode,
  lookupPincode,
  resolveEscalationLadder,
  getGuideById,
  defaultTalukaId,
} from '../utils/routingEngine';
import { VillageCombobox } from '../components/VillageCombobox';

export interface AuthorityRouterViewProps {
  /** Reserved & active handoff payload passed back to App and ComplaintStudioView. */
  initialContext?: CivicContextDraft;
  onSelectContext?: (patch: CivicContextDraft) => void;
  onNavigate: (route: AppRoute) => void;
}

const SAMPLE_PINS = ['389001', '389350', '380001', '380059', '382445'];

const ROUTER_COPY = {
  en: {
    step1Index: '01',
    step1Heading: 'Pinpoint Location',
    step1Desc: 'Start with a district and taluka, or enter a 6-digit Gujarat PIN code.',
    modeBrowse: 'Browse District & Taluka',
    modePin: 'Quick 6-Digit PIN Lookup',
    districtLabel: 'District (34 Gujarat Districts)',
    pilotGroupLabel: 'Deep Pilot Districts',
    otherGroupLabel: 'Other Gujarat Districts (Portal Fallback)',
    talukaLabel: 'Taluka / Zone',
    talukaAllOption: 'All / District-wide',
    talukaNotMapped: 'Local taluka directory coming soon — showing the Collectorate portal & verified state offices.',
    villageLabel: 'Village / Ward (optional)',
    villagePlaceholder: 'e.g., Ranjitnagar, Vatva, or Thaltej',
    pinLabel: 'Enter 6-digit PIN code',
    pinPlaceholder: 'e.g., 389350',
    pinSamplesLabel: 'Pilot PINs:',
    pinFound: 'Matched location',
    pinNotFound: 'PIN not mapped yet in pilot districts. Try a sample pilot PIN or browse all 34 districts.',
    newBadge: 'Formed 2025',
    portalUnchecked: 'District portal: not yet checked (needs review)',
    otherRoutes: 'Other official routes',
    pilotBadge: 'Deep Pilot',
    fallbackBanner: 'Pilot Expansion — Verify Local Taluka Contacts',
    fallbackDetail:
      'Detailed taluka landlines for this district are being verified by student teams. Your District Collectorate official portal and all verified statewide authorities are ready below.',

    step2Index: '02',
    step2Heading: 'Choose Issue Category',
    step2Desc: 'Select the environmental or civic concern to load its statutory escalation ladder.',

    step3Index: '03',
    step3Heading: '3-Tier Escalation Ladder & Authorities',
    step3Desc: 'Begin at Level 1 for immediate response. Escalate with your receipt or reference number if unresolved.',
    levelLabelPrefix: 'Level',
    actsHeading: 'Applicable Laws & Rules',
    evidenceTitle: 'Actionable Evidence Checklist',
    evidenceSubtitle: 'Tick off items before calling or dispatching your letter.',
    anonymityTitle: 'Anonymity & Retaliation Safety Guidance',
    toastFlagSaved: 'Thank you — outdated contact flag saved locally for Board 03 review.',
    selectedSummaryPrefix: 'Showing escalation for',
  },
  gu: {
    step1Index: '01',
    step1Heading: 'સ્થળ નક્કી કરો',
    step1Desc: 'જિલ્લો અને તાલુકો પસંદ કરો અથવા 6-અંકનો ગુજરાત પિનકોડ દાખલ કરો.',
    modeBrowse: 'જિલ્લો અને તાલુકો પસંદ કરો',
    modePin: 'ઝડપી 6-અંક પિનકોડ શોધ',
    districtLabel: 'જિલ્લો (ગુજરાતના 34 જિલ્લા)',
    pilotGroupLabel: 'પાયલટ જિલ્લા (વિગતવાર સંપર્કો)',
    otherGroupLabel: 'અન્ય જિલ્લા (સત્તાવાર પોર્ટલ સાથે)',
    talukaLabel: 'તાલુકો / ઝોન',
    talukaAllOption: 'બધા / જિલ્લા સ્તરે',
    talukaNotMapped: 'તાલુકાની વિગતવાર યાદી ઉમેરાઈ રહી છે — નીચે કલેક્ટર અને રાજ્ય કચેરીઓ ઉપલબ્ધ છે.',
    villageLabel: 'ગામ / વોર્ડ (વૈકલ્પિક)',
    villagePlaceholder: 'દા.ત., રણજીતનગર, વટવા કે થલતેજ',
    pinLabel: '6-અંકનો પિનકોડ લખો',
    pinPlaceholder: 'દા.ત., 389350',
    pinSamplesLabel: 'પાયલટ પિનકોડ:',
    pinFound: 'મળેલું સ્થળ',
    pinNotFound: 'આ પિનકોડ હજી પાયલટ યાદીમાં નથી. નમૂના પિનકોડ અજમાવો અથવા 34 જિલ્લામાંથી પસંદ કરો.',
    newBadge: '2025માં રચાયો',
    portalUnchecked: 'જિલ્લા પોર્ટલ: હજી ચકાસાયેલ નથી',
    otherRoutes: 'અન્ય સત્તાવાર માર્ગો',
    pilotBadge: 'પાયલટ',
    fallbackBanner: 'પાયલટ વિસ્તરણ — સ્થાનિક તાલુકા સંપર્કો ચકાસો',
    fallbackDetail:
      'આ જિલ્લાના તાલુકા નંબરોની ચકાસણી વિદ્યાર્થી ટીમો કરી રહી છે. નીચે જિલ્લા કલેક્ટરનું સત્તાવાર પોર્ટલ અને રાજ્યવ્યાપી પ્રમાણિત કચેરીઓ ઉપલબ્ધ છે.',

    step2Index: '02',
    step2Heading: 'સમસ્યાનો પ્રકાર પસંદ કરો',
    step2Desc: 'કાયદાકીય રજૂઆતની 3-સ્તરીય સીડી જોવા માટે પર્યાવરણ કે નાગરિક સમસ્યા પસંદ કરો.',

    step3Index: '03',
    step3Heading: '3-સ્તરીય રજૂઆતની સીડી અને અધિકારીઓ',
    step3Desc: 'ઝડપી જવાબ માટે સ્તર 1 થી શરૂ કરો. ઉકેલ ન આવે તો આવક રસીદ સાથે આગળ વધો.',
    levelLabelPrefix: 'સ્તર',
    actsHeading: 'લાગુ પડતા કાયદા અને નિયમો',
    evidenceTitle: 'પુરાવા માટેની ઉપયોગી ચેકલિસ્ટ',
    evidenceSubtitle: 'ફોન કે અરજી કરતા પહેલા આ મુદ્દા ચકાસી લો.',
    anonymityTitle: 'ઓળખની સુરક્ષા અને સાવચેતી માર્ગદર્શન',
    toastFlagSaved: 'આભાર — જૂની માહિતીની નોંધ બોર્ડ 03 સમીક્ષા માટે સાચવવામાં આવી છે.',
    selectedSummaryPrefix: 'પસંદ કરેલ સ્થળ અને સમસ્યા:',
  },
  hi: {
    step1Index: '01',
    step1Heading: 'स्थान चुनें',
    step1Desc: 'ज़िला व तालुका चुनें या 6-अंकों का गुजरात पिनकोड दर्ज करें।',
    modeBrowse: 'ज़िला और तालुका चुनें',
    modePin: 'त्वरित 6-अंक पिनकोड खोज',
    districtLabel: 'ज़िला (गुजरात के 34 ज़िले)',
    pilotGroupLabel: 'गहन पायलट ज़िले',
    otherGroupLabel: 'अन्य गुजरात ज़िले (पोर्टल फ़ॉलबैक)',
    talukaLabel: 'तालुका / ज़ोन',
    talukaAllOption: 'सभी / ज़िला स्तर',
    talukaNotMapped: 'स्थानीय तालुका सूची जल्द जुड़ रही है — नीचे कलेक्ट्रेट व राज्य कार्यालय उपलब्ध हैं।',
    villageLabel: 'गाँव / वार्ड (वैकल्पिक)',
    villagePlaceholder: 'जैसे: रंजीत नगर, वटवा या थलतेज',
    pinLabel: '6-अंकों का पिनकोड दर्ज करें',
    pinPlaceholder: 'जैसे: 389350',
    pinSamplesLabel: 'पायलट पिन:',
    pinFound: 'मिला स्थान',
    pinNotFound: 'यह पिनकोड अभी पायलट सूची में नहीं है। कृपया नमूना पिन चुनें या 34 ज़िलों में से खोजें।',
    newBadge: '2025 में गठित',
    portalUnchecked: 'ज़िला पोर्टल: अभी सत्यापित नहीं',
    otherRoutes: 'अन्य आधिकारिक रास्ते',
    pilotBadge: 'पायलट',
    fallbackBanner: 'पायलट विस्तार — स्थानीय तालुका संपर्क सत्यापित करें',
    fallbackDetail:
      'इस ज़िले के तालुका नंबरों का सत्यापन विद्यार्थी दलों द्वारा किया जा रहा है। नीचे कलेक्ट्रेट का आधिकारिक पोर्टल और सभी सत्यापित राज्य कार्यालय उपलब्ध हैं।',

    step2Index: '02',
    step2Heading: 'समस्या श्रेणी चुनें',
    step2Desc: 'कानूनी 3-स्तरीय एस्केलेशन सीढ़ी देखने के लिए मुद्दा चुनें।',

    step3Index: '03',
    step3Heading: '3-स्तरीय एस्केलेशन सीढ़ी और अधिकारी',
    step3Desc: 'तुरंत कार्रवाई हेतु स्तर 1 से शुरू करें। समाधान न हो तो रसीद संख्या के साथ आगे बढ़ें।',
    levelLabelPrefix: 'स्तर',
    actsHeading: 'लागू कानून एवं नियम',
    evidenceTitle: 'प्रमाण चेकलिस्ट',
    evidenceSubtitle: 'कॉल या आवेदन से पहले इन बिंदुओं को जांचें।',
    anonymityTitle: 'गुमनामी एवं सुरक्षा मार्गदर्शन',
    toastFlagSaved: 'धन्यवाद — पुरानी जानकारी की सूचना बोर्ड 03 समीक्षा हेतु सहेज ली गई है।',
    selectedSummaryPrefix: 'चयनित स्थान व समस्या:',
  },
};

const TWO_OFFICES = {
  en: {
    why: 'Two Pollution Board regional offices work in this district, so both are shown. We found no official list of which talukas each one covers.',
    pickTaluka: 'Choose your taluka: some go to one office.',
    write: 'Write to the office nearer your site and phone to confirm it covers you.',
  },
  gu: {
    why: 'આ જિલ્લામાં પ્રદૂષણ બોર્ડની બે પ્રાદેશિક કચેરીઓ છે, તેથી બંને દર્શાવી છે. કઈ કચેરી કયા તાલુકા સંભાળે છે તેની સત્તાવાર યાદી અમને મળી નથી.',
    pickTaluka: 'તમારો તાલુકો પસંદ કરો: કેટલાક તાલુકા એક જ કચેરીમાં જાય છે.',
    write: 'તમારા સ્થળની નજીકની કચેરીને લખો અને ફોનથી ખાતરી કરો કે તે તમારો વિસ્તાર સંભાળે છે.',
  },
  hi: {
    why: 'इस ज़िले में प्रदूषण बोर्ड के दो क्षेत्रीय कार्यालय हैं, इसलिए दोनों दिखाए गए हैं। कौन-सा कार्यालय किन तालुकों को देखता है इसकी आधिकारिक सूची हमें नहीं मिली।',
    pickTaluka: 'अपना तालुका चुनें: कुछ तालुके एक ही कार्यालय में जाते हैं।',
    write: 'अपने स्थल के नज़दीकी कार्यालय को लिखें और फ़ोन से पुष्टि करें कि वह आपका क्षेत्र देखता है।',
  },
};

/** More than two means each office is tied to talukas, so choosing one settles it. */
const SEVERAL_OFFICES = {
  en: 'Several Pollution Board regional offices work in this district. Choose your taluka to see the one we list for it.',
  gu: 'આ જિલ્લામાં પ્રદૂષણ બોર્ડની એકથી વધુ પ્રાદેશિક કચેરીઓ છે. તમારા તાલુકાની કચેરી જોવા તાલુકો પસંદ કરો.',
  hi: 'इस ज़िले में प्रदूषण बोर्ड के कई क्षेत्रीय कार्यालय हैं। अपने तालुका का कार्यालय देखने के लिए तालुका चुनें।',
};

export function AuthorityRouterView(props: AuthorityRouterViewProps) {
  const core = useData();
  if (!core.ready) {
    return (
      <div className="mx-auto min-h-[60svh] max-w-6xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
        <DataGate state={core}>{null}</DataGate>
      </div>
    );
  }
  return <RouterWorkspace {...props} />;
}

function RouterWorkspace({
  initialContext,
  onSelectContext,
  onNavigate,
}: AuthorityRouterViewProps) {
  const { language, t } = useLanguage();
  const copy = ROUTER_COPY[language];

  const [lookupMode, setLookupMode] = useState<'browse' | 'pin'>('browse');
  const [districtId, setDistrictId] = useState<string>(
    initialContext?.districtId || 'gj-panchmahal'
  );
  const [pinInput, setPinInput] = useState<string>(initialContext?.pincode || '');

  // Load only the selected district (and the one a typed PIN points to).
  const pinEntry = lookupMode === 'pin' ? lookupPincode(pinInput) : null;
  const known = getOrderedDistricts();
  const shownId = known.some((d) => d.id === districtId) ? districtId : known[0].id;
  const data = useData(pinEntry ? [shownId, pinEntry.districtId] : [shownId]);
  const awaitingTalukaFor = useRef<string | null>(null);

  const orderedDistricts = useMemo(() => getOrderedDistricts(), [data.revision]);
  const pilotDistricts = useMemo(
    () => orderedDistricts.filter((d) => d.isPilot),
    [orderedDistricts]
  );
  const otherDistricts = useMemo(
    () => orderedDistricts.filter((d) => !d.isPilot),
    [orderedDistricts]
  );

  const [talukaId, setTalukaId] = useState<string>(
    initialContext?.talukaId ?? ''
  );
  const [villageName, setVillageName] = useState<string>(
    initialContext?.villageName || ''
  );
  const [issueCategoryId, setIssueCategoryId] = useState<string>(
    initialContext?.issueCategoryId || 'industrial-pollution'
  );

  const [checkedEvidence, setCheckedEvidence] = useState<Record<string, boolean>>({});
  const [evidenceOpen, setEvidenceOpen] = useState<boolean>(true);
  const [anonymityOpen, setAnonymityOpen] = useState<boolean>(false);

  const [flaggingAuthority, setFlaggingAuthority] = useState<AuthorityRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeDistrict = useMemo(
    () => orderedDistricts.find((d) => d.id === districtId) ?? orderedDistricts[0],
    [orderedDistricts, districtId]
  );

  const pinLookupResult = useMemo(() => lookupByPincode(pinInput), [pinInput, data.revision]);

  // Apply instant PIN match when a valid pilot PIN is typed
  useEffect(() => {
    if (lookupMode === 'pin' && pinEntry) {
      if (pinEntry.talukaId !== talukaId) setVillageName('');
      setDistrictId(pinEntry.districtId);
      setTalukaId(pinEntry.talukaId);
    }
  }, [lookupMode, pinEntry]);

  // Reset evidence checklist ticks when switching issue category
  useEffect(() => {
    setCheckedEvidence({});
  }, [issueCategoryId]);

  const cleanPin = pinInput.replace(/\D/g, '');
  // Six digits that match no Gujarat office: nothing from an earlier search may stay on screen.
  // Stays rejected while the citizen is still correcting the number, so old offices do not return.
  const [hadBadPin, setHadBadPin] = useState(false);
  const pinRejected = lookupMode === 'pin' && !pinEntry && (cleanPin.length === 6 || hadBadPin);
  useEffect(() => {
    if (lookupMode !== 'pin' || pinEntry) setHadBadPin(false);
    else if (cleanPin.length === 6) setHadBadPin(true);
  }, [lookupMode, pinEntry, cleanPin]);
  useEffect(() => {
    if (!pinRejected) return;
    setTalukaId('');
    setVillageName('');
  }, [pinRejected]);

  // The letter studio follows whatever is chosen here, however the citizen gets there.
  useEffect(() => {
    onSelectContext?.({
      districtId,
      talukaId,
      villageName,
      issueCategoryId,
      pincode: cleanPin.length === 6 && !pinRejected ? cleanPin : '',
    });
  }, [districtId, talukaId, villageName, issueCategoryId, cleanPin, pinRejected, onSelectContext]);

  const resolution = useMemo(
    () => resolveEscalationLadder(districtId, issueCategoryId, talukaId || undefined),
    [districtId, issueCategoryId, talukaId, data.revision]
  );

  const handleDistrictChange = (nextId: string) => {
    setVillageName('');
    setDistrictId(nextId);
    const nextDist = orderedDistricts.find((d) => d.id === nextId);
    setTalukaId(defaultTalukaId(nextDist) ?? '');
    // Not loaded yet: pick the first taluka once it arrives.
    awaitingTalukaFor.current = nextDist && nextDist.talukas.length === 0 ? nextId : null;
  };
  const districtPending = !data.ready;

  useEffect(() => {
    if (districtPending || awaitingTalukaFor.current !== districtId) return;
    awaitingTalukaFor.current = null;
    const first = defaultTalukaId(activeDistrict) ?? '';
    setTalukaId((current) => current || first);
  }, [districtPending, districtId, activeDistrict]);

  const handleDraftLetter = (authority: AuthorityRecord, escalationLevel: 1 | 2 | 3) => {
    const payload: CivicContextDraft = {
      districtId,
      talukaId,
      villageName: villageName.trim(),
      pincode: cleanPin.length === 6 ? cleanPin : '',
      issueCategoryId,
      authorityId: authority.id,
      escalationLevel,
    };
    onSelectContext?.(payload);
    onNavigate('draft');
  };

  const handleFlagSubmitted = () => {
    setToastMessage(copy.toastFlagSaved);
    window.setTimeout(() => setToastMessage(null), 4200);
  };

  const toggleEvidence = (key: string) => {
    setCheckedEvidence((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="bg-[#faf8f3]">
      <WorkspaceBanner
        backLabel={t.shellBackHome}
        onBack={() => onNavigate('home')}
        eyebrow={t.routerShellEyebrow}
        title={t.routerShellTitle}
        subtitle={t.heroSubtitle}
      />

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10">

      {/* Subtle toast feedback when outdated report saved */}
      {toastMessage && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2.5 rounded-2xl border border-[#3a5a40]/30 bg-[#f0ebe1] px-4 py-3 text-sm font-medium text-[#243b28]"
        >
          <Check className="h-4 w-4 shrink-0 text-[#3a5a40]" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── STEP 01: Pinpoint Location ─────────────────────────────────── */}
      <section
        aria-labelledby="router-step1-heading"
        className="mt-9 rounded-2xl border border-[#e2e8dd] bg-[#f0ebe1]/45 p-5 sm:p-7"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-editorial text-sm font-medium tabular-nums text-[#a45643]">
              {copy.step1Index}
            </p>
            <h2
              id="router-step1-heading"
              className="font-editorial mt-1 text-2xl font-medium text-[#243b28]"
            >
              {copy.step1Heading}
            </h2>
            <p className="mt-1 text-sm text-[#4a5c4a]">{copy.step1Desc}</p>
          </div>

          {/* Segmented mode switch */}
          <div
            role="group"
            aria-label={copy.step1Heading}
            className="grid w-full grid-cols-1 gap-1 rounded-2xl border border-[#d6ddd0] bg-[#faf9f6] p-1 sm:inline-flex sm:w-auto sm:flex-nowrap sm:rounded-full"
          >
            <button
              type="button"
              aria-pressed={lookupMode === 'browse'}
              onClick={() => setLookupMode('browse')}
              className={`min-h-[42px] rounded-xl px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:min-h-[40px] sm:rounded-full ${
                lookupMode === 'browse'
                  ? 'bg-[#3a5a40] text-[#faf9f6]'
                  : 'text-[#4a5c4a] hover:text-[#243b28]'
              }`}
            >
              {copy.modeBrowse}
            </button>
            <button
              type="button"
              aria-pressed={lookupMode === 'pin'}
              onClick={() => setLookupMode('pin')}
              className={`min-h-[42px] rounded-xl px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:min-h-[40px] sm:rounded-full ${
                lookupMode === 'pin'
                  ? 'bg-[#3a5a40] text-[#faf9f6]'
                  : 'text-[#4a5c4a] hover:text-[#243b28]'
              }`}
            >
              {copy.modePin}
            </button>
          </div>
        </div>

        {lookupMode === 'browse' ? (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="router-district-select"
                className="block text-xs font-medium text-[#2c362c]"
              >
                {copy.districtLabel}
              </label>
              <select
                id="router-district-select"
                value={districtId}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] focus:border-[#3a5a40] focus:outline-none"
              >
                <optgroup label={copy.pilotGroupLabel}>
                  {pilotDistricts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name[language]} ({d.code}) — {copy.pilotBadge}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={copy.otherGroupLabel}>
                  {otherDistricts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name[language]}
                      {d.isNewlyFormed ? ` · ${copy.newBadge}` : ''}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label
                htmlFor="router-taluka-select"
                className="block text-xs font-medium text-[#2c362c]"
              >
                {copy.talukaLabel}
              </label>
              <select
                id="router-taluka-select"
                value={talukaId}
                disabled={activeDistrict.talukas.length === 0}
                aria-busy={districtPending}
                onChange={(e) => {
                  setTalukaId(e.target.value);
                  setVillageName('');
                }}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] px-3.5 text-sm text-[#2c362c] disabled:cursor-not-allowed disabled:bg-[#f0ebe1] disabled:text-[#4a5c4a] focus:border-[#3a5a40] focus:outline-none"
              >
                <option value="">{copy.talukaAllOption}</option>
                {activeDistrict.talukas.map((tk) => (
                  <option key={tk.id} value={tk.id}>
                    {tk.name[language]}
                  </option>
                ))}
              </select>
              {!districtPending && activeDistrict.talukas.length === 0 && (
                <p className="mt-1.5 text-[11px] leading-snug text-[#4a5c4a]">
                  {copy.talukaNotMapped}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="router-village-input"
                className="block text-xs font-medium text-[#2c362c]"
              >
                {copy.villageLabel}
              </label>
              <VillageCombobox
                id="router-village-input"
                value={villageName}
                onChange={setVillageName}
                villages={activeDistrict.talukas.find((tk) => tk.id === talukaId)?.villagesOrWards ?? []}
                language={language}
                placeholder={copy.villagePlaceholder}
                ready={!districtPending}
              />
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="max-w-md">
              <label
                htmlFor="router-pin-input"
                className="block text-xs font-medium text-[#2c362c]"
              >
                {copy.pinLabel}
              </label>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a5c4a]"
                  aria-hidden="true"
                />
                <input
                  id="router-pin-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={copy.pinPlaceholder}
                  className="w-full min-h-[50px] rounded-xl border border-[#d6ddd0] bg-[#faf9f6] pl-10 pr-4 text-base font-medium tracking-wider tabular-nums text-[#2c362c] placeholder:tracking-normal placeholder:font-normal placeholder:text-[#7c8c7c] focus:border-[#3a5a40] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#4a5c4a]">{copy.pinSamplesLabel}</span>
              {SAMPLE_PINS.map((pin) => (
                <button
                  key={pin}
                  type="button"
                  onClick={() => setPinInput(pin)}
                  className={`min-h-[34px] rounded-full border px-3 font-medium tabular-nums transition-colors cursor-pointer ${
                    cleanPin === pin
                      ? 'border-[#3a5a40] bg-[#3a5a40] text-[#faf9f6]'
                      : 'border-[#d6ddd0] bg-[#faf9f6] text-[#2c362c] hover:border-[#3a5a40]/45'
                  }`}
                >
                  {pin}
                </button>
              ))}
            </div>

            {cleanPin.length === 6 && pinLookupResult && (
              <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#3a5a40]/30 bg-[#faf9f6] px-4 py-2.5 text-sm text-[#243b28]">
                <MapPin className="h-4 w-4 text-[#3a5a40]" aria-hidden="true" />
                <span className="text-xs text-[#4a5c4a]">{copy.pinFound}:</span>
                <span className="font-medium">
                  {pinLookupResult.district.name[language]} · {pinLookupResult.taluka.name[language]}
                </span>
              </div>
            )}

            {cleanPin.length === 6 && !pinEntry && (
              <p className="text-xs font-medium text-[#8c4332]">{copy.pinNotFound}</p>
            )}
          </div>
        )}

        {/* District state badges */}
        <div className={`mt-5 flex flex-wrap items-center gap-2 text-xs text-[#4a5c4a] ${pinRejected ? 'hidden' : ''}`}>
          <MapPin className="h-3.5 w-3.5 text-[#3a5a40]" aria-hidden="true" />
          <span className="font-medium text-[#243b28]">{activeDistrict.name[language]}</span>
          {activeDistrict.isPilot && (
            <span className="rounded-full bg-[#3a5a40]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#243b28]">
              {copy.pilotBadge}
            </span>
          )}
          {activeDistrict.isNewlyFormed && (
            <span className="rounded-full bg-[#c87965]/18 px-2.5 py-0.5 text-[11px] font-medium text-[#8c4332]">
              {copy.newBadge}
            </span>
          )}
          {!activeDistrict.hasAuthorities && (
            <span className="rounded-full bg-[#c87965]/14 px-2.5 py-0.5 text-[11px] font-medium text-[#8c4332]">
              {copy.fallbackBanner}
            </span>
          )}
        </div>

        {activeDistrict.portalStatus === 'needs_review' && (
          <p className="mt-2 inline-flex rounded-full border border-[#c87965]/40 bg-[#c87965]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#8c4332]">
            {copy.portalUnchecked}
          </p>
        )}

        {!activeDistrict.hasAuthorities && (
          <p className="mt-2.5 max-w-3xl text-xs leading-relaxed text-[#4a5c4a]">
            {copy.fallbackDetail}
          </p>
        )}
      </section>

      {/* ── STEP 02: Choose Issue Category ─────────────────────────────── */}
      <section aria-labelledby="router-step2-heading" className="mt-12">
        <p className="font-editorial text-sm font-medium tabular-nums text-[#a45643]">
          {copy.step2Index}
        </p>
        <h2
          id="router-step2-heading"
          className="font-editorial mt-1 text-2xl font-medium text-[#243b28]"
        >
          {copy.step2Heading}
        </h2>
        <p className="mt-1 text-sm text-[#4a5c4a]">{copy.step2Desc}</p>

        <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {getIssueCategories().map((issue, idx, all) => {
            const isSelected = issue.id === issueCategoryId;
            const isTrailing = idx === all.length - 1;
            return (
              <button
                key={issue.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setIssueCategoryId(issue.id)}
                className={`group flex min-h-[112px] flex-col items-start rounded-2xl border p-5 text-left transition-all duration-200 cursor-pointer ${
                  isTrailing ? 'sm:col-span-2 sm:flex-row sm:items-center sm:gap-5 lg:col-span-3' : ''
                } ${
                  isSelected
                    ? 'border-[#3a5a40] bg-[#f0ebe1]/85'
                    : 'border-[#e2e8dd] bg-[#faf9f6] hover:border-[#3a5a40]/45'
                }`}
              >
                <div
                  className={
                    isTrailing
                      ? 'flex w-full items-center justify-between gap-3 sm:w-auto sm:shrink-0'
                      : 'flex w-full items-center justify-between gap-3'
                  }
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                      isSelected
                        ? 'bg-[#3a5a40] text-[#faf9f6]'
                        : 'bg-[#f0ebe1] text-[#3a5a40]'
                    }`}
                  >
                    <IssueIcon iconKey={issue.iconKey} className="h-5 w-5" />
                  </span>
                  {isSelected && (
                    <Check
                      className={`h-4 w-4 text-[#3a5a40] ${isTrailing ? 'sm:hidden' : ''}`}
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className={isTrailing ? 'mt-3.5 sm:mt-0 sm:flex-1' : ''}>
                  <h3 className={`font-editorial text-[1.06rem] font-medium leading-snug text-[#243b28] ${isTrailing ? '' : 'mt-3.5'}`}>
                    {issue.title[language]}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4a5c4a]">
                    {issue.shortDesc[language]}
                  </p>
                </div>

                {isTrailing && isSelected && (
                  <Check className="hidden h-4 w-4 shrink-0 text-[#3a5a40] sm:block" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ── STEP 03: 3-Tier Escalation Ladder & Authority Cards ────────── */}
      {districtPending && <DataPending state={data} className="mt-14" />}
      {resolution && !pinRejected && (
        <section aria-labelledby="router-step3-heading" className="mt-14 border-t border-[#e2e8dd] pt-11">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="font-editorial text-sm font-medium tabular-nums text-[#a45643]">
                {copy.step3Index}
              </p>
              <h2
                id="router-step3-heading"
                className="font-editorial mt-1 text-2xl font-medium text-[#243b28] sm:text-3xl"
              >
                {copy.step3Heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4a5c4a]">{copy.step3Desc}</p>
            </div>
            <p className="text-xs text-[#4a5c4a]">
              {copy.selectedSummaryPrefix}{' '}
              <span className="font-medium text-[#243b28]">
                {resolution.district.name[language]}
                {resolution.taluka ? ` · ${resolution.taluka.name[language]}` : ''}
                {villageName.trim() ? ` · ${villageName.trim()}` : ''}
              </span>
            </p>
          </div>

          {/* Legal Acts Strip */}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4a5c4a]">
              {copy.actsHeading}
            </span>
            {((language === 'gu' && resolution.issue.actsGu) || resolution.issue.acts).map((act) => (
              <span
                key={act}
                className="rounded-full border border-[#d6ddd0] bg-[#f0ebe1]/75 px-3 py-1 text-xs font-medium text-[#2c362c]"
              >
                {act}
              </span>
            ))}
          </div>

          {/* Vertical Editorial Timeline Rail */}
          <div className="relative mt-9 space-y-10 pl-7 sm:pl-9">
            <div
              aria-hidden="true"
              className="absolute bottom-4 left-[10px] top-2 w-px bg-[#cbd5c4] sm:left-[12px]"
            />

            {resolution.tiers.map(({ tier, authorities }) => (
              <div key={tier.level} className="relative">
                {/* Timeline node */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-7 top-1 flex h-[21px] w-[21px] items-center justify-center rounded-full text-[11px] font-semibold tabular-nums sm:-left-9 sm:h-[25px] sm:w-[25px] ${
                    tier.isUrgent
                      ? 'bg-[#c87965] text-[#faf9f6]'
                      : 'bg-[#3a5a40] text-[#faf9f6]'
                  }`}
                >
                  {tier.level}
                </span>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4a5c4a]">
                      {copy.levelLabelPrefix} {tier.level}
                    </p>
                    <h3 className="font-editorial text-xl font-medium text-[#243b28] sm:text-[1.45rem]">
                      {tier.label[language]}
                    </h3>
                  </div>

                  <span
                    className={`self-start rounded-full px-3 py-1 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 sm:self-auto ${
                      tier.isUrgent
                        ? 'bg-[#c87965]/18 text-[#8c4332]'
                        : 'bg-[#3a5a40]/12 text-[#243b28]'
                    }`}
                  >
                    {tier.waitBadge[language]}
                  </span>
                </div>

                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4a5c4a]">
                  {tier.actionGuidance[language]}
                </p>

                {authorities.filter((a) => a.department === 'gpcb-ro').length > 1 && (
                  <p role="note" className="mt-3 max-w-3xl rounded-xl border border-[#c87965]/40 bg-[#c87965]/10 px-4 py-3 text-sm leading-relaxed text-[#6b4036]">
                    {authorities.filter((a) => a.department === 'gpcb-ro').length > 2
                      ? SEVERAL_OFFICES[language]
                      : [TWO_OFFICES[language].why, talukaId ? '' : TWO_OFFICES[language].pickTaluka, TWO_OFFICES[language].write]
                          .filter(Boolean)
                          .join(' ')}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-1 gap-4">
                  {authorities.map((authority) => (
                    <AuthorityCard
                      key={`${tier.level}-${authority.id}`}
                      authority={authority}
                      language={language}
                      escalationLevel={tier.level}
                      onDraftLetter={handleDraftLetter}
                      onFlagOutdated={setFlaggingAuthority}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {(resolution.issue.relatedGuideIds?.length ?? 0) > 0 && (
            <div className="mt-10">
              <h3 className="font-editorial text-lg font-medium text-[#243b28]">{copy.otherRoutes}</h3>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                {resolution.issue.relatedGuideIds!.map((id) => {
                  const guide = getGuideById(id);
                  return guide ? <SubmissionGuidePanel key={id} guide={guide} language={language} /> : null;
                })}
              </div>
            </div>
          )}

          {/* Collapsible Editorial Drawers: Evidence Checklist & Anonymity Safety */}
          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Evidence Checklist */}
            <div className="rounded-2xl border border-[#e2e8dd] bg-[#f0ebe1]/45">
              <button
                type="button"
                aria-expanded={evidenceOpen}
                onClick={() => setEvidenceOpen((prev) => !prev)}
                className="flex w-full min-h-[60px] items-center justify-between gap-3 px-5 py-4 text-left cursor-pointer"
              >
                <div>
                  <h3 className="font-editorial text-lg font-medium text-[#243b28]">
                    {copy.evidenceTitle}
                  </h3>
                  <p className="text-xs text-[#4a5c4a]">{copy.evidenceSubtitle}</p>
                </div>
                {evidenceOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-[#4a5c4a]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#4a5c4a]" aria-hidden="true" />
                )}
              </button>

              {evidenceOpen && (
                <ul className="space-y-2.5 border-t border-[#d8dfd1] px-5 py-4">
                  {resolution.issue.evidenceChecklist.map((item, idx) => {
                    const key = `${resolution.issue.id}-${idx}`;
                    const checked = Boolean(checkedEvidence[key]);
                    return (
                      <li key={key}>
                        <label className="flex min-h-[42px] cursor-pointer items-start gap-3 text-sm leading-relaxed text-[#2c362c]">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleEvidence(key)}
                            className="mt-1 h-4 w-4 rounded border-[#3a5a40] accent-[#3a5a40]"
                          />
                          <span className={checked ? 'line-through text-[#4a5c4a]' : ''}>
                            {item[language]}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Anonymity & Retaliation Safety */}
            <div className="rounded-2xl border border-[#e2e8dd] bg-[#f0ebe1]/45">
              <button
                type="button"
                aria-expanded={anonymityOpen}
                onClick={() => setAnonymityOpen((prev) => !prev)}
                className="flex w-full min-h-[60px] items-center justify-between gap-3 px-5 py-4 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Shield className="h-4 w-4 shrink-0 text-[#3a5a40]" aria-hidden="true" />
                  <h3 className="font-editorial text-lg font-medium text-[#243b28]">
                    {copy.anonymityTitle}
                  </h3>
                </div>
                {anonymityOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-[#4a5c4a]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#4a5c4a]" aria-hidden="true" />
                )}
              </button>

              {anonymityOpen && (
                <div className="border-t border-[#d8dfd1] px-5 py-4 text-sm leading-relaxed text-[#2c362c]">
                  {resolution.issue.anonymityAdvice[language]}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Outdated Contact Modal */}
      {flaggingAuthority && (
        <FlagOutdatedModal
          authority={flaggingAuthority}
          language={language}
          onClose={() => setFlaggingAuthority(null)}
          onSubmitted={handleFlagSubmitted}
        />
      )}
      </div>
    </div>
  );
}
