"""Batch 2: 13 Central, North Gujarat and Kutch districts. Run: python -I batch2.py <repo>

Safe to re-run: each district file is rebuilt from the official pages.
"""
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import run  # noqa: E402

# district: (nic host, District Panchayat host, name en, gu, hi)
DISTRICTS = {
    'gj-anand': ('anand', 'anand', 'Anand', 'આણંદ', 'आणंद'),
    'gj-kheda': ('kheda', 'kheda', 'Kheda', 'ખેડા', 'खेड़ा'),
    'gj-mahisagar': ('mahisagar', 'mahisagar', 'Mahisagar', 'મહીસાગર', 'महीसागर'),
    'gj-dahod': ('dahod', 'dahod', 'Dahod', 'દાહોદ', 'दाहोद'),
    'gj-chhota-udepur': ('chhotaudepur', 'chhotaudepur', 'Chhota Udepur', 'છોટા ઉદેપુર', 'छोटा उदेपुर'),
    'gj-bharuch': ('bharuch', 'bharuch', 'Bharuch', 'ભરૂચ', 'भरूच'),
    'gj-narmada': ('narmada', 'narmada', 'Narmada', 'નર્મદા', 'नर्मदा'),
    'gj-mehsana': ('mahesana', 'mehsana', 'Mehsana', 'મહેસાણા', 'महेसाणा'),
    'gj-patan': ('patan', 'patan', 'Patan', 'પાટણ', 'पाटण'),
    'gj-banaskantha': ('banaskantha', 'banaskantha', 'Banaskantha', 'બનાસકાંઠા', 'बनासकांठा'),
    'gj-sabarkantha': ('sabarkantha', 'sabarkantha', 'Sabarkantha', 'સાબરકાંઠા', 'साबरकांठा'),
    'gj-aravalli': ('arvalli', 'arvalli', 'Aravalli', 'અરવલ્લી', 'अरवल्ली'),
    'gj-kutch': ('kachchh', 'kutch', 'Kutch', 'કચ્છ', 'कच्छ'),
}

# Talukas as "Name|ગુજરાતી|District Panchayat path|other spellings". A trailing * marks a city taluka.
TALUKAS = {
    'gj-anand': ['Anand City*|આણંદ શહેર||anand(city)', 'Anand|આણંદ|Anand|anand(rural)', 'Anklav|આંકલાવ|Aanklav|', 'Borsad|બોરસદ|Borshad|',
                 'Khambhat|ખંભાત|Khambhat|', 'Petlad|પેટલાદ|Petlad|', 'Sojitra|સોજીત્રા|Sojitra|', 'Tarapur|તારાપુર|Tarapur|', 'Umreth|ઉમરેઠ|Umreth|'],
    'gj-kheda': ['Nadiad City*|નડિયાદ શહેર||nadiad(city)', 'Nadiad|નડિયાદ||nadiad(rural)', 'Kheda|ખેડા||', 'Matar|માતર||', 'Mehmdabad|મહેમદાવાદ||mahemdavad,mehmedabad',
                 'Mahudha|મહુધા||', 'Kathlal|કઠલાલ||kathalal', 'Kapadvanj|કપડવંજ||kapadwanj', 'Thasra|ઠાસરા||thasara', 'Galteshwar|ગળતેશ્વર||', 'Vaso|વસો||', 'Fagvel|ફાગવેલ||'],
    'gj-mahisagar': ['Lunawada|લુણાવાડા|Lunawada|', 'Santrampur|સંતરામપુર|Santrampur|', 'Balasinor|બાલાસિનોર|Balasinor|', 'Khanpur|ખાનપુર|Khanpur|',
                     'Kadana|કડાણા|Kadana|', 'Virpur|વીરપુર|Virpur|'],
    'gj-dahod': ['Dahod|દાહોદ|Dahod|', 'Devgadh Baria|દેવગઢ બારિયા|DevgadhBaria|devgadhbaria,devgadbaria', 'Dhanpur|ધાનપુર|Dhanpur|', 'Fatepura|ફતેપુરા|Fatepura|',
                 'Garbada|ગરબાડા|Garbada|', 'Jhalod|ઝાલોદ|Jalod|', 'Limkheda|લીમખેડા|Limkheda|', 'Sanjeli|સંજેલી|Sanjeli|', 'Singvad|સિંગવડ|Singvad|singhvad',
                 'Sukhsar|સુખસર|Sukhsar|', 'Govind Guru Limdi|ગોવિંદ ગુરુ લીમડી|GovindGuruLimdi|'],
    'gj-chhota-udepur': ['Chhota Udepur|છોટા ઉદેપુર|Chhotaudepur|chhotaudepur', 'Bodeli|બોડેલી|Bodeli|', 'Jetpur Pavi|જેતપુર પાવી|Jetpurpavi|', 'Kavant|કવાંટ|Kavant|kawant',
                         'Nasvadi|નસવાડી|Nasvadi|naswadi', 'Sankheda|સંખેડા|Sankheda|', 'Kadval|કદવાલ|Kadval|'],
    'gj-bharuch': ['Bharuch City*|ભરૂચ શહેર||bharuchcity', 'Bharuch|ભરૂચ|Bharuch|', 'Ankleshwar|અંકલેશ્વર|Ankleshver|ankleshvar', 'Amod|આમોદ|Aamod|',
                   'Jambusar|જંબુસર|Jambusar|', 'Jhagadia|ઝઘડીયા|Jagdeeya|', 'Hansot|હાંસોટ|Hansot|', 'Netrang|નેત્રંગ|Netrang|', 'Vagra|વાગરા|Vagara|', 'Valia|વાલીયા|Valiya|'],
    'gj-narmada': ['Nandod|નાંદોદ|Nandod|', 'Garudeshwar|ગરુડેશ્વર|Garudeshwar|', 'Tilakwada|તિલકવાડા|Tilakvada|', 'Dediapada|ડેડીયાપાડા|Dediyapada|dediyapada',
                   'Sagbara|સાગબારા|Sagbara|', 'Chikda|ચિકદા|Chikda|'],
    'gj-mehsana': ['Mehsana|મહેસાણા|Mahesana|mahesana', 'Kadi|કડી|Kadi|', 'Vijapur|વિજાપુર|Vijapur|', 'Visnagar|વિસનગર|Visnagar|', 'Becharaji|બહુચરાજી|Becharaji|',
                   'Unjha|ઊંઝા|unjha|', 'Vadnagar|વડનગર|Vadnagar|', 'Satlasana|સતલાસણા|Satalasana|', 'Jotana|જોટાણા|Jotana|', 'Kheralu|ખેરાલુ|Kheralu|'],
    'gj-patan': ['Patan City*|પાટણ શહેર||patan-city', 'Patan|પાટણ|Patan|', 'Sidhpur|સિદ્ધપુર|Siddhpur|siddhpur', 'Saraswati|સરસ્વતી|Saraswati|', 'Chanasma|ચાણસ્મા|Chanasma|',
                 'Harij|હારીજ|Harij|', 'Sami|સમી|Sami|', 'Shankheshwar|શંખેશ્વર|Shankheshvar|shankhesvar', 'Radhanpur|રાધનપુર|Radhanpur|', 'Santalpur|સાંતલપુર|Santalpur|'],
    # Post-split boundary: the ten talukas on the district's current village list.
    'gj-banaskantha': ['Palanpur|પાલનપુર|Palanpur|palanpur(rural),palanpur(village)', 'Vadgam|વડગામ|vadgam|', 'Deesa|ડીસા|Deesa|deesa(rural),deesa(village),dessa(village)',
                       'Kankrej|કાંકરેજ|Kankrej|', 'Dhanera|ધાનેરા|Dhanera|', 'Dantiwada|દાંતીવાડા|Dantiwada|', 'Amirgadh|અમીરગઢ|Amirgadh|', 'Danta|દાંતા|Danta|',
                       'Hadad|હડાદ||', 'Ogad|ઓગડ||'],
    'gj-sabarkantha': ['Himatnagar|હિંમતનગર|Himatnagar|himmatnagar', 'Idar|ઈડર|Idar|', 'Vadali|વડાલી|Vadali|', 'Prantij|પ્રાંતિજ|Prantij|', 'Talod|તલોદ|Talod|',
                       'Khedbrahma|ખેડબ્રહ્મા|Khedbramha|khedbramha', 'Vijaynagar|વિજયનગર|Vijaynagar|', 'Poshina|પોશીના|Poshina|'],
    'gj-aravalli': ['Modasa|મોડાસા|Modasa|', 'Malpur|માલપુર|Malpur|', 'Meghraj|મેઘરજ|Meghraj|', 'Dhansura|ધનસુરા|Dhansura|', 'Bayad|બાયડ|Bayad|',
                    'Bhiloda|ભિલોડા|Bhiloda|', 'Shamlaji|શામળાજી||', 'Sathamba|સાઠંબા||'],
    'gj-kutch': ['Bhuj City*|ભુજ શહેર||bhujcity', 'Bhuj|ભુજ|Bhuj|bhujrural', 'Abdasa|અબડાસા|Abadasa|abadasa', 'Anjar|અંજાર|Anjar|', 'Bhachau|ભચાઉ|Bhachau|',
                 'Gandhidham|ગાંધીધામ||', 'Lakhpat|લખપત|Lakhapat|lakhapat', 'Mandvi|માંડવી|Mandvi|', 'Mundra|મુન્દ્રા|Mundra|', 'Nakhatrana|નખત્રાણા|Nakhatrana|', 'Rapar|રાપર|Rapar|'],
}


RO = [  # key, district, id, office town en/gu/hi, taluka
    ('anan', 'gj-anand', 'ana-gpcb-ro', 'Anand', 'આણંદ', 'आणंद', None),
    ('nadi', 'gj-kheda', 'khe-gpcb-ro', 'Nadiad', 'નડિયાદ', 'नडियाद', None),
    ('bhar', 'gj-bharuch', 'bha-gpcb-ro', 'Bharuch (Dahej)', 'ભરૂચ (દહેજ)', 'भरूच (दहेज)', None),
    ('ankl', 'gj-bharuch', 'bha-gpcb-ro-ankleshwar', 'Ankleshwar', 'અંકલેશ્વર', 'अंकलेश्वर', 'ankleshwar'),
    ('mehs', 'gj-mehsana', 'meh-gpcb-ro', 'Mehsana', 'મહેસાણા', 'महेसाणा', None),
    ('pala', 'gj-banaskantha', 'ban-gpcb-ro', 'Palanpur', 'પાલનપુર', 'पालनपुर', None),
    ('himm', 'gj-sabarkantha', 'sab-gpcb-ro', 'Himmatnagar', 'હિંમતનગર', 'हिम्मतनगर', None),
    ('kute', 'gj-kutch', 'kut-gpcb-ro-east', 'Kutch East (Gandhidham)', 'કચ્છ પૂર્વ (ગાંધીધામ)', 'कच्छ पूर्व (गांधीधाम)', None),
    ('kutw', 'gj-kutch', 'kut-gpcb-ro-west', 'Kutch West (Bhuj)', 'કચ્છ પશ્ચિમ (ભુજ)', 'कच्छ पश्चिम (भुज)', None),
]

run('batch2', DISTRICTS, TALUKAS, RO)
