import type { IssueCategoryRecord } from '../types/app';

/**
 * Seven core Gujarat environmental & civic issue categories with trilingual copy,
 * statutory references, 3-tier escalation ladders, evidence checklists, and anonymity guidance.
 */
export const ISSUE_CATEGORIES: IssueCategoryRecord[] = [
  {
    id: 'industrial-pollution',
    iconKey: 'factory',
    title: {
      en: 'Industrial Air, Water & Hazardous Waste',
      gu: 'ઔદ્યોગિક હવા, પાણી અને જોખમી કચરો',
      hi: 'औद्योगिक वायु, जल और ख़तरनाक कचरा',
    },
    shortDesc: {
      en: 'Chemical smoke, untreated effluent discharge, foul odour, or illegal hazardous dumping.',
      gu: 'કેમિકલ ધુમાડો, ગંદુ પાણી નદી-નાળામાં છોડવું, તીવ્ર દુર્ગંધ અથવા જોખમી કચરો.',
      hi: 'रासायनिक धुआँ, अनुपचारित अपशिष्ट जल, दुर्गंध या अवैध ख़तरनाक कचरा डंपिंग।',
    },
    acts: [
      'Water Act 1974 S.33A',
      'Air Act 1981 S.31A',
      'EPA 1986 S.19 (60-day notice)',
    ],
    evidenceChecklist: [
      {
        en: 'Clear photos or 15-sec video showing smoke plume, stack color, or liquid discharge pipe',
        gu: 'ધુમાડો, ચીમનીનો રંગ અથવા ગંદા પાણીની પાઇપ દેખાય તેવા ફોટા/વીડિયો',
        hi: 'धुएँ का गुबार, चिमनी का रंग या अपशिष्ट निकासी पाइप के स्पष्ट फ़ोटो/वीडियो',
      },
      {
        en: 'Date, exact time (especially night discharges), and wind direction / odour notes',
        gu: 'તારીખ, ચોક્કસ સમય (ખાસ કરીને રાત્રે) અને દુર્ગંધ/પવનની દિશાની નોંધ',
        hi: 'तारीख़, सटीक समय (विशेषकर रात्रि में) और दुर्गंध/हवा की दिशा का विवरण',
      },
      {
        en: 'Nearest landmark, GIDC plot number (if visible), and affected farms or borewells',
        gu: 'નજીકની ઓળખ, GIDC પ્લોટ નંબર (દેખાય તો) અને અસરગ્રસ્ત ખેતરો કે બોરવેલની વિગત',
        hi: 'निकटतम स्थल, GIDC प्लॉट नंबर (यदि दिखे) और प्रभावित खेतों/बोरवेल का उल्लेख',
      },
    ],
    anonymityAdvice: {
      en: 'GPCB Regional Office and Head Office accept anonymous factual complaints with photo/location proof. Never trespass inside factory premises or confront security staff directly.',
      gu: 'GPCB પ્રાદેશિક અને મુખ્ય કચેરી પુરાવા સાથેના અનામી લેખિત આવેદનો સ્વીકારે છે. ફેક્ટરીની અંદર પ્રવેશશો નહીં અને સુરક્ષાકર્મીઓ સાથે સીધો વિવાદ ટાળો.',
      hi: 'GPCB क्षेत्रीय एवं मुख्यालय प्रमाण सहित अनाम शिकायत स्वीकार करते हैं। फ़ैक्ट्री परिसर में प्रवेश न करें और सीधे विवाद से बचें।',
    },
    tiers: [
      {
        level: 1,
        label: {
          en: 'Immediate Field Inspection & Stop-Discharge',
          gu: 'તાત્કાલિક સ્થળ તપાસ અને રોકથામ',
          hi: 'तत्काल स्थल निरीक्षण और रोकथाम',
        },
        waitBadge: { en: '24–72 hrs', gu: '૨૪–૭૨ કલાક', hi: '24–72 घंटे' },
        isUrgent: true,
        departmentKeys: ['gpcb-ro', 'police'],
        actionGuidance: {
          en: 'Send timestamped photos and exact site coordinates to your GPCB Regional Office; dial 112 if acute toxic fumes pose an immediate health risk.',
          gu: 'સમય અને સ્થળ સાથેના ફોટા GPCB પ્રાદેશિક કચેરીને મોકલો; તાત્કાલિક શ્વાસની તકલીફ જેવી જોખમી સ્થિતિમાં 112 ડાયલ કરો.',
          hi: 'समय व स्थान सहित फ़ोटो GPCB क्षेत्रीय कार्यालय को भेजें; गंभीर स्वास्थ्य ख़तरे की स्थिति में 112 डायल करें।',
        },
      },
      {
        level: 2,
        label: {
          en: 'District Magistrate & Executive Oversight',
          gu: 'જિલ્લા કલેક્ટર અને પ્રાંત અધિકારીની દેખરેખ',
          hi: 'ज़िला कलेक्टर एवं प्रशासनिक समीक्षा',
        },
        waitBadge: { en: '7–15 days', gu: '૭–૧૫ દિવસ', hi: '7–15 दिन' },
        departmentKeys: ['collector', 'sdm', 'mamlatdar'],
        actionGuidance: {
          en: 'Escalate with GPCB inward reference if discharge continues; request joint inspection under public nuisance powers.',
          gu: 'પ્રદૂષણ ચાલુ રહે તો GPCB આવક નંબર સાથે કલેક્ટર/પ્રાંત અધિકારીને સંયુક્ત તપાસ માટે અરજી કરો.',
          hi: 'प्रदूषण जारी रहने पर GPCB आवक संख्या सहित कलेक्टर/SDM से संयुक्त निरीक्षण की माँग करें।',
        },
      },
      {
        level: 3,
        label: {
          en: 'State Board, Tribunal & Legal Support',
          gu: 'રાજ્ય બોર્ડ, ટ્રિબ્યુનલ અને કાનૂની સહાય',
          hi: 'राज्य बोर्ड, अधिकरण एवं कानूनी सहायता',
        },
        waitBadge: { en: '15–60 days', gu: '૧૫–૬૦ દિવસ', hi: '15–60 दिन' },
        departmentKeys: ['gpcb-ho', 'swagat', 'ngt', 'ngo'],
        actionGuidance: {
          en: 'File to GPCB HQ (Member Secretary), raise in monthly SWAGAT, consult Paryavaran Mitra before issuing a 60-day EPA S.19 notice or NGT filing.',
          gu: 'GPCB મુખ્ય કચેરી, માસિક સ્વાગત અને 60 દિવસની EPA S.19 નોટિસ કે NGT કાર્યવાહી પહેલા પર્યાવરણ મિત્રનો સંપર્ક કરો.',
          hi: 'GPCB मुख्यालय, मासिक स्वागत में शिकायत दर्ज करें और 60-दिन की EPA S.19 नोटिस या NGT आवेदन से पूर्व पर्यावरण मित्र से सलाह लें।',
        },
      },
    ],
  },

  {
    id: 'water-body-damage',
    iconKey: 'waves',
    title: {
      en: 'River, Pond & Check Dam Pollution / Encroachment',
      gu: 'નદી, તળાવ અને ચેકડેમ પ્રદૂષણ / અતિક્રમણ',
      hi: 'नदी, तालाब और चेकडैम प्रदूषण / अतिक्रमण',
    },
    shortDesc: {
      en: 'Sewage inflow, chemical dumping, silt filling, or illegal construction on lakes and streams.',
      gu: 'નદી-તળાવમાં ગટર કે કેમિકલનું પાણી, માટી ભરીને દબાણ અથવા ગેરકાયદે બાંધકામ.',
      hi: 'नदी-तालाब में सीवेज/रसायन, मिट्टी भराव या अवैध निर्माण।',
    },
    acts: ['Water Act 1974 S.24', 'GLRC 1879 S.61 & S.202', 'Gujarat Panchayats Act S.105'],
    evidenceChecklist: [
      {
        en: 'Wide-angle photos capturing waterline color, dead fish, sewage inlet, or debris dumping',
        gu: 'પાણીનો રંગ, મૃત માછલીઓ, ગટરનું નાળું અથવા કચરાના ઢગલા દેખાય તેવા ફોટા',
        hi: 'पानी का रंग, मृत मछलियाँ, सीवेज निकासी या मलबे के व्यापक फ़ोटो',
      },
      {
        en: 'Survey number or village pond name from revenue record (7/12 or village map if available)',
        gu: 'ગામના તળાવનું નામ અથવા સર્વે નંબર (7/12 કે નકશા મુજબ ઉપલબ્ધ હોય તો)',
        hi: 'गाँव के तालाब का नाम या सर्वे नंबर (यदि उपलब्ध हो)',
      },
      {
        en: 'Note of nearby farms, cattle, or drinking water wells relying on the water body',
        gu: 'તે જળસ્ત્રોત પર આધારિત ખેતરો, પશુધન કે પીવાના પાણીના કૂવાઓની વિગત',
        hi: 'उस जलस्रोत पर निर्भर खेतों, मवेशियों या पेयजल स्रोतों का विवरण',
      },
    ],
    anonymityAdvice: {
      en: 'Pollution reports to GPCB may be filed anonymously. Formal land-encroachment removal applications under GLRC work strongest when signed by multiple villagers or the Gram Sabha.',
      gu: 'પ્રદૂષણની ફરિયાદ GPCBને અનામી મોકલી શકાય છે. તળાવ દબાણ હટાવવાની GLRC અરજી ગ્રામસભા કે અનેક ગ્રામજનોની સહીથી વધુ મજબૂત બને છે.',
      hi: 'प्रदूषण शिकायत GPCB को अनाम भेजी जा सकती है। तालाब अतिक्रमण हटाने का आवेदन ग्राम सभा या अनेक ग्रामीणों के हस्ताक्षर से अधिक प्रभावी होता है।',
    },
    tiers: [
      {
        level: 1,
        label: {
          en: 'Local Revenue, Civic & Pollution Action',
          gu: 'સ્થાનિક મહેસૂલ, પાલિકા અને પ્રદૂષણ તપાસ',
          hi: 'स्थानीय राजस्व, निकाय और प्रदूषण जाँच',
        },
        waitBadge: { en: '2–7 days', gu: '૨–૭ દિવસ', hi: '2–7 दिन' },
        isUrgent: true,
        departmentKeys: ['mamlatdar', 'municipal', 'gpcb-ro'],
        actionGuidance: {
          en: 'Report sewage/dumping to AMC 155303 (urban) or Mamlatdar/Talati (rural) and chemical contamination to GPCB Regional Office.',
          gu: 'શહેરી વિસ્તારમાં AMC 155303, ગ્રામ્યમાં મામલતદાર અને કેમિકલ પ્રદૂષણ માટે GPCB પ્રાદેશિક કચેરીને જાણ કરો.',
          hi: 'शहरी क्षेत्र में AMC 155303, ग्रामीण में मामलातदार तथा रासायनिक प्रदूषण हेतु GPCB क्षेत्रीय कार्यालय में दर्ज कराएँ।',
        },
      },
      {
        level: 2,
        label: {
          en: 'District Collector & DDO Escalation',
          gu: 'જિલ્લા કલેક્ટર અને DDO સ્તરે રજૂઆત',
          hi: 'ज़िला कलेक्टर एवं DDO को अपील',
        },
        waitBadge: { en: '15 days', gu: '૧૫ દિવસ', hi: '15 दिन' },
        departmentKeys: ['collector', 'ddo'],
        actionGuidance: {
          en: 'Request measurement, demarcation, and removal of encroachment under GLRC 1879 S.61 & S.202.',
          gu: 'GLRC 1879 કલમ 61 અને 202 મુજબ માપણી અને દબાણ હટાવવા માટે લેખિત રજૂઆત કરો.',
          hi: 'GLRC 1879 धारा 61 व 202 के अंतर्गत सीमांकन एवं अतिक्रमण हटाने की माँग करें।',
        },
      },
      {
        level: 3,
        label: {
          en: 'State Water Protection & Legal Forum',
          gu: 'રાજ્ય સ્તરની દેખરેખ અને કાનૂની ફોરમ',
          hi: 'राज्य स्तरीय निगरानी एवं कानूनी मंच',
        },
        waitBadge: { en: '30–60 days', gu: '૩૦–૬૦ દિવસ', hi: '30–60 दिन' },
        departmentKeys: ['gpcb-ho', 'swagat', 'ngt', 'ngo'],
        actionGuidance: {
          en: 'Escalate persistent lake encroachment or river poisoning via SWAGAT, GPCB HQ, NGT Western Bench, or Paryavaran Mitra.',
          gu: 'લાંબા સમયથી ચાલતા અતિક્રમણ કે નદી પ્રદૂષણ માટે સ્વાગત, GPCB મુખ્ય કચેરી, NGT અથવા પર્યાવરણ મિત્રનો સંપર્ક કરો.',
          hi: 'स्थायी अतिक्रमण या नदी प्रदूषण को स्वागत, GPCB मुख्यालय, NGT या पर्यावरण मित्र के माध्यम से उठाएँ।',
        },
      },
    ],
  },

  {
    id: 'noise-pollution',
    iconKey: 'volume',
    title: {
      en: 'Noise Pollution: DJs, Loudspeakers & Industrial',
      gu: 'ધ્વનિ પ્રદૂષણ: DJ, લાઉડસ્પીકર અને ઔદ્યોગિક અવાજ',
      hi: 'ध्वनि प्रदूषण: DJ, लाउडस्पीकर एवं औद्योगिक शोर',
    },
    shortDesc: {
      en: 'Late-night DJs (10 PM–6 AM), loudspeakers near hospitals/schools, or factory noise.',
      gu: 'રાત્રે 10 થી સવારે 6 દરમિયાન DJ, હોસ્પિટલ/શાળા પાસે લાઉડસ્પીકર અથવા કારખાનાનો અવાજ.',
      hi: 'रात 10 से सुबह 6 बजे तक DJ, अस्पताल/स्कूल के पास लाउडस्पीकर या फ़ैक्ट्री शोर।',
    },
    acts: [
      'Noise Rules 2000 (10 PM–6 AM ban)',
      '100m Silence Zone Rule',
      'Gujarat Police Act S.36',
    ],
    evidenceChecklist: [
      {
        en: 'Exact date, start/end time, and approximate distance from nearest school, hospital, or court',
        gu: 'ચોક્કસ તારીખ, સમય અને નજીકની શાળા, હોસ્પિટલ કે કોર્ટથી અંદાજિત અંતર',
        hi: 'सटीक तिथि, समय और निकटतम स्कूल/अस्पताल/कोर्ट से दूरी',
      },
      {
        en: 'Short video clip with audible sound level and visible location/event reference',
        gu: 'અવાજ સ્પષ્ટ સંભળાય તેવી ટૂંકી વીડિયો ક્લિપ અને સ્થળની ઓળખ',
        hi: 'स्पष्ट ध्वनि सहित संक्षिप्त वीडियो क्लिप और स्थान का संदर्भ',
      },
      {
        en: 'Call reference number from Dial 112 dispatch for written follow-up',
        gu: 'ડાયલ 112 પર કરેલી ફરિયાદનો રેફરન્સ નંબર સાચવો',
        hi: 'डायल 112 शिकायत की संदर्भ संख्या सहेजें',
      },
    ],
    anonymityAdvice: {
      en: 'Dial 112 allows immediate distress calls without revealing your name to the event organizer. Ask the control room only for the call incident number.',
      gu: 'ડાયલ 112 દ્વારા તમારું નામ જાહેર કર્યા વગર તાત્કાલિક મદદ મેળવી શકાય છે. કંટ્રોલ રૂમમાંથી ફરિયાદ નંબર અચૂક નોંધી લો.',
      hi: 'डायल 112 पर आयोजक को आपकी पहचान बताए बिना तत्काल सहायता मिल सकती है। केवल घटना संख्या नोट कर लें।',
    },
    tiers: [
      {
        level: 1,
        label: {
          en: 'Immediate Live Enforcement',
          gu: 'તાત્કાલિક પોલીસ કાર્યવાહી',
          hi: 'तत्काल पुलिस कार्रवाई',
        },
        waitBadge: { en: '0–2 hrs', gu: '૦–૨ કલાક', hi: '0–2 घंटे' },
        isUrgent: true,
        departmentKeys: ['police', 'noise-police'],
        actionGuidance: {
          en: 'Call Dial 112 immediately for active 10 PM–6 AM violations; in Ahmedabad also notify the ACP Noise Nodal Officer.',
          gu: 'રાત્રે 10 થી સવારે 6ના ભંગ માટે તરત 112 પર ફોન કરો; અમદાવાદમાં ACP ધ્વનિ નોડલ અધિકારીને જાણ કરો.',
          hi: 'रात 10–सुबह 6 उल्लंघन पर तुरंत 112 पर कॉल करें; अहमदाबाद में ACP ध्वनि नोडल अधिकारी को सूचित करें।',
        },
      },
      {
        level: 2,
        label: {
          en: 'District Police & Technical Measurement',
          gu: 'જિલ્લા પોલીસ અને ડેસિબલ તપાસ',
          hi: 'ज़िला पुलिस एवं तकनीकी जाँच',
        },
        waitBadge: { en: '3–7 days', gu: '૩–૭ દિવસ', hi: '3–7 दिन' },
        departmentKeys: ['sp-police', 'gpcb-ro', 'collector'],
        actionGuidance: {
          en: 'For recurring industrial or venue noise, submit a written request to SP/Collector and GPCB RO for decibel monitoring.',
          gu: 'વારંવાર થતા ઔદ્યોગિક કે સ્થાયી અવાજ માટે SP/કલેક્ટર અને GPCBને ડેસિબલ માપણી માટે લેખિત અરજી કરો.',
          hi: 'बार-बार होने वाले औद्योगिक शोर के लिए SP/कलेक्टर व GPCB से डेसिबल जाँच की लिखित माँग करें।',
        },
      },
      {
        level: 3,
        label: {
          en: 'State Grievance & Legal Escalation',
          gu: 'રાજ્ય સ્તરની ફરિયાદ અને સહાય',
          hi: 'राज्य स्तरीय शिकायत और सहायता',
        },
        waitBadge: { en: '15–30 days', gu: '૧૫–૩૦ દિવસ', hi: '15–30 दिन' },
        departmentKeys: ['swagat', 'gpcb-ho', 'ngo'],
        actionGuidance: {
          en: 'Attach past 112 call logs and submit via SWAGAT Online or seek guidance from Paryavaran Mitra.',
          gu: 'અગાઉના 112 કોલ લોગ જોડીને સ્વાગત ઓનલાઇનમાં રજૂઆત કરો અથવા પર્યાવરણ મિત્રની સલાહ લો.',
          hi: 'पिछले 112 कॉल विवरण के साथ स्वागत ऑनलाइन पर आवेदन दें या पर्यावरण मित्र से सहायता लें।',
        },
      },
    ],
  },

  {
    id: 'tree-forest-wildlife',
    iconKey: 'trees',
    title: {
      en: 'Illegal Tree Cutting, Forest & Wildlife Distress',
      gu: 'ગેરકાયદે વૃક્ષછેદન, જંગલ અને વન્યજીવ સંકટ',
      hi: 'अवैध वृक्ष कटाई, वन एवं वन्यजीव संकट',
    },
    shortDesc: {
      en: 'Unpermitted tree felling, forest clearing, poaching, or injured wild animals.',
      gu: 'મંજૂરી વિના વૃક્ષો કાપવા, જંગલની જમીન સાફ કરવી, શિકાર અથવા ઘાયલ વન્યજીવ.',
      hi: 'बिना अनुमति पेड़ काटना, वन क्षेत्र सफ़ाई, शिकार या घायल वन्यजीव।',
    },
    acts: [
      'Saurashtra Felling of Trees Act 1951',
      'Forest Helpline 1926',
      'Wildlife Protection Act 1972',
    ],
    evidenceChecklist: [
      {
        en: 'Photos of felled trunks, fresh stumps, cutting tools, or injured animal from a safe distance',
        gu: 'કપાયેલા થડ, તાજા ઠૂંઠા કે ઘાયલ વન્યજીવના સુરક્ષિત અંતરથી લીધેલા ફોટા',
        hi: 'कटे तने, ताज़े ठूँठ या घायल वन्यजीव के सुरक्षित दूरी से लिए फ़ोटो',
      },
      {
        en: 'Number of trees, approximate species/name, and vehicle registration if transporting timber',
        gu: 'વૃક્ષોની સંખ્યા, પ્રજાતિનું નામ અને લાકડું લઈ જતા વાહનનો નંબર (દેખાય તો)',
        hi: 'पेड़ों की संख्या, अनुमानित प्रजाति और लकड़ी ले जाने वाले वाहन का नंबर',
      },
      {
        en: 'Exact GPS pin, road milestone, or nearby village name for rapid ranger dispatch',
        gu: 'રેન્જર ઝડપથી પહોંચી શકે તે માટે ચોક્કસ સ્થળ, રોડ કે નજીકના ગામનું નામ',
        hi: 'रेंजर की त्वरित पहुँच हेतु सटीक लोकेशन, मार्ग या निकटतम गाँव का नाम',
      },
    ],
    anonymityAdvice: {
      en: 'Gujarat Forest Helpline 1926 and WhatsApp +91 8320002000 accept confidential tips on illegal felling and poaching. Keep a safe distance from wildlife and timber gangs.',
      gu: 'ગુજરાત વન હેલ્પલાઇન 1926 અને વોટ્સએપ +91 8320002000 પર ગુપ્ત માહિતી આપી શકાય છે. વન્યજીવ અને ગેરકાયદે કટાઈ કરનારાઓથી સુરક્ષિત અંતર જાળવો.',
      hi: 'गुजरात वन हेल्पलाइन 1926 एवं व्हाट्सएप +91 8320002000 पर गोपनीय सूचना दी जा सकती है। वन्यजीवों से सुरक्षित दूरी रखें।',
    },
    tiers: [
      {
        level: 1,
        label: {
          en: 'Immediate Forest & Ranger Response',
          gu: 'તાત્કાલિક વન વિભાગ અને રેન્જર સહાય',
          hi: 'तत्काल वन विभाग और रेंजर सहायता',
        },
        waitBadge: { en: '0–24 hrs', gu: '૦–૨૪ કલાક', hi: '0–24 घंटे' },
        isUrgent: true,
        departmentKeys: ['forest', 'police'],
        actionGuidance: {
          en: 'Call 1926 or send GPS + photo to Forest WhatsApp +91 8320002000; call 112 if active timber loading or threat occurs.',
          gu: '1926 પર ફોન કરો અથવા +91 8320002000 પર ફોટો/લોકેશન મોકલો; તાત્કાલિક જોખમમાં 112 ડાયલ કરો.',
          hi: '1926 पर कॉल करें या +91 8320002000 पर फ़ोटो/लोकेशन भेजें; तात्कालिक ख़तरे में 112 डायल करें।',
        },
      },
      {
        level: 2,
        label: {
          en: 'Mamlatdar & Collector Verification',
          gu: 'મામલતદાર અને કલેક્ટર ચકાસણી',
          hi: 'मामलातदार एवं कलेक्टर सत्यापन',
        },
        waitBadge: { en: '7–15 days', gu: '૭–૧૫ દિવસ', hi: '7–15 दिन' },
        departmentKeys: ['mamlatdar', 'collector', 'municipal'],
        actionGuidance: {
          en: 'Verify tree-cutting permission on revenue/urban land with Mamlatdar or AMC Garden Department (urban areas).',
          gu: 'મહેસૂલી/શહેરી જમીન પર વૃક્ષ કાપવાની મંજૂરી અંગે મામલતદાર કે પાલિકામાં લેખિત ચકાસણી કરો.',
          hi: 'राजस्व या शहरी भूमि पर कटाई अनुमति की पुष्टि हेतु मामलातदार अथवा नगर निकाय से लिखित जानकारी लें।',
        },
      },
      {
        level: 3,
        label: {
          en: 'Central, Tribunal & Legal Follow-Up',
          gu: 'કેન્દ્રીય અને કાનૂની ફોલો-અપ',
          hi: 'केंद्रीय एवं कानूनी फॉलो-अप',
        },
        waitBadge: { en: '15–45 days', gu: '૧૫–૪૫ દિવસ', hi: '15–45 दिन' },
        departmentKeys: ['swagat', 'cpgrams', 'ngt', 'ngo'],
        actionGuidance: {
          en: 'For large-scale canopy loss or sanctuary encroachment, escalate to SWAGAT, CPGRAMS, NGT, or Paryavaran Mitra.',
          gu: 'મોટા પાયે વનનાશ કે અભયારણ્ય દબાણ માટે સ્વાગત, CPGRAMS, NGT અથવા પર્યાવરણ મિત્રનો સંપર્ક કરો.',
          hi: 'बड़े पैमाने पर वन क्षति या अभयारण्य अतिक्रमण को स्वागत, CPGRAMS, NGT या पर्यावरण मित्र के समक्ष उठाएँ।',
        },
      },
    ],
  },

  {
    id: 'village-civic-infra',
    iconKey: 'landmark',
    title: {
      en: 'Village Roads, Drainage, Streetlights & Sanitation',
      gu: 'ગામના રસ્તા, ગટર, સ્ટ્રીટલાઇટ અને સફાઈ',
      hi: 'गाँव की सड़कें, नाली, स्ट्रीटलाइट और सफ़ाई',
    },
    shortDesc: {
      en: 'Overflowing drains, broken rural roads, dark streets, or uncollected civic waste.',
      gu: 'ઉભરાતી ગટરો, તૂટેલા રસ્તા, બંધ સ્ટ્રીટલાઇટ અથવા ગામ/વોર્ડમાં નિયમિત સફાઈનો અભાવ.',
      hi: 'बहती नालियाँ, टूटी सड़कें, बंद स्ट्रीटलाइट या सफ़ाई का अभाव।',
    },
    acts: [
      'Gujarat Panchayats Act 1993 Schedule 1',
      'AMC CCRS 155303 (Urban)',
      'RTI Act 2005 S.7(1) (30-day reply)',
    ],
    evidenceChecklist: [
      {
        en: 'Photos showing broken culvert, stagnant sewage, or non-working streetlight pole number',
        gu: 'તૂટેલા રસ્તા, ભરાયેલા પાણી અથવા બંધ સ્ટ્રીટલાઇટ પોલ નંબરના ફોટા',
        hi: 'टूटी सड़क, जमा नाली पानी या बंद स्ट्रीटलाइट पोल संख्या के फ़ोटो',
      },
      {
        en: 'Street/ward name, faliya name, and duration since the issue began',
        gu: 'ફળિયું/વોર્ડનું નામ અને સમસ્યા કેટલા સમયથી ચાલે છે તેની નોંધ',
        hi: 'वार्ड/मोहल्ले का नाम और समस्या कितने समय से बनी हुई है',
      },
      {
        en: 'Previous complaint/ticket ID (e.g., AMC 155303 or Panchayat inward stamp)',
        gu: 'અગાઉની ફરિયાદનો ટિકિટ નંબર કે પંચાયત આવક નંબર',
        hi: 'पिछली शिकायत संख्या या पंचायत आवक मुहर',
      },
    ],
    anonymityAdvice: {
      en: 'Urban AMC 155303 allows low-friction tracking by phone. Rural work-order delays can be politely audited via Gram Sabha minutes or a simple ₹10 RTI application under S.7(1).',
      gu: 'શહેરી AMC 155303 પર સીધી ફરિયાદ નોંધાય છે. ગ્રામ્ય વિકાસ કામોમાં વિલંબ અંગે ગ્રામસભામાં પ્રશ્ન પૂછી શકાય અથવા ₹10ની સાદી RTI કરી શકાય.',
      hi: 'शहरी AMC 155303 पर सीधी शिकायत दर्ज होती है। ग्रामीण कार्यों में देरी पर ग्राम सभा या ₹10 के सरल RTI आवेदन का उपयोग करें।',
    },
    tiers: [
      {
        level: 1,
        label: {
          en: 'Local Civic Desk / Taluka Office',
          gu: 'સ્થાનિક નાગરિક કેન્દ્ર / તાલુકા કચેરી',
          hi: 'स्थानीय नागरिक केंद्र / तालुका कार्यालय',
        },
        waitBadge: { en: '3–7 days', gu: '૩–૭ દિવસ', hi: '3–7 दिन' },
        departmentKeys: ['municipal', 'mamlatdar'],
        actionGuidance: {
          en: 'Use AMC CCRS 155303 (Ahmedabad urban) or submit written application to Gram Panchayat / Taluka office with dated receipt.',
          gu: 'અમદાવાદ શહેરમાં 155303 પર નોંધો અથવા ગ્રામ પંચાયત/તાલુકા કચેરીમાં તારીખ સાથે આવક રસીદ મેળવો.',
          hi: 'अहमदाबाद शहर में 155303 पर दर्ज करें या ग्राम पंचायत/तालुका कार्यालय से दिनांकित आवक रसीद लें।',
        },
      },
      {
        level: 2,
        label: {
          en: 'District Development Officer & Collector',
          gu: 'જિલ્લા વિકાસ અધિકારી (DDO) અને કલેક્ટર',
          hi: 'ज़िला विकास अधिकारी (DDO) एवं कलेक्टर',
        },
        waitBadge: { en: '15–30 days', gu: '૧૫–૩૦ દિવસ', hi: '15–30 दिन' },
        departmentKeys: ['ddo', 'collector'],
        actionGuidance: {
          en: 'If unresolved after 7–15 days, escalate with ticket/receipt copy to DDO (rural panchayat works) or Collectorate.',
          gu: '7–15 દિવસમાં કામ ન થાય તો રસીદની નકલ સાથે DDO (ગ્રામ્ય કામો માટે) અથવા કલેક્ટર કચેરીમાં અરજી કરો.',
          hi: '7–15 दिन में समाधान न होने पर रसीद प्रति के साथ DDO या कलेक्ट्रेट में आवेदन दें।',
        },
      },
      {
        level: 3,
        label: {
          en: 'SWAGAT & Central Escalation',
          gu: 'સ્વાગત અને કેન્દ્રીય ફરિયાદ પોર્ટલ',
          hi: 'स्वागत एवं केंद्रीय शिकायत पोर्टल',
        },
        waitBadge: { en: '30 days', gu: '૩૦ દિવસ', hi: '30 दिन' },
        departmentKeys: ['swagat', 'cpgrams'],
        actionGuidance: {
          en: 'File online at SWAGAT (1st–10th monthly for district/taluka) or CPGRAMS for federally funded rural schemes.',
          gu: 'દર મહિનાની 1–10 તારીખે સ્વાગત ઓનલાઇનમાં અરજી કરો; કેન્દ્રીય યોજનાઓ માટે CPGRAMSનો ઉપયોગ કરો.',
          hi: 'माह की 1–10 तारीख़ को स्वागत ऑनलाइन में आवेदन करें; केंद्रीय योजनाओं हेतु CPGRAMS का उपयोग करें।',
        },
      },
    ],
  },

  {
    id: 'gauchar-encroachment',
    iconKey: 'sprout',
    title: {
      en: 'Gauchar (Grazing) & Public Land Encroachment',
      gu: 'ગૌચર અને જાહેર જમીન પર અતિક્રમણ',
      hi: 'गोचर एवं सार्वजनिक भूमि अतिक्रमण',
    },
    shortDesc: {
      en: 'Fencing, farming, illegal mining, or private construction on village grazing commons.',
      gu: 'ગામના ગૌચર કે જાહેર જમીન પર વાડ, ખેતી, ગેરકાયદે ખનન અથવા ખાનગી બાંધકામ.',
      hi: 'गाँव की गोचर भूमि पर बाड़, खेती, अवैध खनन या निजी निर्माण।',
    },
    acts: [
      'Panchayats Act S.105(8) (90-day TDO suo motu)',
      'GLRC 1879 S.61 & S.202',
    ],
    evidenceChecklist: [
      {
        en: 'Survey number of Gauchar land from village 7/12 / 8-A / Form 6 revenue extract',
        gu: '7/12, 8-A અથવા હક્કપત્રક મુજબ ગૌચર જમીનનો સર્વે નંબર',
        hi: 'राजस्व रिकॉर्ड (7/12 / 8-A) के अनुसार गोचर भूमि का सर्वे नंबर',
      },
      {
        en: 'Date-stamped photos of fencing, plinth, shed, or excavation on public commons',
        gu: 'વાડ, પાકું બાંધકામ, શેડ અથવા ખોદકામના તારીખ સાથેના ફોટા',
        hi: 'बाड़, निर्माण, शेड या खुदाई के दिनांकित फ़ोटो',
      },
      {
        en: 'Copy of any prior Gram Panchayat resolution or villager petition',
        gu: 'અગાઉ ગ્રામ પંચાયતમાં કરેલી અરજી કે ઠરાવની નકલ (હોય તો)',
        hi: 'पूर्व ग्राम पंचायत प्रस्ताव या ग्रामीण आवेदन की प्रति (यदि हो)',
      },
    ],
    anonymityAdvice: {
      en: 'Land-encroachment disputes can be sensitive at the village level. File collectively through multiple families or request guidance from Paryavaran Mitra before submitting individual names.',
      gu: 'જમીન દબાણના પ્રશ્નો ગામ સ્તરે સંવેદનશીલ હોઈ શકે છે. વ્યક્તિગત નામ આપવાને બદલે સામૂહિક અરજી કરો અથવા પહેલા પર્યાવરણ મિત્રનું માર્ગદર્શન લો.',
      hi: 'भूमि अतिक्रमण मामले स्थानीय स्तर पर संवेदनशील हो सकते हैं। सामूहिक आवेदन करें या पहले पर्यावरण मित्र से मार्गदर्शन लें।',
    },
    tiers: [
      {
        level: 1,
        label: {
          en: 'Taluka Revenue & Gram Panchayat Notice',
          gu: 'તાલુકા મહેસૂલ અને પંચાયત નોટિસ',
          hi: 'तालुका राजस्व एवं पंचायत नोटिस',
        },
        waitBadge: { en: '7–15 days', gu: '૭–૧૫ દિવસ', hi: '7–15 दिन' },
        departmentKeys: ['mamlatdar', 'sdm'],
        actionGuidance: {
          en: 'Request site panchnama and notice to encroachers citing Panchayats Act S.105 and GLRC S.61.',
          gu: 'પંચાયત અધિનિયમ કલમ 105 અને GLRC કલમ 61 મુજબ પંચનામું અને નોટિસ માટે અરજી કરો.',
          hi: 'पंचायत अधिनियम धारा 105 व GLRC धारा 61 के अंतर्गत पंचनामा और नोटिस हेतु आवेदन दें।',
        },
      },
      {
        level: 2,
        label: {
          en: '90-Day TDO/DDO & Collector Escalation',
          gu: '90 દિવસ બાદ DDO અને કલેક્ટર કાર્યવાહી',
          hi: '90 दिन बाद DDO एवं कलेक्टर कार्रवाई',
        },
        waitBadge: { en: '30–90 days', gu: '૩૦–૯૦ દિવસ', hi: '30–90 दिन' },
        departmentKeys: ['ddo', 'collector'],
        actionGuidance: {
          en: 'If Panchayat fails to act within 90 days, invoke S.105(8) suo motu trigger via DDO and request eviction order from Collector.',
          gu: '90 દિવસમાં પંચાયત પગલાં ન લે તો DDO સમક્ષ કલમ 105(8) મુજબ સુઓ-મોટો કાર્યવાહી અને કલેક્ટર પાસે દબાણ હટાવવાનો હુકમ માંગો.',
          hi: '90 दिन में कार्रवाई न होने पर DDO से धारा 105(8) के तहत स्वतः संज्ञान और कलेक्टर से निष्कासन आदेश की माँग करें।',
        },
      },
      {
        level: 3,
        label: {
          en: 'SWAGAT & Civic Legal Support',
          gu: 'સ્વાગત અને કાનૂની માર્ગદર્શન',
          hi: 'स्वागत एवं कानूनी मार्गदर्शन',
        },
        waitBadge: { en: '30–60 days', gu: '૩૦–૬૦ દિવસ', hi: '30–60 दिन' },
        departmentKeys: ['swagat', 'ngo'],
        actionGuidance: {
          en: 'Bring survey extracts and inward receipts to SWAGAT or consult Paryavaran Mitra for public-interest advocacy.',
          gu: 'સર્વે નંબર અને આવક રસીદ સાથે સ્વાગતમાં રજૂઆત કરો અથવા પર્યાવરણ મિત્રનો સંપર્ક કરો.',
          hi: 'सर्वे रिकॉर्ड और आवक रसीद के साथ स्वागत में आवेदन करें या पर्यावरण मित्र से परामर्श लें।',
        },
      },
    ],
  },

  {
    id: 'waste-open-burning',
    iconKey: 'flame',
    title: {
      en: 'Open Burning, Solid Waste & Plastic Dumping',
      gu: 'ખુલ્લામાં કચરો સળગાવવો અને પ્લાસ્ટિક ડમ્પિંગ',
      hi: 'खुले में कचरा जलाना एवं प्लास्टिक डंपिंग',
    },
    shortDesc: {
      en: 'Burning garbage, tyres, or crop/plastic waste near homes, roadsides, or open plots.',
      gu: 'રહેણાંક વિસ્તાર, રસ્તા કે ખુલ્લા પ્લોટમાં કચરો, ટાયર અથવા પ્લાસ્ટિક સળગાવવું.',
      hi: 'आवासीय क्षेत्रों, सड़कों या खुले प्लॉट में कचरा, टायर अथवा प्लास्टिक जलाना।',
    },
    acts: [
      'SWM Rules 2016',
      'NGT Open-Burning Ban (₹5,000 / ₹25,000 fines)',
      'Single-Use Plastic Ban 2022',
    ],
    evidenceChecklist: [
      {
        en: 'Photo or short video showing active flames/smoke and identifiable nearby landmark',
        gu: 'સળગતા કચરા/ધુમાડા અને આસપાસની ઓળખ દેખાય તેવા ફોટા અથવા વીડિયો',
        hi: 'जलते कचरे/धुएँ और निकटतम पहचान के साथ फ़ोटो/वीडियो',
      },
      {
        en: 'Exact location, time, and whether burning happens regularly at the same spot',
        gu: 'ચોક્કસ સ્થળ, સમય અને ત્યાં નિયમિત કચરો સળગાવાય છે કે નહીં તેની નોંધ',
        hi: 'सटीक स्थान, समय और क्या वहाँ नियमित रूप से कचरा जलाया जाता है',
      },
      {
        en: 'Type of material burned (household garbage, industrial plastic, rubber tyres, e-waste)',
        gu: 'કચરાનો પ્રકાર (ઘરેલું કચરો, પ્લાસ્ટિક, રબર ટાયર કે ઈ-વેસ્ટ)',
        hi: 'कचरे का प्रकार (घरेलू, प्लास्टिक, रबर टायर या ई-वेस्ट)',
      },
    ],
    anonymityAdvice: {
      en: 'Civic apps/helplines like AMC 155303 and GPCB accept waste-burning photos without disclosing your identity to dumpers. Call 112 if flames threaten nearby homes or power lines.',
      gu: 'AMC 155303 અને GPCB તમારી ઓળખ જાહેર કર્યા વગર કચરો સળગાવવાની ફરિયાદ સ્વીકારે છે. આગ ઘર કે વીજલાઇન નજીક હોય તો 112 પર ફોન કરો.',
      hi: 'AMC 155303 और GPCB बिना आपकी पहचान बताए शिकायत लेते हैं। यदि आग घरों या बिजली लाइनों के पास हो तो 112 डायल करें।',
    },
    tiers: [
      {
        level: 1,
        label: {
          en: 'Immediate Fire-Safety & Civic Fine',
          gu: 'તાત્કાલિક અગ્નિસુરક્ષા અને દંડ કાર્યવાહી',
          hi: 'तत्काल अग्नि सुरक्षा एवं जुर्माना कार्रवाई',
        },
        waitBadge: { en: '0–24 hrs', gu: '૦–૨૪ કલાક', hi: '0–24 घंटे' },
        isUrgent: true,
        departmentKeys: ['municipal', 'gpcb-ro', 'police'],
        actionGuidance: {
          en: 'Report active burning to AMC 155303 (urban) or local Mamlatdar/GPCB RO; cite NGT ₹5,000 / ₹25,000 fine order. Call 112 if fire spreads.',
          gu: 'શહેરમાં AMC 155303 અથવા સ્થાનિક મામલતદાર/GPCBને જાણ કરો; NGTના ₹5,000/₹25,000 દંડનો ઉલ્લેખ કરો. આગ વધે તો 112 કરો.',
          hi: 'शहरी क्षेत्र में AMC 155303 या स्थानीय मामलातदार/GPCB को सूचित करें; NGT जुर्माना आदेश का उल्लेख करें। आग फैलने पर 112 डायल करें।',
        },
      },
      {
        level: 2,
        label: {
          en: 'District Administration Escalation',
          gu: 'જિલ્લા વહીવટીતંત્રને રજૂઆત',
          hi: 'ज़िला प्रशासन को अपील',
        },
        waitBadge: { en: '7–15 days', gu: '૭–૧૫ દિવસ', hi: '7–15 दिन' },
        departmentKeys: ['collector', 'ddo'],
        actionGuidance: {
          en: 'Escalate recurring dumping grounds or unsegregated waste hotspots to Collector / DDO with dated photos.',
          gu: 'નિયમિત કચરો સળગતા કે ઠાલવતા સ્થળો માટે તારીખ સાથેના ફોટા જોડી કલેક્ટર/DDOને રજૂઆત કરો.',
          hi: 'नियमित डंपिंग व जलाने वाले स्थलों की दिनांकित फ़ोटो सहित कलेक्टर/DDO में शिकायत करें।',
        },
      },
      {
        level: 3,
        label: {
          en: 'State Pollution Board & NGT',
          gu: 'રાજ્ય પ્રદૂષણ બોર્ડ અને NGT',
          hi: 'राज्य प्रदूषण बोर्ड एवं NGT',
        },
        waitBadge: { en: '15–45 days', gu: '૧૫–૪૫ દિવસ', hi: '15–45 दिन' },
        departmentKeys: ['gpcb-ho', 'swagat', 'ngt', 'ngo'],
        actionGuidance: {
          en: 'For bulk plastic/tyre burning or illegal municipal dump sites, file with GPCB HQ, SWAGAT, NGT, or seek Paryavaran Mitra support.',
          gu: 'મોટા પાયે પ્લાસ્ટિક/ટાયર સળગાવવા અંગે GPCB મુખ્ય કચેરી, સ્વાગત, NGT અથવા પર્યાવરણ મિત્રનો સંપર્ક કરો.',
          hi: 'बड़े पैमाने पर प्लास्टिक/टायर जलाने पर GPCB मुख्यालय, स्वागत, NGT या पर्यावरण मित्र से संपर्क करें।',
        },
      },
    ],
  },
];
