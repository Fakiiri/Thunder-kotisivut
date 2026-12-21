# Word-opas ja painoaineiston toimitus

Toteutettu samalla haaralla kuin automaattinen ISBN ja painokansi. Ei vielä julkaistu.

- Julkinen opas: `/oppaat/kirjan-taitto-wordissa`. Opaslistaus ja sivukartta käyttävät nykyistä palvelimelta tulevaa opasluetteloa.
- Kansisuunnittelijan tiedostovalinnan yhteydessä on linkki oppaaseen uuteen välilehteen. Keskeneräinen kansi säilyy auki.
- Opas käsittelee valkoreunaista mustavalkoista tekstisisusta. Reunaan ulottuvat kuvat ja vaativat värikirjat ohjataan erilliseen tarkistukseen. Kannen 5 mm leikkuuvaroja ei lisätä tavalliseen tekstisisukseen.
- Automaattinen ISBN tulee kanteen vasta maksetun tilauksen jälkeen. Opas kertoo erikseen, ettei tämä lisää tunnusta sisuksen julkaisutietoihin. Jos tekijä haluaa ISBN:n sinnekin, tunnus sovitaan ennen lopullisen PDF:n toimittamista.
- Maksetun valmis-PDF-tilauksen omistajaviestissä on kaksi erillistä liitettä: `kansi-5mm-CMYK.pdf` ja `sisus.pdf`. Paino- ja toimitustiedot ovat viestin tekstissä, eivät ZIP:n sisällä. Asiakkaalle ei lähetetä tätä sisäistä painotilausviestiä.
- ZIP säilyy asiakkaan vapaaehtoisena kaikkien tiedostojen latauksena. Sitä ei käytetä omistajaviestin liitteenä.
- Lähettäjä on nykyinen Brevo Transactional API. Ei Gmail-käyttöoikeuksia, agenttia tai uutta palvelua.
- Brevon API-liiteohjeen kokonaisraja on 20 MB. Ennen maksua arvioidaan erillisten liitteiden base64-koko (sisältää 100 kB varauksen kannen viivakoodille) ja estetään yli 17,5 MB:n aineisto. Lopullinen JSON-lähetys rajataan 18 MB:iin. Molemmissa jää tilaa viestin rakenteelle ja siirtokoodaukselle. Liian suuri aineisto ohjataan pienentämään tai tarjouspyyntöön ennen maksua; yksityisiä käsikirjoituksia ei avata julkisiksi latauslinkeiksi.
- Viestit kulkevat nykyisen maksuvarmistetun lähetysjonon kautta. Jonon virhe ei saa muuttua toimituskuittaukseksi.

## Ennen tuotantojulkaisua

Varmista aidossa ympäristössä testimaksu, tietokannan ISBN-varaus, sähköpostin molemmat PDF-liitteet ja vastaanotto. Selain-esikatselun yhteys ei toiminut tässä työistunnossa. Totemin hyväksymä selkämitta on vielä verrattava käytössä olevaan Druktavan taulukkoon. Ilman näitä tarkistuksia ei luvata täysin huoltovapaata painoketjua.

## Myöhempi markkinointi

Oppaan markkinointi odottaa erillistä ajastusta. Sopivia paikkoja: uutiskirje kirjailijoille, Facebook ja Instagram sekä valmis-PDF-tilauksen ohjeistus. Viestin kärki: ”Taita kirjasi sisäsivut itse Wordissa. Katso selkeä ohje ja tilaa painatus suoraan.” Linkitä julkaistuun oppaaseen, älä tähän sisäiseen muistioon. Mainitse 145 €:n taittopalvelu vaihtoehtona, jos asiakas haluaa työn tehtävän puolestaan. Ei automaattista markkinointilähetystä tämän muutoksen yhteydessä.

Lähteet: https://help.brevo.com/hc/en-us/articles/4402811730962-Add-an-attachment-to-a-transactional-email ja https://www.bod.fi/fileadmin/user_upload_fi/Downloads/Dokumente/Tipps_und_Tricks/Kirjan_taitto_Word-ohjelmalla.pdf . Teksti on kirjoitettu itsenäisesti Thunderin tilauspolkua varten.
