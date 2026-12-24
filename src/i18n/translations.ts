import type { SupportedLanguage } from '../types/app';

export interface TranslationDictionary {
  brandName: string;
  brandSubtitle: string;
  epigraphGujarati: string;
  epigraphMeaning: string;

  // Navigation
  navHome: string;
  navFindAuthority: string;
  navDraftLetter: string;
  navBoards: string;
  navMobileRoute: string;
  navMobileDraft: string;
  navMobileBoards: string;
  headerEmergencyLabel: string;
  primaryNavAria: string;
  mobileNavAria: string;
  langSwitcherAria: string;

  // Hero
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  heroHeritageLine: string;

  // Mode toggle
  mode3dLabel: string;
  modeStaticLabel: string;
  modeAutoNote: string;
  modeManualNote: string;
  modeToggleAria: string;

  // Emergency strip
  emergencyStripTitle: string;
  emergencyPolice: string;
  emergencyPoliceSub: string;
  emergencyForest: string;
  emergencyForestSub: string;
  emergencyHelpdesk: string;
  emergencyHelpdeskSub: string;

  // How the Bridge Works
  howTitle: string;
  howSubtitle: string;
  step1Title: string;
  step1Desc: string;
  step2Title: string;
  step2Desc: string;
  step3Title: string;
  step3Desc: string;

  // Boards preview
  boardsSectionEyebrow: string;
  boardsSectionTitle: string;
  boardsSectionSubtitle: string;
  boardOpenAction: string;

  board1Index: string;
  board1Title: string;
  board1Meta: string;
  board1Desc: string;

  board2Index: string;
  board2Title: string;
  board2Meta: string;
  board2Desc: string;

  board3Index: string;
  board3Title: string;
  board3Meta: string;
  board3Desc: string;

  board4Index: string;
  board4Title: string;
  board4Meta: string;
  board4Desc: string;

  board1LiveLabel: string;
  board2LiveLabel: string;
  board3VerifyLabel: string;
  board3FlagsLabel: string;
  board4SavedLabel: string;
  board4EmptyLabel: string;

  // Editorial heritage band
  heritageEyebrow: string;
  heritageQuote: string;
  heritageAttribution: string;
  heritageBody: string;

  // View Shells (Ready for 1.1 / 1.2)
  shellBackHome: string;
  shellNextStepLabel: string;
  shellSlotTitle: string;

  routerShellEyebrow: string;
  routerShellTitle: string;
  routerShellSubtitle: string;
  routerSlot1Title: string;
  routerSlot1Desc: string;
  routerSlot2Title: string;
  routerSlot2Desc: string;
  routerSlot3Title: string;
  routerSlot3Desc: string;
  routerJumpDraft: string;

  draftShellEyebrow: string;
  draftShellTitle: string;
  draftShellSubtitle: string;
  draftSlot1Title: string;
  draftSlot1Desc: string;
  draftSlot2Title: string;
  draftSlot2Desc: string;
  draftSlot3Title: string;
  draftSlot3Desc: string;
  draftJumpRouter: string;

  boardsShellEyebrow: string;
  boardsShellTitle: string;
  boardsShellSubtitle: string;
  boardsTabDirectory: string;
  boardsTabTracker: string;
  directorySlotTitle: string;
  directorySlotDesc: string;
  directoryFeature1: string;
  directoryFeature2: string;
  directoryFeature3: string;
  trackerSlotTitle: string;
  trackerSlotDesc: string;
  trackerFeature1: string;
  trackerFeature2: string;
  trackerFeature3: string;

  // Footer
  footerOrgLine: string;
  footerAddress: string;
  footerContactHeading: string;
  footerNavHeading: string;
  footerDisplayHeading: string;
  footerSinceNote: string;
  footerCopyright: string;
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationDictionary> = {
  en: {
    brandName: 'Paryavaran Mitra',
    brandSubtitle: 'Gujarat Civic Bridge',
    epigraphGujarati: 'વણ જોઈતું ન સંગ્રહીએ',
    epigraphMeaning: 'Do not hoard what is not needed',

    navHome: 'Home',
    navFindAuthority: 'Find Authority',
    navDraftLetter: 'Draft Letter',
    navBoards: 'Boards & Tracker',
    navMobileRoute: 'Route',
    navMobileDraft: 'Draft',
    navMobileBoards: 'Boards',
    headerEmergencyLabel: '112 / 1926',
    primaryNavAria: 'Primary navigation',
    mobileNavAria: 'Mobile navigation',
    langSwitcherAria: 'Choose language',

    heroEyebrow: 'Paryavaran Mitra · Gujarat Civic Bridge · 34 Districts',
    heroTitle: 'A quiet, clear path from village concern to lawful action.',
    heroSubtitle:
      'Helping any Gujarat resident or student identify the exact government authority and draft a grounded, bilingual environmental complaint in minutes.',
    heroCtaPrimary: 'Find Who to Contact',
    heroCtaSecondary: 'Draft a Complaint',
    heroHeritageLine: 'Rooted in Ahmedabad since 1997 · Born from Ranjitnagar, Panchmahal',

    mode3dLabel: '3D Mode',
    modeStaticLabel: 'Lite Static',
    modeAutoNote: 'Auto-detected for your device',
    modeManualNote: 'Selected manually',
    modeToggleAria: 'Hero graphics rendering mode',

    emergencyStripTitle: 'Immediate Helplines',
    emergencyPolice: 'Police & Emergency',
    emergencyPoliceSub: '24-hour statewide dispatch',
    emergencyForest: 'Gujarat Forest Helpline',
    emergencyForestSub: 'Wildlife & forest offences',
    emergencyHelpdesk: 'Paryavaran Mitra Desk',
    emergencyHelpdeskSub: 'Civic guidance · Ahmedabad',

    howTitle: 'How the Bridge Works',
    howSubtitle:
      'Three calm, structured steps replace scattered phone numbers and dead-end offices with documented accountability.',
    step1Title: 'Pinpoint Location & Issue',
    step1Desc:
      'Select your Gujarat district, taluka, and environmental concern—from groundwater pollution and illegal felling to industrial smoke.',
    step2Title: 'Follow the 3-Tier Escalation Ladder',
    step2Desc:
      'See the local field officer first, followed by district appellate authority and state statutory boards if no action is taken.',
    step3Title: 'Generate Bilingual Legal Letter & Track',
    step3Desc:
      'Prepare a structured Gujarati and English representation referencing applicable statutes, then keep private follow-up notes on your device.',

    boardsSectionEyebrow: 'Four Civic Workspaces',
    boardsSectionTitle: 'Action Boards for Citizens & Students',
    boardsSectionSubtitle:
      'Designed as calm, focused tools for village communities, student volunteers, and grassroots researchers across Gujarat.',
    boardOpenAction: 'Open workspace',

    board1Index: 'Board 01',
    board1Title: 'Citizen Issue Router',
    board1Meta: '34 Gujarat Districts · Pilot: Panchmahal & Ahmedabad',
    board1Desc:
      'Guided lookup matching water, air, forest, mining, or waste concerns to the right local, district, and state authority.',

    board2Index: 'Board 02',
    board2Title: 'Bilingual Complaint Studio',
    board2Meta: 'Gujarati & English Legal Templates',
    board2Desc:
      'Formal complaint composer generating printable, post-ready and email-ready representations without losing legal clarity.',

    board3Index: 'Board 03',
    board3Title: 'Student & Volunteer Directory Board',
    board3Meta: 'Field Verification · Taluka & Village Level',
    board3Desc:
      'Collaborative board for student teams to verify local office phone numbers, flag officer transfers, and keep rural data accurate.',

    board4Index: 'Board 04',
    board4Title: 'Personal Case Tracker',
    board4Meta: 'Private On-Device Log · Zero Login',
    board4Desc:
      'Quiet personal journal stored solely on your phone or browser to record dispatch dates, reference numbers, and reminder intervals.',

    board1LiveLabel: '2 Deep Pilots · 34 Districts',
    board2LiveLabel: '3 Languages · Print PDF',
    board3VerifyLabel: 'to verify',
    board3FlagsLabel: 'flags',
    board4SavedLabel: 'saved cases',
    board4EmptyLabel: 'Private local log',

    heritageEyebrow: 'Origins · Founded 1997',
    heritageQuote:
      'When ordinary villagers understand which door holds the mandate, the environment gains its most durable guardian.',
    heritageAttribution: 'Born from the Ranjitnagar, Panchmahal crisis · Ahmedabad HQ',
    heritageBody:
      'For nearly three decades, Paryavaran Mitra has accompanied communities across Gujarat through environmental hearings, public interest advocacy, and grassroots legal literacy. This digital bridge carries that calm, methodical discipline into every smartphone.',

    shellBackHome: 'Back to Home',
    shellNextStepLabel: 'Ready for Step 1.1 / 1.2 data module',
    shellSlotTitle: 'Planned Modules',

    routerShellEyebrow: 'Board 01 · Citizen Issue Router',
    routerShellTitle: 'Find the Right Authority',
    routerShellSubtitle:
      'This workspace shell will connect to the 34-district Gujarat office directory and 3-tier escalation matrix in the next step.',
    routerSlot1Title: 'District & Taluka Selector',
    routerSlot1Desc:
      'Fast offline-friendly selector spanning all 34 districts, starting with verified Panchmahal and Ahmedabad pilot offices.',
    routerSlot2Title: 'Issue Category Classifier',
    routerSlot2Desc:
      'Clear plain-language routing across water contamination, air emissions, forest encroachment, mining, and municipal waste.',
    routerSlot3Title: '3-Tier Escalation Ladder',
    routerSlot3Desc:
      'One-tap calling, email, and statutory timelines moving from Taluka officer to District Collector to State Board.',
    routerJumpDraft: 'Preview Draft Studio',

    draftShellEyebrow: 'Board 02 · Bilingual Complaint Studio',
    draftShellTitle: 'Draft a Legal Complaint',
    draftShellSubtitle:
      'This workspace shell is ready to mount the Gujarati and English complaint templates with auto-filled authority addresses.',
    draftSlot1Title: 'Structured Fact Intake',
    draftSlot1Desc:
      'Mobile-first guided inputs for site location, observation dates, affected households, and evidence checklist.',
    draftSlot2Title: 'Gujarati & English Preview',
    draftSlot2Desc:
      'Side-by-side formal letters aligned with Gujarat Pollution Control Board, Forest Department, and Collectorate formats.',
    draftSlot3Title: 'Print, Copy & Dispatch Guide',
    draftSlot3Desc:
      'Clean print stylesheet, WhatsApp/email copy actions, and RPAD postage checklist for permanent paper trails.',
    draftJumpRouter: 'Open Authority Router',

    boardsShellEyebrow: 'Boards 03 & 04 · Community & Personal Logs',
    boardsShellTitle: 'Boards & Case Tracker',
    boardsShellSubtitle:
      'Switch between the student verification directory and your private on-device follow-up log.',
    boardsTabDirectory: 'Student Directory Board',
    boardsTabTracker: 'Personal Case Tracker',
    directorySlotTitle: 'Student & Volunteer Directory Board',
    directorySlotDesc:
      'Prepared for Step 1.2 community verification workflows where college groups confirm local taluka contacts.',
    directoryFeature1: 'Verified office numbers with last-checked date',
    directoryFeature2: 'Flag transferred officers or changed landlines',
    directoryFeature3: 'Pilot focus: Panchmahal and Ahmedabad rural belts',
    trackerSlotTitle: 'Personal Case Tracker',
    trackerSlotDesc:
      'Prepared for zero-login local storage tracking so citizens never lose a complaint reference number.',
    trackerFeature1: '100% private storage on this device only',
    trackerFeature2: 'Record dispatch dates, inward stamps, and replies',
    trackerFeature3: 'Quiet escalation reminders after 15 or 30 days',

    footerOrgLine: 'Paryavaran Mitra · Environmental Research & Advocacy',
    footerAddress: '502, Raj Avenue, Bhaikakanagar, Thaltej, Ahmedabad – 380059, Gujarat',
    footerContactHeading: 'Direct Contact',
    footerNavHeading: 'Navigation',
    footerDisplayHeading: 'Display Mode',
    footerSinceNote: 'Independent civic initiative · Est. 1997',
    footerCopyright: 'Paryavaran Mitra · Gujarat Civic & Environmental Bridge',
  },

  gu: {
    brandName: 'પર્યાવરણ મિત્ર',
    brandSubtitle: 'ગુજરાત નાગરિક સેતુ',
    epigraphGujarati: 'વણ જોઈતું ન સંગ્રહીએ',
    epigraphMeaning: 'Do not hoard what is not needed',

    navHome: 'મુખ્ય પૃષ્ઠ',
    navFindAuthority: 'અધિકારી શોધો',
    navDraftLetter: 'અરજી લખો',
    navBoards: 'બોર્ડ અને ટ્રેકર',
    navMobileRoute: 'અધિકારી',
    navMobileDraft: 'અરજી',
    navMobileBoards: 'બોર્ડ',
    headerEmergencyLabel: '112 / 1926',
    primaryNavAria: 'મુખ્ય મેનુ',
    mobileNavAria: 'મોબાઇલ મેનુ',
    langSwitcherAria: 'ભાષા પસંદ કરો',

    heroEyebrow: 'પર્યાવરણ મિત્ર · ગુજરાત નાગરિક સેતુ · ૩૪ જિલ્લા',
    heroTitle: 'ગામની સમસ્યાથી કાયદેસર કાર્યવાહી સુધીનો શાંત અને સ્પષ્ટ માર્ગ.',
    heroSubtitle:
      'ગુજરાતનો કોઈ પણ નાગરિક કે વિદ્યાર્થી થોડી જ મિનિટોમાં યોગ્ય સરકારી અધિકારીને શોધી શકે અને ગુજરાતી તથા અંગ્રેજીમાં અસરકારક અરજી તૈયાર કરી શકે.',
    heroCtaPrimary: 'કોનો સંપર્ક કરવો તે શોધો',
    heroCtaSecondary: 'ફરિયાદ અરજી તૈયાર કરો',
    heroHeritageLine: 'અમદાવાદથી ૧૯૯૭થી કાર્યરત · રણજીતનગર, પંચમહાલની ચળવળમાંથી જન્મ',

    mode3dLabel: '3D મોડ',
    modeStaticLabel: 'લાઇટ સ્થિર',
    modeAutoNote: 'તમારા ફોન મુજબ આપમેળે પસંદ થયું',
    modeManualNote: 'તમે જાતે પસંદ કર્યું',
    modeToggleAria: 'હીરો ગ્રાફિક્સ મોડ',

    emergencyStripTitle: 'તાત્કાલિક હેલ્પલાઇન',
    emergencyPolice: 'પોલીસ અને કટોકટી',
    emergencyPoliceSub: '૨૪ કલાક રાજ્યવ્યાપી મદદ',
    emergencyForest: 'ગુજરાત વન હેલ્પલાઇન',
    emergencyForestSub: 'વન અને વન્યજીવ સંરક્ષણ',
    emergencyHelpdesk: 'પર્યાવરણ મિત્ર હેલ્પડેસ્ક',
    emergencyHelpdeskSub: 'નાગરિક માર્ગદર્શન · અમદાવાદ',

    howTitle: 'આ સેતુ કેવી રીતે કામ કરે છે',
    howSubtitle:
      'ત્રણ સરળ અને સ્પષ્ટ પગલાં દ્વારા યોગ્ય કચેરી શોધો અને તમારી ફરિયાદનો મજબૂત લેખિત પુરાવો બનાવો.',
    step1Title: 'સ્થળ અને સમસ્યા નક્કી કરો',
    step1Desc:
      'તમારો જિલ્લો, તાલુકો અને પર્યાવરણની સમસ્યા પસંદ કરો — જેમ કે પાણીનું પ્રદૂષણ, વૃક્ષછેદન કે ઔદ્યોગિક ધુમાડો.',
    step2Title: '૩-સ્તરીય રજૂઆતની સીડી અનુસરો',
    step2Desc:
      'પહેલા સ્થાનિક અધિકારી, ત્યારબાદ જિલ્લા સ્તરના અપીલ અધિકારી અને અંતે રાજ્ય બોર્ડ સુધી ક્રમબદ્ધ રજૂઆત જાણો.',
    step3Title: 'દ્વિભાષી કાયદેસર અરજી અને નોંધ',
    step3Desc:
      'ગુજરાતી અને અંગ્રેજીમાં સુવ્યવસ્થિત અરજી બનાવો અને તમારા ફોનમાં જ ખાનગી રીતે ફોલો-અપની તારીખો સાચવો.',

    boardsSectionEyebrow: 'ચાર નાગરિક વિભાગો',
    boardsSectionTitle: 'નાગરિકો અને વિદ્યાર્થીઓ માટે એક્શન બોર્ડ',
    boardsSectionSubtitle:
      'ગ્રામજનો, વિદ્યાર્થી સ્વયંસેવકો અને સ્થાનિક અભ્યાસુઓ માટે સરળ અને ભરોસાપાત્ર સાધનો.',
    boardOpenAction: 'વિભાગ ખોલો',

    board1Index: 'બોર્ડ ૦૧',
    board1Title: 'નાગરિક સમસ્યા રાઉટર',
    board1Meta: '૩૪ જિલ્લા · પાયલટ: પંચમહાલ અને અમદાવાદ',
    board1Desc:
      'પાણી, હવા, જંગલ, ખનન અથવા કચરાની સમસ્યા માટે સાચા સ્થાનિક, જિલ્લા અને રાજ્ય અધિકારીની સીધી માહિતી.',

    board2Index: 'બોર્ડ ૦૨',
    board2Title: 'દ્વિભાષી ફરિયાદ સ્ટુડિયો',
    board2Meta: 'ગુજરાતી અને અંગ્રેજી કાયદેસર નમૂના',
    board2Desc:
      'પ્રિન્ટ, ટપાલ અને ઈમેલ માટે તૈયાર ઔપચારિક અરજી, જેમાં કાયદાકીય સ્પષ્ટતા અને જરૂરી સંદર્ભ સામેલ હોય.',

    board3Index: 'બોર્ડ ૦૩',
    board3Title: 'વિદ્યાર્થી અને સ્વયંસેવક ડિરેક્ટરી બોર્ડ',
    board3Meta: 'સ્થળ ચકાસણી · તાલુકા અને ગામ સ્તર',
    board3Desc:
      'વિદ્યાર્થી જૂથો સ્થાનિક કચેરીના નંબરો ચકાસી શકે અને બદલી થયેલા અધિકારીઓની માહિતી અપડેટ કરી શકે.',

    board4Index: 'બોર્ડ ૦૪',
    board4Title: 'ખાનગી કેસ ટ્રેકર',
    board4Meta: 'ફક્ત તમારા ફોનમાં સુરક્ષિત · લોગિન વિના',
    board4Desc:
      'અરજી મોકલ્યાની તારીખ, આવક નંબર અને જવાબની રાહ જોવાની નોંધ ફક્ત તમારા ઉપકરણમાં ખાનગી રીતે સાચવો.',

    board1LiveLabel: '૨ ઊંડા પાયલોટ · ૩૪ જિલ્લા',
    board2LiveLabel: '૩ ભાષાઓ · પ્રિન્ટ PDF',
    board3VerifyLabel: 'ચકાસણી બાકી',
    board3FlagsLabel: 'ફ્લેગ',
    board4SavedLabel: 'સાચવેલા કેસ',
    board4EmptyLabel: 'ખાનગી લોગ',

    heritageEyebrow: 'મૂળ · સ્થાપના ૧૯૯૭',
    heritageQuote:
      'જ્યારે સામાન્ય ગ્રામજન જાણી લે છે કે સાચી જવાબદારી કઈ કચેરીની છે, ત્યારે પર્યાવરણને સૌથી મજબૂત રક્ષક મળે છે.',
    heritageAttribution: 'રણજીતનગર, પંચમહાલના સંઘર્ષમાંથી ઉદ્ભવ · અમદાવાદ મુખ્ય કચેરી',
    heritageBody:
      'લગભગ ત્રણ દાયકાથી પર્યાવરણ મિત્ર લોકસુનાવણી, કાયદાકીય જાગૃતિ અને ગ્રામીણ સહયોગ દ્વારા ગુજરાતની સાથે રહ્યું છે. આ ડિજિટલ સેતુ એ જ શાંત અને શિસ્તબદ્ધ કાર્યપદ્ધતિને દરેક મોબાઇલ સુધી પહોંચાડે છે.',

    shellBackHome: 'મુખ્ય પૃષ્ઠ પર પાછા જાઓ',
    shellNextStepLabel: 'આગલા પગલા (1.1 / 1.2) માટે તૈયાર',
    shellSlotTitle: 'આયોજિત સુવિધાઓ',

    routerShellEyebrow: 'બોર્ડ ૦૧ · નાગરિક સમસ્યા રાઉટર',
    routerShellTitle: 'યોગ્ય અધિકારી શોધો',
    routerShellSubtitle:
      'આ વિભાગ આગલા પગલામાં ગુજરાતના ૩૪ જિલ્લાઓની કચેરી ડિરેક્ટરી અને ૩-સ્તરીય સીડી સાથે જોડાશે.',
    routerSlot1Title: 'જિલ્લો અને તાલુકો પસંદગી',
    routerSlot1Desc:
      'તમામ ૩૪ જિલ્લાઓ માટે ઝડપી અને સરળ પસંદગી, પ્રથમ પાયલટ તરીકે પંચમહાલ અને અમદાવાદ.',
    routerSlot2Title: 'સમસ્યાનું વર્ગીકરણ',
    routerSlot2Desc:
      'પાણીનું પ્રદૂષણ, હવા, વન અતિક્રમણ, ખનન અને કચરા અંગે સરળ ભાષામાં માર્ગદર્શન.',
    routerSlot3Title: '૩-સ્તરીય રજૂઆતની સીડી',
    routerSlot3Desc:
      'તાલુકા અધિકારીથી કલેક્ટર અને રાજ્ય બોર્ડ સુધી ફોન, ઈમેલ અને સમયમર્યાદાની વિગતો.',
    routerJumpDraft: 'અરજી સ્ટુડિયો જુઓ',

    draftShellEyebrow: 'બોર્ડ ૦૨ · દ્વિભાષી ફરિયાદ સ્ટુડિયો',
    draftShellTitle: 'કાયદેસર અરજી તૈયાર કરો',
    draftShellSubtitle:
      'આ વિભાગ ગુજરાતી અને અંગ્રેજી અરજી નમૂનાઓ તથા સરનામાની આપમેળે ભરતી માટે તૈયાર છે.',
    draftSlot1Title: 'વિગતવાર માહિતી ફોર્મ',
    draftSlot1Desc:
      'મોબાઇલ માટે અનુકૂળ સ્થળ, તારીખ, અસરગ્રસ્ત પરિવારો અને પુરાવાની યાદી.',
    draftSlot2Title: 'ગુજરાતી અને અંગ્રેજી પૂર્વાવલોકન',
    draftSlot2Desc:
      'પ્રદૂષણ નિયંત્રણ બોર્ડ, વન વિભાગ અને કલેક્ટર કચેરીને અનુરૂપ ઔપચારિક પત્રો.',
    draftSlot3Title: 'પ્રિન્ટ, કોપી અને ટપાલ માર્ગદર્શન',
    draftSlot3Desc:
      'સ્વચ્છ પ્રિન્ટ સ્વરૂપ, ઈમેલ/વોટ્સએપ કોપી અને રજિસ્ટર્ડ પોસ્ટ માટેની ચેકલિસ્ટ.',
    draftJumpRouter: 'અધિકારી રાઉટર ખોલો',

    boardsShellEyebrow: 'બોર્ડ ૦૩ અને ૦૪ · સહિયારી અને ખાનગી નોંધ',
    boardsShellTitle: 'બોર્ડ અને કેસ ટ્રેકર',
    boardsShellSubtitle:
      'વિદ્યાર્થી ચકાસણી ડિરેક્ટરી અને તમારા ખાનગી ફોલો-અપ લોગ વચ્ચે સરળતાથી બદલો.',
    boardsTabDirectory: 'વિદ્યાર્થી ડિરેક્ટરી બોર્ડ',
    boardsTabTracker: 'ખાનગી કેસ ટ્રેકર',
    directorySlotTitle: 'વિદ્યાર્થી અને સ્વયંસેવક ડિરેક્ટરી બોર્ડ',
    directorySlotDesc:
      'કોલેજ અને સ્વયંસેવક ટીમો દ્વારા તાલુકાના નંબરોની ચકાસણી માટે તૈયાર કરેલ વિભાગ.',
    directoryFeature1: 'છેલ્લી ચકાસણી તારીખ સાથે પ્રમાણિત નંબરો',
    directoryFeature2: 'બદલી થયેલ અધિકારીઓની જાણ કરવાની સુવિધા',
    directoryFeature3: 'પાયલટ વિસ્તાર: પંચમહાલ અને અમદાવાદ ગ્રામ્ય',
    trackerSlotTitle: 'ખાનગી કેસ ટ્રેકર',
    trackerSlotDesc:
      'લોગિન વગર ફક્ત તમારા ફોનમાં અરજીના સંદર્ભ નંબર સાચવવા માટે તૈયાર કરેલ વિભાગ.',
    trackerFeature1: 'સંપૂર્ણપણે ખાનગી — ફક્ત તમારા ઉપકરણમાં જ સંગ્રહ',
    trackerFeature2: 'ટપાલ તારીખ, આવક નંબર અને જવાબની નોંધ',
    trackerFeature3: '૧૫ કે ૩૦ દિવસ પછી ફોલો-અપની સરળ યાદ અપાવણી',

    footerOrgLine: 'પર્યાવરણ મિત્ર · પર્યાવરણ સંશોધન અને લોકજાગૃતિ',
    footerAddress: '૫૦૨, રાજ એવન્યુ, ભાઈકાકાનગર, થલતેજ, અમદાવાદ – ૩૮૦૦૫૯, ગુજરાત',
    footerContactHeading: 'સીધો સંપર્ક',
    footerNavHeading: 'મેનુ',
    footerDisplayHeading: 'પ્રદર્શન મોડ',
    footerSinceNote: 'સ્વતંત્ર નાગરિક પહેલ · સ્થાપના ૧૯૯૭',
    footerCopyright: 'પર્યાવરણ મિત્ર · ગુજરાત નાગરિક અને પર્યાવરણ સેતુ',
  },

  hi: {
    brandName: 'पर्यावरण मित्र',
    brandSubtitle: 'गुजरात नागरिक सेतु',
    epigraphGujarati: 'વણ જોઈતું ન સંગ્રહીએ',
    epigraphMeaning: 'जो आवश्यक न हो, उसका संग्रह न करें',

    navHome: 'मुख्य पृष्ठ',
    navFindAuthority: 'अधिकारी खोजें',
    navDraftLetter: 'आवेदन लिखें',
    navBoards: 'बोर्ड और ट्रैकर',
    navMobileRoute: 'अधिकारी',
    navMobileDraft: 'आवेदन',
    navMobileBoards: 'बोर्ड',
    headerEmergencyLabel: '112 / 1926',
    primaryNavAria: 'मुख्य नेविगेशन',
    mobileNavAria: 'मोबाइल नेविगेशन',
    langSwitcherAria: 'भाषा चुनें',

    heroEyebrow: 'पर्यावरण मित्र · गुजरात नागरिक सेतु · 34 ज़िले',
    heroTitle: 'गाँव की चिंता से कानूनी कार्रवाई तक एक शांत और स्पष्ट रास्ता।',
    heroSubtitle:
      'गुजरात का कोई भी नागरिक या विद्यार्थी कुछ ही मिनटों में सही सरकारी अधिकारी को ढूँढ सकता है और द्विभाषी पर्यावरणीय शिकायत तैयार कर सकता है।',
    heroCtaPrimary: 'संपर्क अधिकारी खोजें',
    heroCtaSecondary: 'शिकायत पत्र तैयार करें',
    heroHeritageLine: '1997 से अहमदाबाद में कार्यरत · रंजीत नगर, पंचमहल से शुरुआत',

    mode3dLabel: '3D मोड',
    modeStaticLabel: 'लाइट स्थिर',
    modeAutoNote: 'आपके डिवाइस के अनुसार स्वतः चुना गया',
    modeManualNote: 'मैन्युअल रूप से चुना गया',
    modeToggleAria: 'हीरो ग्राफ़िक्स मोड',

    emergencyStripTitle: 'तत्काल हेल्पलाइन',
    emergencyPolice: 'पुलिस और आपातकाल',
    emergencyPoliceSub: '24 घंटे राज्यव्यापी सहायता',
    emergencyForest: 'गुजरात वन हेल्पलाइन',
    emergencyForestSub: 'वन एवं वन्यजीव सुरक्षा',
    emergencyHelpdesk: 'पर्यावरण मित्र हेल्पडेस्क',
    emergencyHelpdeskSub: 'नागरिक मार्गदर्शन · अहमदाबाद',

    howTitle: 'यह सेतु कैसे काम करता है',
    howSubtitle:
      'तीन शांत और क्रमबद्ध चरणों से बिखरे नंबरों के बजाय लिखित जवाबदेही तक पहुँचें।',
    step1Title: 'स्थान और समस्या चुनें',
    step1Desc:
      'अपना ज़िला, तालुका और पर्यावरणीय मुद्दा चुनें — जल प्रदूषण, अवैध कटाई या औद्योगिक धुआँ।',
    step2Title: '3-स्तरीय सीढ़ी का पालन करें',
    step2Desc:
      'पहले स्थानीय अधिकारी, फिर ज़िला अपीलीय अधिकारी और आवश्यकता होने पर राज्य बोर्ड से क्रमवार संपर्क जानें।',
    step3Title: 'द्विभाषी कानूनी पत्र और ट्रैकिंग',
    step3Desc:
      'गुजराती और अंग्रेज़ी में स्पष्ट आवेदन तैयार करें और अपने डिवाइस पर निजी रूप से फॉलो-अप दर्ज करें।',

    boardsSectionEyebrow: 'चार नागरिक कार्यक्षेत्र',
    boardsSectionTitle: 'नागरिकों और विद्यार्थियों के लिए एक्शन बोर्ड',
    boardsSectionSubtitle:
      'ग्रामीण समुदायों, विद्यार्थी स्वयंसेवकों और स्थानीय शोधकर्ताओं के लिए सरल और शांत उपकरण।',
    boardOpenAction: 'कार्यक्षेत्र खोलें',

    board1Index: 'बोर्ड 01',
    board1Title: 'नागरिक समस्या राउटर',
    board1Meta: '34 ज़िले · पायलट: पंचमहल और अहमदाबाद',
    board1Desc:
      'जल, वायु, वन, खनन या कचरे के मुद्दों के लिए सही स्थानीय, ज़िला और राज्य अधिकारी की सीधी जानकारी।',

    board2Index: 'बोर्ड 02',
    board2Title: 'द्विभाषी शिकायत स्टूडियो',
    board2Meta: 'गुजराती और अंग्रेज़ी कानूनी प्रारूप',
    board2Desc:
      'प्रिंट, डाक और ईमेल के लिए तैयार औपचारिक शिकायत पत्र, जिनमें कानूनी स्पष्टता बनी रहती है।',

    board3Index: 'बोर्ड 03',
    board3Title: 'विद्यार्थी और स्वयंसेवक डायरेक्टरी बोर्ड',
    board3Meta: 'स्थानीय सत्यापन · तालुका और गाँव स्तर',
    board3Desc:
      'विद्यार्थी दल स्थानीय कार्यालय के नंबर सत्यापित कर सकते हैं और अधिकारी तबादले की सूचना दे सकते हैं।',

    board4Index: 'बोर्ड 04',
    board4Title: 'व्यक्तिगत केस ट्रैकर',
    board4Meta: 'केवल आपके डिवाइस पर · बिना लॉगिन',
    board4Desc:
      'आवेदन की तिथि, संदर्भ संख्या और अनुवर्ती रिमाइंडर को पूरी तरह निजी रूप से अपने फ़ोन में सहेजें।',

    board1LiveLabel: '2 गहन पायलट · 34 ज़िले',
    board2LiveLabel: '3 भाषाएँ · प्रिंट PDF',
    board3VerifyLabel: 'सत्यापन शेष',
    board3FlagsLabel: 'फ़्लैग',
    board4SavedLabel: 'सहेजे मामले',
    board4EmptyLabel: 'निजी लॉग',

    heritageEyebrow: 'मूल · स्थापना 1997',
    heritageQuote:
      'जब सामान्य ग्रामीण यह जान लेता है कि किस कार्यालय की ज़िम्मेदारी है, तब पर्यावरण को सबसे मज़बूत रक्षक मिलता है।',
    heritageAttribution: 'रंजीत नगर, पंचमहल के संकट से जन्म · अहमदाबाद मुख्यालय',
    heritageBody:
      'लगभग तीन दशकों से पर्यावरण मित्र जन-सुनवाई, कानूनी जागरूकता और ग्रामीण साझेदारी के साथ गुजरात के समुदायों के साथ रहा है। यह डिजिटल सेतु उसी शांत और व्यवस्थित कार्यपद्धति को हर स्मार्टफ़ोन तक लाता है।',

    shellBackHome: 'मुख्य पृष्ठ पर लौटें',
    shellNextStepLabel: 'चरण 1.1 / 1.2 डेटा मॉड्यूल के लिए तैयार',
    shellSlotTitle: 'योजनाबद्ध मॉड्यूल',

    routerShellEyebrow: 'बोर्ड 01 · नागरिक समस्या राउटर',
    routerShellTitle: 'सही अधिकारी खोजें',
    routerShellSubtitle:
      'यह कार्यक्षेत्र अगले चरण में 34 ज़िलों की कार्यालय निर्देशिका और 3-स्तरीय सीढ़ी से जुड़ेगा।',
    routerSlot1Title: 'ज़िला और तालुका चयनकर्ता',
    routerSlot1Desc:
      'सभी 34 ज़िलों के लिए सरल चयन, शुरुआत पंचमहल और अहमदाबाद के सत्यापित कार्यालयों से।',
    routerSlot2Title: 'समस्या वर्गीकरण',
    routerSlot2Desc:
      'जल प्रदूषण, वायु उत्सर्जन, वन अतिक्रमण, खनन और कचरे के लिए सहज मार्गदर्शन।',
    routerSlot3Title: '3-स्तरीय एस्केलेशन सीढ़ी',
    routerSlot3Desc:
      'तालुका अधिकारी से कलेक्टर और राज्य बोर्ड तक कॉल, ईमेल और समय-सीमा की जानकारी।',
    routerJumpDraft: 'ड्राफ्ट स्टूडियो देखें',

    draftShellEyebrow: 'बोर्ड 02 · द्विभाषी शिकायत स्टूडियो',
    draftShellTitle: 'कानूनी शिकायत लिखें',
    draftShellSubtitle:
      'यह कार्यक्षेत्र गुजराती और अंग्रेज़ी शिकायत प्रारूपों तथा स्वचालित अधिकारी पतों के लिए तैयार है।',
    draftSlot1Title: 'संरचित विवरण फ़ॉर्म',
    draftSlot1Desc:
      'मोबाइल के लिए आसान स्थान, तिथि, प्रभावित परिवारों और प्रमाण की सूची।',
    draftSlot2Title: 'गुजराती और अंग्रेज़ी पूर्वावलोकन',
    draftSlot2Desc:
      'प्रदूषण नियंत्रण बोर्ड, वन विभाग और कलेक्ट्रेट के अनुरूप औपचारिक पत्र।',
    draftSlot3Title: 'प्रिंट, कॉपी और प्रेषण मार्गदर्शिका',
    draftSlot3Desc:
      'साफ़ प्रिंट लेआउट, ईमेल/व्हाट्सएप कॉपी और पंजीकृत डाक चेकलिस्ट।',
    draftJumpRouter: 'अधिकारी राउटर खोलें',

    boardsShellEyebrow: 'बोर्ड 03 और 04 · सामुदायिक और निजी लॉग',
    boardsShellTitle: 'बोर्ड और केस ट्रैकर',
    boardsShellSubtitle:
      'विद्यार्थी सत्यापन निर्देशिका और अपने निजी फॉलो-अप लॉग के बीच आसानी से बदलें।',
    boardsTabDirectory: 'विद्यार्थी डायरेक्टरी बोर्ड',
    boardsTabTracker: 'व्यक्तिगत केस ट्रैकर',
    directorySlotTitle: 'विद्यार्थी और स्वयंसेवक डायरेक्टरी बोर्ड',
    directorySlotDesc:
      'कॉलेज समूहों द्वारा तालुका संपर्कों की पुष्टि के लिए चरण 1.2 हेतु तैयार कार्यक्षेत्र।',
    directoryFeature1: 'अंतिम जाँच तिथि के साथ सत्यापित कार्यालय नंबर',
    directoryFeature2: 'तबादले या बदले हुए नंबर की सूचना देने की सुविधा',
    directoryFeature3: 'पायलट क्षेत्र: पंचमहल और अहमदाबाद ग्रामीण',
    trackerSlotTitle: 'व्यक्तिगत केस ट्रैकर',
    trackerSlotDesc:
      'बिना लॉगिन के लोकल स्टोरेज में शिकायत संदर्भ संख्या सहेजने के लिए तैयार।',
    trackerFeature1: 'पूर्णतः निजी — केवल इसी डिवाइस पर संग्रह',
    trackerFeature2: 'प्रेषण तिथि, आवक संख्या और उत्तर का रिकॉर्ड',
    trackerFeature3: '15 या 30 दिन बाद शांत अनुवर्ती अनुस्मारक',

    footerOrgLine: 'पर्यावरण मित्र · पर्यावरण शोध एवं जन-जागरूकता',
    footerAddress: '502, राज एवेन्यू, भाईकाकानगर, थलतेज, अहमदाबाद – 380059, गुजरात',
    footerContactHeading: 'सीधा संपर्क',
    footerNavHeading: 'नेविगेशन',
    footerDisplayHeading: 'डिस्प्ले मोड',
    footerSinceNote: 'स्वतंत्र नागरिक पहल · स्थापना 1997',
    footerCopyright: 'पर्यावरण मित्र · गुजरात नागरिक एवं पर्यावरण सेतु',
  },
};

export const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: SupportedLanguage;
  nativeLabel: string;
  fullName: string;
}> = [
  { code: 'gu', nativeLabel: 'ગુજરાતી', fullName: 'Gujarati' },
  { code: 'en', nativeLabel: 'EN', fullName: 'English' },
  { code: 'hi', nativeLabel: 'हिं', fullName: 'Hindi' },
];
