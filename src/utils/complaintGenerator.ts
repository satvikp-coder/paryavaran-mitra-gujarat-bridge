import type {
  AuthorityRecord,
  ComplaintFormValues,
  DistrictRecord,
  GeneratedComplaintLetter,
  IssueCategoryRecord,
  LetterLanguage,
} from '../types/app';

const ENVIRONMENTAL_ISSUE_IDS = new Set([
  'industrial-pollution',
  'water-body-damage',
  'tree-forest-wildlife',
  'waste-open-burning',
]);

export function supportsEpaSec19Notice(issueCategoryId: string): boolean {
  return ENVIRONMENTAL_ISSUE_IDS.has(issueCategoryId);
}

/** A notice needs a named giver and goes to the pollution board, never to a local body or anonymously. */
export function canAddEpaSec19Notice(issueCategoryId: string, department: string, anonymous: boolean): boolean {
  return supportsEpaSec19Notice(issueCategoryId) && department === 'gpcb-ro' && !anonymous;
}

/** Today on the citizen's clock; the UTC date is still yesterday early in the Indian morning. */
function localToday(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The RTI Act is a way to ask for records, not a law the incident breaks, so letters leave it out. */
function citedActs(acts: string[], withNotice = false): string[] {
  // The Section 19 notice is cited only when the citizen has chosen to give it.
  return acts.filter((act) => !/^RTI |^માહિતી અધિકાર/.test(act) && (withNotice || !SECTION_19.test(act)));
}

const SECTION_19 = /S\.\s?19\b|Section 19\b|કલમ ૧૯|धारा 19/;

const SAMPLE_DESCRIPTIONS: Record<string, { en: string; gu: string; hi: string }> = {
  'industrial-pollution': {
    en: 'For the past several weeks, thick dark chemical smoke and untreated reddish effluent have been released from nearby industrial units during late evening and early morning hours, contaminating the village stream and causing breathing discomfort to nearby residents and schoolchildren.',
    gu: 'છેલ્લા કેટલાક અઠવાડિયાથી નજીકના ઔદ્યોગિક એકમો દ્વારા સાંજે અને વહેલી સવારે ઘટ્ટ કેમિકલ ધુમાડો અને પ્રક્રિયા કર્યા વગરનું ગંદુ પાણી ગામના વહેળામાં છોડવામાં આવે છે, જેનાથી આસપાસના રહીશો અને બાળકોને શ્વાસની તકલીફ તથા ખેતીને નુકસાન થઈ રહ્યું છે.',
    hi: 'पिछले कई सप्ताह से पास की औद्योगिक इकाइयों द्वारा शाम व तड़के रासायनिक धुआँ और अनुपचारित गंदा पानी गाँव के नाले में छोड़ा जा रहा है, जिससे निवासियों को साँस लेने में परेशानी और खेती को क्षति हो रही है।',
  },
  'water-body-damage': {
    en: 'Untreated sewage and construction debris are being dumped into the village pond shoreline, reducing its water-holding capacity and turning the water dark and foul-smelling. Local cattle and surrounding groundwater wells are directly affected.',
    gu: 'ગામના તળાવના કિનારે ગંદુ પાણી અને બાંધકામનો કાટમાળ ઠાલવવામાં આવી રહ્યો છે, જેનાથી તળાવની જળસંગ્રહ ક્ષમતા ઘટી છે અને પાણી દુર્ગંધયુક્ત બન્યું છે. પશુધન અને આસપાસના બોરવેલ પર તેની સીધી અસર થઈ છે.',
    hi: 'गाँव के तालाब किनारे अनुपचारित सीवेज और मलबा डाला जा रहा है, जिससे जल-संग्रहण क्षमता कम हो गई है और पानी बदबूदार हो गया है।',
  },
  'noise-pollution': {
    en: 'High-decibel DJ loudspeakers are being operated well beyond the 10:00 PM statutory cutoff near residential lanes and within 100 metres of a school/clinic, disturbing elderly residents, infants, and students.',
    gu: 'રહેણાંક વિસ્તારમાં અને શાળા/દવાખાનાથી 100 મીટરના વિસ્તારમાં રાત્રે 10:00 વાગ્યા બાદ પણ અત્યંત ઊંચા અવાજે DJ/લાઉડસ્પીકર વગાડવામાં આવે છે, જેનાથી વૃદ્ધો, દર્દીઓ અને વિદ્યાર્થીઓને ભારે તકલીફ પડે છે.',
    hi: 'आवासीय क्षेत्र एवं स्कूल/क्लिनिक के 100 मीटर दायरे में रात 10:00 बजे के बाद तेज़ DJ/लाउडस्पीकर बजाए जा रहे हैं, जिससे बुज़ुर्गों और विद्यार्थियों को भारी असुविधा हो रही है।',
  },
  'tree-forest-wildlife': {
    en: 'Multiple mature roadside and common-land trees were felled early this morning without visible permission, and fresh timber logs are stacked near the approach road awaiting loading.',
    gu: 'આજે વહેલી સવારે કોઈ પણ મંજૂરી બોર્ડ વગર રસ્તાની બાજુના અને જાહેર જમીનના અનેક મોટા વૃક્ષો કાપી નાખવામાં આવ્યા છે અને લાકડાની લોટ રસ્તા પાસે ભેગી કરી રાખવામાં આવી છે.',
    hi: 'आज तड़के बिना अनुमति सड़क किनारे के कई बड़े पेड़ काट दिए गए हैं और लकड़ी मार्ग किनारे जमा की गई है।',
  },
  'village-civic-infra': {
    en: 'The main drainage line in our ward/faliya has been overflowing for over two weeks, creating stagnant wastewater along the approach road to the primary school and posing a mosquito-borne health risk.',
    gu: 'અમારા વોર્ડ/ફળિયામાં મુખ્ય ગટરલાઇન છેલ્લા બે અઠવાડિયાથી ઉભરાઈ રહી છે, જેનાથી પ્રાથમિક શાળાના રસ્તા પર ગંદુ પાણી ભરાઈ રહે છે અને રોગચાળાનું જોખમ ઊભું થયું છે.',
    hi: 'हमारे वार्ड/मोहल्ले में मुख्य नाली दो सप्ताह से बह रही है, जिससे प्राथमिक विद्यालय मार्ग पर गंदा पानी जमा हो रहा है।',
  },
  'gauchar-encroachment': {
    en: 'Private fencing and unauthorized masonry plinth construction have appeared on the notified village Gauchar (grazing commons), obstructing traditional cattle access paths.',
    gu: 'ગામની સૂચિત ગૌચર (ચરાણ) જમીન પર ગેરકાયદે વાડ અને પાકું બાંધકામ કરવામાં આવી રહ્યું છે, જેનાથી પશુઓ માટેનો પરંપરાગત રસ્તો બંધ થઈ ગયો છે.',
    hi: 'गाँव की अधिसूचित गोचर भूमि पर अवैध बाड़ और पक्का निर्माण किया जा रहा है, जिससे मवेशियों का रास्ता बाधित हो गया है।',
  },
  'waste-open-burning': {
    en: 'Mixed municipal garbage, plastic packaging, and rubber scrap are being set on fire repeatedly in the open plot adjacent to residential homes, releasing acrid smoke every evening.',
    gu: 'રહેણાંક મકાનોને અડીને આવેલા ખુલ્લા પ્લોટમાં દરરોજ સાંજે કચરો, પ્લાસ્ટિક અને રબરનો ભંગાર ખુલ્લામાં સળગાવવામાં આવે છે, જેનાથી ઝેરી ધુમાડો ઘરોમાં ફેલાય છે.',
    hi: 'आवासीय घरों से सटे खुले प्लॉट में प्रतिदिन शाम को कचरा, प्लास्टिक और रबर जलाया जाता है, जिससे तीखा धुआँ घरों में फैल रहा है।',
  },
};

const DESCRIPTION_PLACEHOLDER = {
  en: '[Describe the exact incident, location, and impact here]',
  gu: '[અહીં ઘટના, સ્થળ અને અસરની વિગત લખો]',
};

export function getSampleDescription(issueCategoryId: string, lang: LetterLanguage | 'gu' | 'en' | 'hi'): string {
  const entry = SAMPLE_DESCRIPTIONS[issueCategoryId] ?? SAMPLE_DESCRIPTIONS['industrial-pollution'];
  if (lang === 'gu') return entry.gu;
  if (lang === 'hi') return entry.hi;
  return entry.en;
}

/** Letters and digits only, so punctuation, spacing and capitals never count as an edit. */
const substance = (text: string) => text.normalize('NFC').toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');

/** A real edit changes at least this many characters of the example. */
const MIN_SAMPLE_EDIT = 10;

/** Edit distance, given up as soon as it is certain to reach `limit`. */
function isCloserThan(a: string, b: string, limit: number): boolean {
  if (Math.abs(a.length - b.length) >= limit) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (next[j] < best) best = next[j];
    }
    if (best >= limit) return false;
    row = next;
  }
  return row[b.length] < limit;
}

const SAMPLE_SUBSTANCE = Object.values(SAMPLE_DESCRIPTIONS).flatMap((e) => [e.en, e.gu, e.hi].map(substance));

/** True while the description is still a "Fill Realistic Example" text, whichever issue it came from. */
export function isUneditedSample(description: string): boolean {
  const text = substance(description);
  return SAMPLE_SUBSTANCE.some((sample) => isCloserThan(text, sample, MIN_SAMPLE_EDIT));
}

/** Evidence is ticked in the screen language; each letter section quotes it in its own. */
function evidenceFor(selected: string[], issue: IssueCategoryRecord, lang: 'gu' | 'en'): string[] {
  return selected.map((item) => issue.evidenceChecklist.find((e) => e.gu === item || e.en === item || e.hi === item)?.[lang] ?? item);
}

function getSuggestedEscalationDays(issue: IssueCategoryRecord): number {
  // Blueprint section 04 gives the Gram Panchayat 30 days on encroachment.
  if (issue.id === 'gauchar-encroachment') return 30;
  const level1 = issue.tiers[0];
  if (level1?.isUrgent) {
    return 7;
  }
  return 15;
}

function formatReadableDate(isoDate: string): string {
  const trimmed = isoDate.trim();
  // A cleared date stays a blank to fill in; today's date would be asserted as fact.
  return trimmed || '____-__-__';
}

function buildEnglishSection(
  values: ComplaintFormValues,
  district: DistrictRecord,
  authority: AuthorityRecord,
  issue: IssueCategoryRecord
) {
  const taluka = district.talukas.find((t) => t.id === values.talukaId);
  const locationLine = [
    values.villageOrLandmark.trim() || 'Concerned Site',
    taluka?.name.en,
    district.name.en,
    'Gujarat',
  ]
    .filter(Boolean)
    .join(', ');

  const dateLine = formatReadableDate(values.incidentDate);
  const actsList = citedActs(issue.acts, values.includeEpaSec19Notice).join('; ');
  const subject = `Formal Environmental & Civic Representation: ${issue.title.en} at ${values.villageOrLandmark.trim() || district.name.en}`;

  const toLines = [
    'To,',
    authority.designation.en,
    authority.officeName,
    ...(authority.address ? [authority.address] : []),
  ];
  if (authority.emails.length > 0) {
    toLines.push(`Email: ${authority.emails.join(', ')}`);
  }

  const ccLines = [
    'Copy to (for information & oversight):',
    `1. District Collectorate, ${district.name.en} (${district.hq} HQ)`,
    '2. Member Secretary, Gujarat Pollution Control Board, Gandhinagar',
    '3. Legal & Advocacy Desk, Paryavaran Mitra, Ahmedabad (paryavaranmitra@yahoo.com)',
  ];

  const evidenceLines =
    values.selectedEvidence.length > 0
      ? evidenceFor(values.selectedEvidence, issue, 'en').map((item, idx) => `   ${idx + 1}. ${item}`)
      : ['   1. Site photographs / factual notes (to be attached)'];

  const applicantLines = values.isAnonymous
    ? [
        'Applicant Details:',
        'Submitted in Public Interest — Concerned Citizen / Anonymous Representation',
        '(Personal identity withheld under safety / retaliation precaution where permitted.)',
      ]
    : [
        'Applicant Details:',
        `Name: ${values.applicantName.trim() || '[Applicant Name]'}`,
        `Contact (Phone / Email): ${values.applicantContact.trim() || '[Mobile / Email]'}`,
        `Location: ${locationLine}`,
      ];

  const statutoryParagraph = values.includeEpaSec19Notice
    ? [
        '',
        'INTENDED 60-DAY NOTICE — SECTION 19, ENVIRONMENT (PROTECTION) ACT, 1986:',
        'If no lawful action is taken, I intend to give the sixty (60) days notice under Section 19(b) in Form IV (Rule 11, Environment (Protection) Rules, 1986), by registered post acknowledgement due, to the State Pollution Control Board, the Government of Gujarat (Secretary in charge of environment) and the Ministry of Environment (Secretary to the Government of India), before moving the competent court.',
      ].join('\n')
    : '';

  const bodyLines = [
    `Date: ${localToday()}`,
    ...(values.priorRefNo.trim()
      ? [`Prior Reference / Inward No.: ${values.priorRefNo.trim()}`]
      : []),
    '',
    `Subject: ${subject}`,
    '',
    'Respected Sir / Madam,',
    '',
    '1. FACTS OF THE INCIDENT:',
    `Location: ${locationLine}${values.surveyOrPlotNo.trim() ? ` (Survey / Plot No.: ${values.surveyOrPlotNo.trim()})` : ''}`,
    `Incident Date: ${dateLine}${values.incidentTimeOrPattern.trim() ? ` | Time / Pattern: ${values.incidentTimeOrPattern.trim()}` : ''}`,
    '',
    values.description.trim() || DESCRIPTION_PLACEHOLDER.en,
    '',
    `2. APPLICABLE LEGAL FRAMEWORK:`,
    `The above facts attract statutory obligations under: ${actsList}.`,
    '',
    '3. ANNEXURES / ENCLOSURES:',
    ...evidenceLines,
    '',
    '4. RELIEF / ACTION REQUESTED:',
    `   a) Conduct an immediate site inspection / panchnama of the location cited above.`,
    `   b) Take lawful corrective and preventive action against the responsible party / defect under ${issue.acts[0]}.`,
    `   c) Communicate the written Action Taken Report (ATR) and inward reference number within ${getSuggestedEscalationDays(issue)} days.`,
    statutoryParagraph,
    '',
    'Thanking you,',
    '',
    ...applicantLines,
  ];

  const inwardBoxText = [
    'OFFICE ACKNOWLEDGEMENT / INWARD STAMP BOX',
    'Inward / Receipt No.: ______________________   Date: ____ / ____ / 20____',
    'Receiving Office & Clerk Signature: ____________________________________',
  ].join('\n');

  return {
    subject,
    toBlock: toLines.join('\n'),
    ccBlock: ccLines.join('\n'),
    bodyText: bodyLines.join('\n'),
    inwardBoxText,
  };
}

function buildGujaratiSection(
  values: ComplaintFormValues,
  district: DistrictRecord,
  authority: AuthorityRecord,
  issue: IssueCategoryRecord
) {
  const taluka = district.talukas.find((t) => t.id === values.talukaId);
  const locationLine = [
    values.villageOrLandmark.trim() || 'સંબંધિત સ્થળ',
    taluka?.name.gu,
    district.name.gu,
    'ગુજરાત',
  ]
    .filter(Boolean)
    .join(', ');

  const dateLine = formatReadableDate(values.incidentDate);
  const actsList = citedActs(issue.actsGu ?? issue.acts, values.includeEpaSec19Notice).join('; ');
  const subject = `પર્યાવરણ અને નાગરિક ફરિયાદ રજૂઆત: ${issue.title.gu} — ${values.villageOrLandmark.trim() || district.name.gu}`;

  const toLines = [
    'પ્રતિ,',
    authority.designation.gu, // names the office; officeName is English only
    ...(authority.address ? [authority.address] : []),
  ];
  if (authority.emails.length > 0) {
    toLines.push(`ઈમેલ: ${authority.emails.join(', ')}`);
  }

  const ccLines = [
    'નકલ રવાના (જાણ અને દેખરેખ અર્થે):',
    `૧. માનનીય જિલ્લા કલેક્ટરશ્રી, ${district.name.gu}`,
    '૨. સભ્ય સચિવશ્રી, ગુજરાત પ્રદૂષણ નિયંત્રણ બોર્ડ, ગાંધીનગર',
    '૩. કાનૂની માર્ગદર્શન ડેસ્ક, પર્યાવરણ મિત્ર, અમદાવાદ (paryavaranmitra@yahoo.com)',
  ];

  const evidenceLines =
    values.selectedEvidence.length > 0
      ? evidenceFor(values.selectedEvidence, issue, 'gu').map((item, idx) => `   ${idx + 1}. ${item}`)
      : ['   ૧. સ્થળના ફોટોગ્રાફ / હકીકતની નોંધ (બિડેલ / રજૂ કરવાની)'];

  const applicantLines = values.isAnonymous
    ? [
        'અરજદારની વિગત:',
        'જાહેર હિતમાં રજૂઆત — જાગૃત નાગરિક / અનામી અરજી',
        '(સલામતી અને નિયમો મુજબ અંગત ઓળખ જાહેર કરવામાં આવી નથી.)',
      ]
    : [
        'અરજદારની વિગત:',
        `નામ: ${values.applicantName.trim() || '[અરજદારનું નામ]'}`,
        `સંપર્ક (મોબાઇલ / ઈમેલ): ${values.applicantContact.trim() || '[મોબાઇલ / ઈમેલ]'}`,
        `સરનામું / સ્થળ: ${locationLine}`,
      ];

  const statutoryParagraph = values.includeEpaSec19Notice
    ? [
        '',
        '૬૦ દિવસની નોટિસ આપવાનો ઇરાદો — પર્યાવરણ (સંરક્ષણ) અધિનિયમ, ૧૯૮૬ની કલમ ૧૯:',
        'જો કાયદેસર કાર્યવાહી નહીં થાય, તો સક્ષમ અદાલતમાં જતા પહેલાં કલમ ૧૯(b) હેઠળ ૬૦ દિવસની નોટિસ ફોર્મ IV માં (પર્યાવરણ (સંરક્ષણ) નિયમો, ૧૯૮૬નો નિયમ ૧૧) રજિસ્ટર્ડ પોસ્ટ એ.ડી.થી રાજ્ય પ્રદૂષણ નિયંત્રણ બોર્ડ, ગુજરાત સરકાર (પર્યાવરણ વિભાગના સચિવ) અને કેન્દ્રીય પર્યાવરણ મંત્રાલય (ભારત સરકારના સચિવ) ને આપવાનો મારો ઇરાદો છે.',
      ].join('\n')
    : '';

  const bodyLines = [
    `તારીખ: ${localToday()}`,
    ...(values.priorRefNo.trim()
      ? [`સંદર્ભ / અગાઉનો ઇનવર્ડ નંબર: ${values.priorRefNo.trim()}`]
      : []),
    '',
    `વિષય: ${subject}`,
    '',
    'માનનીય સાહેબશ્રી / બહેનશ્રી,',
    '',
    '૧. હકીકત:',
    `સ્થળ: ${locationLine}${values.surveyOrPlotNo.trim() ? ` (સર્વે / પ્લોટ નંબર: ${values.surveyOrPlotNo.trim()})` : ''}`,
    `ઘટનાની તારીખ: ${dateLine}${values.incidentTimeOrPattern.trim() ? ` | સમય / આવર્તન: ${values.incidentTimeOrPattern.trim()}` : ''}`,
    '',
    values.description.trim() || DESCRIPTION_PLACEHOLDER.gu,
    '',
    '૨. લાગુ પડતા કાયદા અને નિયમો:',
    `ઉપરોક્ત હકીકત નીચેના કાયદાઓ હેઠળ કાર્યવાહીને પાત્ર છે: ${actsList}.`,
    '',
    '૩. બિડાણ (પુરાવાની યાદી):',
    ...evidenceLines,
    '',
    '૪. માંગણી:',
    '   (અ) ઉપરોક્ત સ્થળની તાત્કાલિક સ્થળ તપાસ અને પંચનામું કરવામાં આવે.',
    `   (બ) ${(issue.actsGu ?? issue.acts)[0]} મુજબ જવાબદાર એકમ/ખામી સામે તાત્કાલિક કાયદેસર કાર્યવાહી કરવામાં આવે.`,
    `   (ક) લેવાયેલા પગલાંનો લેખિત અહેવાલ (ATR) અને ઇનવર્ડ નંબર ${getSuggestedEscalationDays(issue)} દિવસમાં આપવામાં આવે.`,
    statutoryParagraph,
    '',
    'સહકાર બદલ આભાર,',
    '',
    ...applicantLines,
  ];

  const inwardBoxText = [
    'પહોંચ / ઇનવર્ડ નંબર બોક્સ (કચેરીના ઉપયોગ માટે)',
    'ઇનવર્ડ / પહોંચ નં.: ________________________   તારીખ: ____ / ____ / ૨૦____',
    'સ્વીકારનાર કચેરી અને કર્મચારીની સહી / સિક્કો: ____________________________',
  ].join('\n');

  return {
    subject,
    toBlock: toLines.join('\n'),
    ccBlock: ccLines.join('\n'),
    bodyText: bodyLines.join('\n'),
    inwardBoxText,
  };
}

/**
 * Pure bilingual complaint letter generator supporting Gujarati ('gu'),
 * English ('en'), and stacked Bilingual ('bilingual') formal representations.
 */
export function generateComplaintLetter(
  values: ComplaintFormValues,
  district: DistrictRecord,
  authority: AuthorityRecord,
  issue: IssueCategoryRecord
): GeneratedComplaintLetter {
  values = {
    ...values,
    includeEpaSec19Notice:
      values.includeEpaSec19Notice && canAddEpaSec19Notice(issue.id, authority.department, values.isAnonymous),
  };
  const suggestedEscalationDays = getSuggestedEscalationDays(issue);
  const legalActsCited = values.includeEpaSec19Notice
    ? [...citedActs(issue.acts), 'EPA 1986 Section 19 (60-Day Notice)']
    : citedActs(issue.acts);

  if (values.letterLanguage === 'gu') {
    const gu = buildGujaratiSection(values, district, authority, issue);
    return {
      ...gu,
      fullPlainText: [gu.toBlock, '', gu.bodyText, '', gu.ccBlock, '', gu.inwardBoxText].join('\n'),
      legalActsCited,
      suggestedEscalationDays,
    };
  }

  if (values.letterLanguage === 'en') {
    const en = buildEnglishSection(values, district, authority, issue);
    return {
      ...en,
      fullPlainText: [en.toBlock, '', en.bodyText, '', en.ccBlock, '', en.inwardBoxText].join('\n'),
      legalActsCited,
      suggestedEscalationDays,
    };
  }

  // Bilingual stacked Gujarati + English representation
  const gu = buildGujaratiSection(values, district, authority, issue);
  const en = buildEnglishSection(values, district, authority, issue);
  const separator = '────────────────────────────────────────';
  const subject = `${gu.subject} | ${en.subject}`;
  const toBlock = `${gu.toBlock}\n\n${en.toBlock}`;
  const ccBlock = `${gu.ccBlock}\n\n${en.ccBlock}`;
  const bodyText = `${gu.bodyText}\n\n${separator}\n\n${en.bodyText}`;
  const inwardBoxText = `${gu.inwardBoxText}\n\n${en.inwardBoxText}`;

  return {
    subject,
    toBlock,
    ccBlock,
    bodyText,
    inwardBoxText,
    fullPlainText: [toBlock, '', bodyText, '', ccBlock, '', inwardBoxText].join('\n'),
    legalActsCited,
    suggestedEscalationDays,
  };
}

/** Longer links are dropped or cut by some phone mail apps. */
export const MAILTO_LIMIT = 1900;

const PASTE_NOTE =
  // True whether or not the copy worked: the page itself reports a blocked clipboard.
  'Please paste the full letter here.\n\nકૃપા કરીને પૂરી અરજી અહીં પેસ્ટ કરો.';

/** Cuts text without leaving half an emoji behind, which would make encoding throw. */
export function clipText(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max).replace(/[\uD800-\uDBFF]$/, '');
}

export function safeEncode(text: string): string {
  return encodeURIComponent(
    text.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (m) => (m.length === 2 ? m : '\uFFFD'))
  );
}

/**
 * A mailto: link that stays within what phone mail apps accept. A letter that does not fit is
 * never cut: `needsPaste` tells the caller to copy it, and the body asks the citizen to paste.
 */
export function buildMailto(
  authority: AuthorityRecord,
  letter: GeneratedComplaintLetter,
  overrideEmail?: string
): { url: string; needsPaste: boolean } {
  const email = (overrideEmail ?? authority.emails[0] ?? '').trim();
  let subject = letter.subject;
  // Gujarati takes nine characters a letter once encoded.
  while (safeEncode(subject).length > 600) subject = clipText(subject, subject.length - 4);
  const head = `mailto:${email}?subject=${safeEncode(subject)}&body=`;
  const full = head + safeEncode(letter.fullPlainText);
  return full.length <= MAILTO_LIMIT
    ? { url: full, needsPaste: false }
    : { url: head + safeEncode(PASTE_NOTE), needsPaste: true };
}

export function buildMailtoUrl(
  authority: AuthorityRecord,
  letter: GeneratedComplaintLetter,
  overrideEmail?: string
): string {
  return buildMailto(authority, letter, overrideEmail).url;
}

/**
 * Builds a concise WhatsApp share URL (general or targeted to a phone number).
 */
export function buildWhatsAppShareUrl(
  letter: GeneratedComplaintLetter,
  targetPhone?: string
): string {
  const summaryLines = [
    `*${clipText(letter.subject, 160)}*`,
    '',
    clipText(letter.bodyText, 1100).trimEnd(),
    '',
    '— Prepared via Paryavaran Mitra · Gujarat Civic Bridge',
  ];
  const encodedText = safeEncode(summaryLines.join('\n'));
  const cleanDigits = targetPhone?.replace(/[^\d]/g, '');
  if (cleanDigits) {
    return `https://wa.me/${cleanDigits}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}
