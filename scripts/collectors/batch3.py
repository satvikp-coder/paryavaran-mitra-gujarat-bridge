"""Batch 3: the last 14 Saurashtra and South Gujarat districts. Run: python -I batch3.py <repo>

Safe to re-run: each district file is rebuilt from the official pages.
"""
import os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import run  # noqa: E402

GIR = 'https://girsomnath.gujarat.gov.in/showpage.aspx?contentid='

# district: (district site, District Panchayat host, name en, gu, hi)
DISTRICTS = {
    'gj-amreli': ('amreli', 'amreli', 'Amreli', 'અમરેલી', 'अमरेली'),
    'gj-bhavnagar': ('bhavnagar', 'bhavnagar', 'Bhavnagar', 'ભાવનગર', 'भावनगर'),
    'gj-botad': ('botad', 'botad', 'Botad', 'બોટાદ', 'बोटाद'),
    'gj-devbhoomi-dwarka': ('devbhumidwarka', 'devbhumidwarka', 'Devbhoomi Dwarka', 'દેવભૂમિ દ્વારકા', 'देवभूमि द्वारका'),
    'gj-gir-somnath': ('girsomnath.gujarat.gov.in', 'girsomnath', 'Gir Somnath', 'ગીર સોમનાથ', 'गीर सोमनाथ'),
    'gj-jamnagar': ('jamnagar', 'jamnagar', 'Jamnagar', 'જામનગર', 'जामनगर'),
    'gj-junagadh': ('junagadh', 'junagadh', 'Junagadh', 'જૂનાગઢ', 'जूनागढ़'),
    'gj-morbi': ('morbi', 'morbi', 'Morbi', 'મોરબી', 'मोरबी'),
    'gj-porbandar': ('porbandar', 'porbandar', 'Porbandar', 'પોરબંદર', 'पोरबंदर'),
    'gj-surendranagar': ('surendranagar', 'surendranagar', 'Surendranagar', 'સુરેન્દ્રનગર', 'सुरेंद्रनगर'),
    'gj-dang': ('dangs', 'dang', 'Dang', 'ડાંગ', 'डांग'),
    'gj-navsari': ('navsari', 'navsari', 'Navsari', 'નવસારી', 'नवसारी'),
    'gj-tapi': ('tapi', 'tapi', 'Tapi', 'તાપી', 'तापी'),
    'gj-valsad': ('valsad', 'valsad', 'Valsad', 'વલસાડ', 'वलसाड'),
}

# Talukas as "Name|ગુજરાતી|District Panchayat path|other spellings". A trailing * marks a city taluka.
TALUKAS = {
    'gj-amreli': ['Amreli City*|અમરેલી શહેર||', 'Amreli|અમરેલી|Amreli|', 'Babra|બાબરા|Babara|babara', 'Bagasara|બગસરા|Bagasara|', 'Dhari|ધારી|Dhari|',
                  'Jafrabad|જાફરાબાદ|Jafrabad|', 'Khambha|ખાંભા|Khambha|', 'Kunkavav Vadia|કુંકાવાવ વડીયા|KunkaVaav|vadiya,kunkavav,vadia', 'Lathi|લાઠી|Lathi|',
                  'Liliya|લીલીયા|leeliya|lilia', 'Rajula|રાજુલા|Rajula|', 'Savarkundla|સાવરકુંડલા|Savarkundla|'],
    'gj-bhavnagar': ['Bhavnagar City*|ભાવનગર શહેર||bhavnagarcity', 'Bhavnagar|ભાવનગર|Bhavnagar|bhavnagarrural,bhavnagar(rural)', 'Gariadhar|ગારિયાધાર|Gariyadhar|gariyadhar',
                     'Ghogha|ઘોઘા|Ghogha|', 'Jesar|જેસર|Jeshar|', 'Mahuva|મહુવા|Mahuva|', 'Palitana|પાલીતાણા|Palitana|', 'Sihor|સિહોર|Sihor|', 'Talaja|તળાજા|Talaja|',
                     'Umrala|ઉમરાળા|Umarana|umarala,umarla', 'Vallabhipur|વલ્લભીપુર|Vallbhipur|'],
    'gj-botad': ['Botad City*|બોટાદ શહેર||botadcity', 'Botad|બોટાદ|Botad|', 'Gadhada|ગઢડા|Gadhada|', 'Ranpur|રાણપુર|Ranpur|', 'Barwala|બરવાળા|Barvala|barvala'],
    'gj-devbhoomi-dwarka': ['Khambhalia|ખંભાળિયા|Khambhaliya|khambhaliya', 'Bhanvad|ભાણવડ|Bhanvad|', 'Dwarka|દ્વારકા|Dwarka|', 'Kalyanpur|કલ્યાણપુર|Kalyanpur|'],
    'gj-gir-somnath': ['Veraval|વેરાવળ|Veraval|', 'Talala|તાલાલા|Talala|', 'Sutrapada|સુત્રાપાડા|Sutrapada|', 'Kodinar|કોડીનાર|Kodinar|', 'Una|ઉના|Una|', 'Gir Gadhada|ગીર ગઢડા|GirGadhada|'],
    'gj-jamnagar': ['Jamnagar City*|જામનગર શહેર||jamnagarcity', 'Jamnagar|જામનગર|Jamnagar|jamnagarrural', 'Kalavad|કાલાવડ|Kalavad|', 'Dhrol|ધ્રોલ|Dhrol|', 'Jodiya|જોડિયા|Jodiya|',
                    'Lalpur|લાલપુર|Lalpur|', 'Jamjodhpur|જામજોધપુર|JamJodhpur|'],
    'gj-junagadh': ['Junagadh City*|જૂનાગઢ શહેર||junagadhcity', 'Junagadh|જૂનાગઢ|Junagadh|junagadhrural', 'Vanthali|વંથલી|Vanthali|', 'Keshod|કેશોદ|Keshod|', 'Manavadar|માણાવદર|Manavadar|',
                    'Mendarda|મેંદરડા|Mendarada|', 'Visavadar|વિસાવદર|Visavadar|', 'Mangrol|માંગરોળ|Mangrol|', 'Maliya Hatina|માળીયા હાટીના|MaliyaHatina|', 'Bhesan|ભેંસાણ|Bhensan|'],
    'gj-morbi': ['Morbi|મોરબી|Morbi|', 'Wankaner|વાંકાનેર|Vankaner|', 'Halvad|હળવદ|Halvad|', 'Tankara|ટંકારા|Tankara|', 'Maliya Miyana|માળીયા મિયાણા|MaliyaMiyana|maliya,maliyamiyana'],
    'gj-porbandar': ['Porbandar|પોરબંદર|Porbandar|', 'Ranavav|રાણાવાવ|Ranavav|', 'Kutiyana|કુતિયાણા|Kutiyana|'],
    'gj-surendranagar': ['Wadhwan|વઢવાણ|Vadhavan|', 'Limbdi|લીંબડી|Limbdi|', 'Chotila|ચોટીલા|Chotilla|', 'Chuda|ચુડા|Chuda|', 'Dhrangadhra|ધ્રાંગધ્રા|Dhanghadhra|', 'Lakhtar|લખતર|Lakhter|',
                         'Muli|મૂળી|Muli|', 'Sayla|સાયલા|Sailla|', 'Thangadh|થાનગઢ|Thangadh|', 'Dasada|દસાડા|Dasda|patdi,dasada(patdi),patdi(dasada)'],
    'gj-dang': ['Ahwa|આહવા|Aahva|', 'Waghai|વઘઈ|Vaghai|', 'Subir|સુબીર|Subir|'],
    'gj-navsari': ['Navsari City*|નવસારી શહેર||navsaricity', 'Navsari|નવસારી|Navsari|navsarirural', 'Jalalpore|જલાલપોર|Jalalpor|', 'Gandevi|ગણદેવી|Ganadevi|',
                   'Chikhli|ચીખલી|Chikhali|', 'Vansda|વાંસદા|Vansda|vansada', 'Khergam|ખેરગામ|Khergam|kher'],
    'gj-tapi': ['Vyara|વ્યારા|Vyara|', 'Valod|વાલોડ|Valod|', 'Songadh|સોનગઢ|Sonagadh|', 'Uchchhal|ઉચ્છલ|Uchchhal|', 'Nizar|નિઝર|Nizar|nizar(i/c)', 'Dolvan|ડોલવણ|Dolvan|',
                'Kukarmunda|કુકરમુંડા|Kukarmunda|', 'Ukai|ઉકાઈ||'],
    'gj-valsad': ['Valsad City*|વલસાડ શહેર||valsadcity', 'Valsad|વલસાડ|Valsad|', 'Vapi City*|વાપી શહેર||vapicity', 'Vapi|વાપી|Vapi|', 'Pardi|પારડી|Pardi|', 'Umbergaon|ઉમરગામ|Umargam|umargam',
                  'Dharampur|ધરમપુર|Dhrampur|', 'Kaprada|કપરાડા|Kaparada|', 'Nanapondha|નાનાપોંઢા||'],
}

# GPCB regional offices that sit inside these districts: mailbox key, district, id, office town en/gu/hi, taluka.
RO = [
    ('bhav', 'gj-bhavnagar', 'bhv-gpcb-ro', 'Bhavnagar', 'ભાવનગર', 'भावनगर', None),
    ('jamn', 'gj-jamnagar', 'jam-gpcb-ro', 'Jamnagar', 'જામનગર', 'जामनगर', None),
    ('juna', 'gj-junagadh', 'jun-gpcb-ro', 'Junagadh', 'જૂનાગઢ', 'जूनागढ़', None),
    ('morb', 'gj-morbi', 'mor-gpcb-ro', 'Morbi', 'મોરબી', 'मोरबी', None),
    ('porb', 'gj-porbandar', 'por-gpcb-ro', 'Porbandar', 'પોરબંદર', 'पोरबंदर', None),
    ('sure', 'gj-surendranagar', 'snr-gpcb-ro', 'Surendranagar (Wadhwan)', 'સુરેન્દ્રનગર (વઢવાણ)', 'सुरेंद्रनगर (वढवाण)', None),
    ('navs', 'gj-navsari', 'nav-gpcb-ro', 'Navsari', 'નવસારી', 'नवसारी', None),
    ('vapi', 'gj-valsad', 'val-gpcb-ro-vapi', 'Vapi', 'વાપી', 'वापी', None),
    ('sari', 'gj-valsad', 'val-gpcb-ro-sarigam', 'Sarigam', 'સરીગામ', 'सरीगाम', None),
]

# The Gir Somnath collectorate publishes its directory outside the usual path.
PAGES = {'gj-gir-somnath': {'who': GIR + '63'}}


def villages(C, taluka_for):
    """District-site lists: PDFs for five districts, one table per taluka for Botad."""
    def pdfs(d, nic, mode='-layout'):
        url = f'https://{nic}.nic.in/village-panchayat/'
        for i, pdf in enumerate(C.pdf_links(url)):
            yield pdf, C.pdf_text(pdf, f'{nic}-vp{i}', mode).splitlines()

    def add(d, name, pdf, **names):
        t = taluka_for(d, name)
        if t:
            C.add_village(t['id'], pdf, **names)

    # One file per taluka; names are the upper-case column.
    for pdf, lines in pdfs('gj-jamnagar', 'jamnagar'):
        text = '\n'.join(lines)
        name = next((n for n in ['Dhrol', 'Jamjodhpur', 'Jamnagar', 'Jodiya', 'Kalavad', 'Lalpur']
                     if re.search(rf'(?im)^\s*\d+\s+{n}\b', text)), None)
        for line in lines:
            m = re.search(r'(?:^|\s{2,})([A-Z][A-Z .()\-]{2,}?)\s*$', line)
            if name and m:
                add('gj-jamnagar', name, pdf, en=m[1])

    # One file per taluka; the Gujarati column is misaligned in places, so only English is read.
    for pdf, lines in pdfs('gj-navsari', 'navsari'):
        head = ' '.join(lines[:6])
        name = next((n for n in ['Chikhli', 'Gandevi', 'Jalalpore', 'Khergam', 'Navsari', 'Vansda'] if n.lower() in head.lower()), None)
        for line in lines:
            m = re.search(r'(?:^|\s)\d{1,3}\s+([A-Z][A-Za-z .()\-]+?)(?:\s{2,}|\s*$)', line)
            if name and m:
                add('gj-navsari', name, pdf, en=m[1])

    for pdf, lines in pdfs('gj-tapi', 'tapi', '-raw'):
        for line in lines:
            m = re.match(r'\s*\d+\s+TAPI\s+([A-Za-z]+)\s+([A-Z][A-Z .()\-]+?)\s*$', line)
            if m:
                add('gj-tapi', m[1], pdf, en=m[2])

    # The Gujarati column of this file is garbled and offset in places, so only English is read.
    for pdf, lines in pdfs('gj-surendranagar', 'surendranagar', '-raw'):
        for line in lines:
            m = re.match(r'\d+ ([A-Z][a-z]+) ([A-Za-z][A-Za-z0-9 .()\-]*?) ?[\u0A80-\u0AFF]', line)
            if m and not re.search('નગરપાલ', line):
                add('gj-surendranagar', m[1], pdf, en=m[2])

    for pdf, lines in pdfs('gj-morbi', 'morbi', '-raw'):
        text = ' '.join(x.strip() for x in lines)  # long names wrap onto their own line
        for m in re.finditer(r'\b\d{1,3} \d{6} ([A-Za-z][A-Za-z0-9 .()\-]*?) (Halvad|Morbi|Maliya|Tankara|Wankaner) Morbi\b', text):
            add('gj-morbi', m[2], pdf, en=m[1])

    u = 'https://botad.nic.in/village-panchayat/'
    _, page = C.parse(u)
    text = ' ¦ '.join(page.text)
    order = re.findall(r'(Botad|Gadhada|Barwala|Barvala|Ranpur) ¦ Sl\.No', text)
    assert len(order) == len(page.tables) == 4, ('Botad village page layout changed', order)
    for name, table in zip(order, page.tables):
        for row in table:
            for number, village in zip(row[::2], row[1::2]):
                if number.strip().isdigit():
                    add('gj-botad', name, u, en=village)


# Morbi's page gives no phone or email and Bhavnagar's gives none either, so neither is listed.
# Jamnagar's two pages spell its mailbox differently, so no email is taken for it.
MUNI = '/public-utility-category/municipality/'
MUNICIPAL = [
    ('gj-jamnagar', 'jam-jmc', 'JMC', 'Jamnagar', 'જામનગર', 'जामनगर', MUNI, '0288-2550231', None,
     'Jubilee Garden, Lal Bungalow Circle, Jamnagar - 361 001.'),
    ('gj-junagadh', 'jun-jumc', 'JuMC', 'Junagadh', 'જૂનાગઢ', 'जूनागढ़', MUNI, '02852654730', 'municipalcorporationjund@yahoo.co.in', None),
    ('gj-surendranagar', 'snr-snmc', 'SNMC', 'Surendranagar', 'સુરેન્દ્રનગર', 'सुरेंद्रनगर', MUNI, '02752-282858', 'adm-snmc@gujarat.gov.in',
     'Nr. Collector Office, Tower Road, Surendranagar, Gujarat - 363040'),
]

run('batch3', DISTRICTS, TALUKAS, RO, PAGES, villages, MUNICIPAL)
