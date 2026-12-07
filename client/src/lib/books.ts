export type BookCategory = "printed" | "publications";

export interface Book {
  category: BookCategory;
  image: string;
  title: string;
  author: string;
  description?: string;
  formats?: ("audio" | "ebook")[];
  language?: "en";
  width: number;
  height: number;
}

export const books: Book[] = [
  { category: "printed", image: "/images/books/Alex_Saarman_Olutta.jpg", title: "100 syytä miksi sinun pitäisi juoda olutta", author: "Alex Saarman", width: 1072, height: 1467 },
  { category: "printed", image: "/images/books/Jesse_Nissinen_Rockport.jpg", title: "Rockport", author: "Jesse Nissinen", width: 1072, height: 1467 },
  { category: "printed", image: "/images/books/Kustaa_Hemgard_Nayt.jpg", title: "Näyt", author: "Kustaa Hemgård", width: 1072, height: 1467 },
  { category: "printed", image: "/images/books/Sami_Laine_Johtamisen_hetket.jpg", title: "Johtamisen hetket", author: "Sami Laine", width: 1072, height: 1467 },
  { category: "printed", image: "/images/books/Tapio_Utunen_Pallolla_pelataan.jpg", title: "Pallolla pelataan", author: "Tapio Utunen", width: 1072, height: 1467 },
  { category: "printed", image: "/images/books/Berattelsen_Tiina.jpg", title: "Berättelsen om gräsanden, katten, höken och nio nyfödda andungar", author: "Tiina Piipponen", width: 1072, height: 1467,
    description: "Fia-sinisorsa hautoo yhdeksää munaansa kesämökin vieressä. Kun mökille saapuvat lapset, koira ja kissa, pesäpaikan rauha rikkoutuu. Tiina Piipposen kuvitettu tarina on saatavilla painettuna kirjana." },
  { category: "publications", image: "/images/books/Noita_Sisko.jpg", formats: ["audio"], title: "Noita Hassuttelija", author: "Sisko Vainio", width: 1122, height: 1402,
    description: "Noitalaaksossa kasvava tyttö haaveilee omasta noidanviitasta. Sisko Vainion sadussa opetellaan loitsuja, kohdataan taikametsän yllätyksiä ja tutustutaan siivekkääseen Kissa Täplikkääseen. Saatavilla äänikirjana." },
  { category: "publications", image: "/images/books/Harri_AI_Journey.jpg", formats: ["audio"], title: "The Entrepreneur’s and SME’s AI Journey", author: "Harri Lauslahti", language: "en", width: 1072, height: 1467,
    description: "Mistä yrittäjän kannattaa aloittaa tekoälyn hyödyntäminen? Harri Lauslahden opas auttaa yrittäjiä ja pk-yritysten johtoa tunnistamaan hyödyllisiä käyttökohteita, arvioimaan investointeja ja ottamaan tekoälyä käyttöön vastuullisesti. Englanninkielinen teos on saatavilla äänikirjana." },
  { category: "printed", image: "/images/books/Harakiri_Antti.png", title: "Harakiri – Kylmälompakko", author: "Antti Eskelinen", width: 896, height: 1120 },
  { category: "printed", image: "/images/books/Suvaksen_Antti.png", title: "Suvaksen syvänne – Rautavaaran lihasoppa", author: "Antti Eskelinen", width: 896, height: 1120 },
  { category: "printed", image: "/images/books/Kriminal_Esko.png", title: "Kriminal Tango", author: "Esko Juntunen", width: 896, height: 1120 },
  { category: "printed", image: "/images/books/Maapallon_Esko.png", title: "Maapallon uusi elinkaari", author: "Esko Juntunen", width: 896, height: 1120 },
  { category: "printed", image: "/images/books/Uusi_Esko.png", title: "Uusi maailmanjärjestys", author: "Esko Juntunen", width: 896, height: 1120 },
  { category: "printed", image: "/images/books/Sukellus_Riitta.png", title: "Sukellus sukuun", author: "Riitta Tengman", width: 896, height: 1120 },
  { category: "printed", image: "/images/books/Kahdestaan_Juhani.png", title: "Kahdestaan oleminen", author: "Juhani Heiska", width: 896, height: 1120 },
  { category: "publications", image: "/images/books/Onnelliset_Jukka.png", formats: ["audio", "ebook"], title: "Onnelliset", author: "Jukka Vornanen", width: 896, height: 1120,
    description: "Onnelliset on tarinakokoelma maailmasta, jossa järki horjuu ja ihminen paljastaa syvimmän luonteensa. Kertomuksissa liikutaan kiekkokaukaloista lähiöihin, Afrikan viidakoihin ja Ruotsin hoviin, eikä mikään kysymys ole liian järjetön: gorillapuku, simpanssimiljonääri, ihmiskaneiksi muuttuva ihmiskunta ja satavuotiaan ylijohtajan vauvahaaveet mahtuvat samaan todellisuuteen. Huumori puree, mutta ei pelkästään naurata. Se näyttää, miten helposti ihminen rakentaa suurista aatteista, peloista ja himoista täyden farssin." },
  { category: "publications", image: "/images/books/Katupaimen_Jani.png", formats: ["audio"], title: "Katupaimen – Matkani Taivaan Isän pojaksi", author: "Jani Liukkonen", width: 896, height: 1120,
    description: "Katupaimen vie Jani Liukkosen elämän läpi ilman kiiltävää pintaa. Tie kulkee lähiöjengeistä huumeisiin, hengelliseen etsintään ja siihen kohtaan, jossa ihminen joutuu katsomaan itseään ilman pakotietä. Kirja kertoo rakkauden, hyväksynnän ja tarkoituksen nälästä, mutta ei juhlapuheena. Se on kertomus siitä, mitä tapahtuu, kun kadonnut ihminen löytää suunnan ja alkaa kulkea takaisin niiden luo, jotka ovat vielä pimeässä." },
  { category: "publications", image: "/images/books/Korsu_Ellimaria.png", formats: ["audio", "ebook"], title: "Korsu Pispalassa", author: "Ellimaria Juurinen", width: 896, height: 1120,
    description: "Korsu Pispalassa kertoo Tipistä, lappeenrantalaisesta miehestä, joka päätyy tamperelaisen rahtiyhtiön palvelukseen ja keskelle työpaikkaa, jossa kovuus ei ole asenne vaan selviytymiskeino. Kuljetusalan arki näyttää pian nurjan puolensa: petokset, juonittelut, väärät johtajat ja karskit kuskit tekevät työkomennuksesta paljon enemmän kuin uuden työn. Tipi joutuu opettelemaan, keneen voi luottaa, mitä kannattaa niellä ja milloin on aika pitää puolensa." },
  { category: "publications", image: "/images/books/Harri_Leading.png", formats: ["audio", "ebook"], title: "Leading in the Age of AI", author: "Harri Lauslahti", language: "en", width: 1122, height: 1402,
    description: "Leading in the Age of AI tarkastelee tekoälyä hallitusten, toimitusjohtajien ja johtoryhmien vastuuna. Harri Lauslahden kirja käsittelee sitä, miten tekoäly kytketään yrityksen strategiaan, miten sen tuottamaa arvoa mitataan ja miten vastuut, riskienhallinta ja valvonta järjestetään. Se tarjoaa malleja organisaation tekoälyvalmiuden ja osaamisen arviointiin sekä etenemiseen yksittäisistä kokeiluista osaksi liiketoimintaa. Teos on suunnattu johtajille, eikä sen lukeminen edellytä teknistä erityisosaamista. Kirja on englanninkielinen ja kansainvälisessä jakelussa." },
  { category: "publications", image: "/images/books/Sininarhi_Ellimaria_v2.png", formats: ["audio", "ebook"], title: "Sininärhi kylpee Aaressa", author: "Ellimaria Juurinen", width: 1122, height: 1402,
    description: "Sininärhi kylpee Aaressa seuraa nuorta kisällileipuria, joka lähtee 1960-luvun lopulla Sveitsiin ja joutuu rakentamaan elämänsä uudestaan Aare-joen rannalla. Vieras maa ei tarjoa valmista satua, vaan työtä, yksinäisyyttä, rakkautta, menetyksiä. Kirja kertoo siitä, mitä muuttaminen todella vaatii, kun koti, kieli ja tulevaisuus pitää opetella alusta." },
];
