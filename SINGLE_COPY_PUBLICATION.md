# Oman kirjan julkaisu 79 € ja pienpainokset

Työhaara: `feature/single-copy-publishing`. Ei julkaistu tuotantoon.

## Sovittu hinnoittelu

- Julkaisumaksu 79 € sisältäen alvin, erillään omien kirjojen painatuksesta ja rahdista.
- Valmiin PDF:n taittoa ei veloiteta. Word-taitto 145 € sis. alv ko’oissa 125 × 190, 135 × 215 ja A5; muut nykyisellä hinnalla. Julkaisupolussa näihin ei sovelleta painatuspolun vanhaa taskukoon kampanjaa.
- A5, 100 mustavalkoista sivua, Serixo 80 g, Maxi Satin 300 g, mattalaminointi, EVA-liimasidonta. Selkä 5,9 mm.
- Yhden kirjan asiakashinta on Santerin päättämä 18,90 € sis. 13,5 % alv.
- 1–10 kappaleen asiakashinnat ovat tiedostossa `shared/pod-pricing.ts`. Tarjous- ja katelaskelmat säilytetään erikseen paikallisessa sisäisessä muistiossa, eivät tässä julkisessa repossa.
- Oma painos on vapaaehtoinen: 0 omaa kirjaa tarkoittaa 79 € julkaisua ilman rahtia. Yksi oma kirja + julkaisu = 130,36 €. Kymmenen omaa + julkaisu = 219,44 €.
- Muista formaateista/sivumääristä ei ole keksitty 1–10 kirjan hintoja. Julkaisun ilman omia kirjoja voi valita niissä nykyisten kansimittojen rajoissa. Oma pienpainos vaatii vahvistetun tarjouksen. Jos ladattu PDF muuttaisi maksetuksi suunnitellun pienpainoksen sivumäärän, valinta pysäytetään näkyvällä virheellä.

## Toteutettu

- Uusi sivu `/julkaise-oma-kirja`, suomi/englanti, 1–10 hinnasto ja suora linkki kansisuunnittelijaan oikeilla valinnoilla.
- Linkit hinnastoon ja Palvelut-valikkoon, palvelimella renderöity sivu ja sivukartta.
- Kansisuunnittelijassa erilliset painatus- ja julkaisupolut, omat kappaleet, valinnainen e-kirjatoive ja tarkka erittely.
- Sama yksityinen aineiston vastaanotto, lähdeaineistoon sidottu palvelinlaskenta, Thunder-tiliin lukittu maksutapahtuma ja varmennettu webhook.
- Julkaisumaksu erillisenä Stripe-rivinä; painatus, taitto ja rahti erillisinä riveinä. Kuluttajalle sama kokonaishinta sivulla ja maksussa.
- Maksetun PDF-tilauksen ISBN ja liitteet säilyvät nykyisessä polussa. Omistajaviestissä julkaisutilaus erotetaan painotilauksesta. Jakelun tuotetietoilmoitus, e-kirjatoive ja mahdollinen painatus koordinoidaan käsin; tämä työ ei automatisoi Storiaa tai painotaloa.
- 90 % tekijänpalkkio viitataan olemassa olevien ehtojen laskentapohjaan. Omat painetut kappaleet eivät ole kirjailijapalkkiota tuottavaa kirjakauppamyyntiä.

## Julkaisun edellytys: maksun verotieto

Nykyinen `COVER_STRIPE_TAX_RATES` sisältää painatuksen 13,5 %:n verotietoja. Erillistä, kirjaa sisältämätöntä julkaisupalvelua ei saa veloittaa automaattisesti samalla verokoodilla. Lisää samaan JSON-objektiin `publication`-avain, jonka arvo on Thunderin Stripe-tilin (`acct_1URH3eDSRtkovYbq`) aktiivinen, veron sisältävä 25,5 %:n `txr_…`-tunnus. Älä vaihda olemassa olevia painatuksen, taiton tai toimituksen asetuksia tämän työn yhteydessä.

Palvelin tarkistaa verotiedon oikean tilin kautta. Uusi julkaisumaksu on estetty, jos tunnusta ei ole määritetty. Vanha painatuspolku toimii ilman uutta avainta. Tuotannossa tarvitaan tämän jälkeen uusi julkaisu/uudelleenkäynnistys ja testimaksu Thunderin sovitussa testikäytännössä. Koemaksua ei ole tehty tämän työn aikana.

Ennen myynnin avaamista varmista vielä jakelun tilausvälitys ja tuotantotapa. Metadatailmoitus ei yksin automatisoi uusien kirjakauppatilausten painatusta. Asiakkaalle ei luvata pääsyä jokaisen kaupan valikoimaan tai automaattista varastoa.

## Tarkistukset ja lähteet

238 testiä läpäisty, TypeScript-tarkistus ja tuotantokoonti läpäisty. Paikallisessa Brave-esikatselussa tarkistettu palvelusivu, hintataulukko ja yhden kirjan tilausvalinta (130,36 €). Viimeiset maksuerittely- ja PDF-virheviestitarkennukset on tarkistettu myös kohdennetuilla testeillä.

- BoD: https://www.bod.fi/hinnat — 79 € julkaisusta, omat kirjat erikseen, e-kirjamuunnos valinnainen.
- Kirjojen alv 13,5 % vuodesta 2026: https://www.vero.fi/yritykset-ja-yhteisot/verot-ja-maksut/arvonlisaverotus/arvonlisaveroprosentit/
- Hintataulukko koneellisesti: `output/Thunder-A5-100s-1-10kpl.csv`.
