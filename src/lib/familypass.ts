// Seite „Familienpass“ (2.1.2027, Philipp): Sistrix zeigt familymap.ch für „familienpass“ auf Platz 49, ohne eigene Seite.
// Einen allgemeinen Familienpass für die ganze Schweiz gibt es nicht. Die Seite sammelt, womit Familien günstiger
// wegkommen – nur mit Angaben von den offiziellen Seiten der Anbieter (geprüft 2.1.2027). Preise ändern sich: bei einer
// Änderung hier nachführen und CHECKED anpassen.
import type { Lang } from "./types";
import { prefix } from "./i18n";

export const FP_SEG: Record<Lang, string> = { de: "familienpass", fr: "pass-famille", it: "pass-famiglia", en: "family-pass" };
export const familyPassPath = (lang: Lang) => `${prefix(lang)}/${FP_SEG[lang]}`;
export const CHECKED = "2027-01-02";
export const FP_NAV: Record<Lang, string> = { de: "Familienpass", fr: "Pass famille", it: "Pass famiglia", en: "Family pass" };

export type FpItem = { id: string; name: string; where: string; facts: string[]; url: string; source: string };
type Txt = { title: string; desc: string; h1: string; intro: string[]; checked: string; more: string; items: FpItem[];
  alsoH: string; also: { free: string; museums: string; camps: string }; faq: { q: string; a: string }[] };

const U = {
  basel: "https://www.familienpass.ch/?nodeId=89468",
  baselPlus: "https://www.familienpass.ch/?nodeId=89469",
  museum: "https://www.museumspass.ch/de/schweizer-museumspass/",
  legi: "https://www.kulturlegi.ch/gesamte-schweiz/kule-beantragen/was-ist-die-kulturlegi",
  junior: "https://www.sbb.ch/de/billette-angebote/abos/abos-kinder/junior-karte.html",
};

export const FP: Record<Lang, Txt> = {
  de: {
    title: "Familienpass Schweiz: Vergünstigungen für Familien",
    desc: "Familienpass Region Basel, Museumspass für Familien, KulturLegi und Junior-Karte: womit Familien in der Schweiz bei Ausflügen, Museen und Bahn sparen.",
    h1: "Familienpass: so sparen Familien in der Schweiz",
    intro: [
      "Einen allgemeinen Familienpass für die ganze Schweiz gibt es nicht. Es gibt aber einige Pässe und Karten, mit denen Familien bei Ausflügen, Museen, Bädern und im öffentlichen Verkehr deutlich weniger bezahlen.",
      "Hier stehen die wichtigsten mit den Bedingungen, wie sie die Anbieter selbst angeben. Preise und Bedingungen ändern sich – vor dem Kauf bitte auf der Seite des Anbieters prüfen.",
    ],
    checked: "Angaben geprüft am 2. Januar 2027 auf den Seiten der Anbieter.",
    more: "Zum Anbieter",
    items: [
      { id: "basel", name: "Familienpass Region Basel", where: "Basel-Stadt, Basel-Landschaft, Dorneck/Thierstein (SO), Rheinfelden/Laufenburg (AG)", url: U.basel, source: "familienpass.ch",
        facts: ["Über 150 Gratisangebote und Vergünstigungen für die ganze Familie.", "CHF 30 pro Jahr.", "Für Eltern und Erziehungsberechtigte mit Kindern bis und mit 14 Jahren im gleichen Haushalt und Wohnsitz im Gebiet des Passes.", "Für Familien mit wenig Geld gibt es den FamilienpassPlus mit zusätzlichen Vergünstigungen, ebenfalls für CHF 30 pro Jahr."] },
      { id: "museum", name: "Schweizer Museumspass – Familie", where: "ganze Schweiz", url: U.museum, source: "museumspass.ch",
        facts: ["Ein Jahr lang freier Eintritt in über 500 Museen und Schlösser in der ganzen Schweiz.", "«Für Klein und Gross»: 1 Person inklusive 3 Kinder unter 16 Jahren, CHF 212.", "«Familienpass»: 2 Personen inklusive 3 Kinder unter 16 Jahren, CHF 313.", "Gültig 12 Monate ab einem frei wählbaren Startdatum."] },
      { id: "legi", name: "KulturLegi (Caritas)", where: "ganze Schweiz", url: U.legi, source: "kulturlegi.ch",
        facts: ["Persönlicher Ausweis für Erwachsene und Kinder ab fünf Jahren, die mit einem knappen Budget leben.", "Rabatte bis zu 70 Prozent auf über 4300 Angebote, zum Beispiel Museum, Schwimmbad, Zoo oder Bibliothek.", "Erhältlich bei der regionalen KulturLegi-Stelle des Wohnorts, ein Jahr gültig und verlängerbar.", "Wer sie bekommt, hängt vom Wohnkanton ab."] },
      { id: "junior", name: "Junior-Karte und Kinder-Mitfahrkarte (SBB)", where: "ganze Schweiz, öffentlicher Verkehr", url: U.junior, source: "sbb.ch",
        facts: ["Mit der Junior-Karte reisen eigene Kinder von 6 bis 15 Jahren in Begleitung eines Elternteils mit gültigem Billett gratis in Zug, Bus und Schiff.", "Die Kinder-Mitfahrkarte gilt für Kinder, die nicht die eigenen sind, zum Beispiel Enkel- oder Patenkinder.", "Beide kosten CHF 30 pro Kind und Jahr.", "Kinder unter 6 Jahren reisen in Begleitung ohnehin gratis."] },
    ],
    alsoH: "Noch mehr sparen",
    also: { free: "Ausflüge mit freiem Eintritt", museums: "Museen für Kinder", camps: "Ferienpass und Ferienlager" },
    faq: [
      { q: "Gibt es einen Familienpass für die ganze Schweiz?", a: "Einen allgemeinen Familienpass für alles gibt es nicht. Schweizweit gelten der Museumspass für Familien (Museen und Schlösser), die KulturLegi für Familien mit knappem Budget und die Junior-Karte der SBB für Bahn, Bus und Schiff." },
      { q: "Was bringt der Familienpass Region Basel?", a: "Über 150 Gratisangebote und Vergünstigungen für CHF 30 pro Jahr. Er ist für Familien mit Kindern bis 14 Jahren mit Wohnsitz in Basel-Stadt, Basel-Landschaft oder in den Bezirken Dorneck/Thierstein und Rheinfelden/Laufenburg." },
      { q: "Lohnt sich der Museumspass für Familien?", a: "Der Pass für 2 Erwachsene und 3 Kinder unter 16 kostet CHF 313 und gilt ein Jahr in über 500 Museen und Schlössern. Wer mehrmals im Jahr mit den Kindern ins Museum geht, kommt damit meist günstiger weg." },
      { q: "Wie reisen Kinder günstig mit dem Zug?", a: "Kinder unter 6 reisen in Begleitung gratis. Für Kinder von 6 bis 15 gibt es die Junior-Karte der SBB für CHF 30 pro Jahr: mit ihr reisen sie in Begleitung eines Elternteils mit gültigem Billett gratis." },
    ],
  },
  fr: {
    title: "Pass famille en Suisse : réductions pour les familles",
    desc: "Familienpass de la région de Bâle, passeport musées famille, KulturLegi et carte Junior : comment les familles économisent en Suisse pour les sorties, les musées et le train.",
    h1: "Pass famille : comment les familles économisent en Suisse",
    intro: [
      "Il n'existe pas de pass famille général valable dans toute la Suisse. Plusieurs cartes permettent toutefois aux familles de payer nettement moins pour les sorties, les musées, les piscines et les transports publics.",
      "Voici les principales, avec les conditions indiquées par les organismes eux-mêmes. Prix et conditions peuvent changer : merci de vérifier sur leur site avant d'acheter.",
    ],
    checked: "Informations vérifiées le 2 janvier 2027 sur les sites des organismes.",
    more: "Vers le site",
    items: [
      { id: "museum", name: "Passeport Musées Suisses – famille", where: "toute la Suisse", url: "https://www.museumspass.ch/fr/", source: "museumspass.ch",
        facts: ["Entrée libre pendant un an dans plus de 500 musées et châteaux de toute la Suisse.", "1 personne avec 3 enfants de moins de 16 ans : CHF 212.", "2 personnes avec 3 enfants de moins de 16 ans : CHF 313.", "Valable 12 mois à partir d'une date de début choisie librement."] },
      { id: "legi", name: "KulturLegi (Caritas)", where: "toute la Suisse", url: "https://www.kulturlegi.ch/", source: "kulturlegi.ch",
        facts: ["Carte personnelle pour adultes et enfants dès cinq ans qui vivent avec un budget serré.", "Jusqu'à 70 % de réduction sur plus de 4300 offres, par exemple musées, piscines, zoos ou bibliothèques.", "À demander au bureau KulturLegi régional, valable un an et renouvelable.", "Les conditions d'obtention dépendent du canton de domicile."] },
      { id: "junior", name: "Carte Junior et carte Enfant accompagné (CFF)", where: "toute la Suisse, transports publics", url: "https://www.sbb.ch/fr/", source: "sbb.ch",
        facts: ["Avec la carte Junior, vos enfants de 6 à 15 ans voyagent gratuitement en train, bus et bateau lorsqu'ils sont accompagnés d'un parent muni d'un titre de transport valable.", "La carte Enfant accompagné est destinée aux enfants qui ne sont pas les vôtres, par exemple petits-enfants ou filleuls.", "Les deux coûtent CHF 30 par enfant et par an.", "Les enfants de moins de 6 ans accompagnés voyagent de toute façon gratuitement."] },
      { id: "basel", name: "Familienpass région de Bâle", where: "Bâle-Ville, Bâle-Campagne, Dorneck/Thierstein (SO), Rheinfelden/Laufenburg (AG)", url: U.basel, source: "familienpass.ch",
        facts: ["Plus de 150 offres gratuites et réductions pour toute la famille.", "CHF 30 par an.", "Pour les parents avec enfants jusqu'à 14 ans domiciliés dans la région du pass.", "Pour les familles à petit budget, le FamilienpassPlus offre des avantages supplémentaires, aussi pour CHF 30 par an."] },
    ],
    alsoH: "Économiser encore plus",
    also: { free: "Sorties gratuites", museums: "Musées pour enfants", camps: "Passeport vacances et camps" },
    faq: [
      { q: "Existe-t-il un pass famille pour toute la Suisse ?", a: "Pas de pass général pour tout. Dans toute la Suisse, il y a le Passeport Musées pour les familles (musées et châteaux), la KulturLegi pour les familles à budget serré et la carte Junior des CFF pour le train, le bus et le bateau." },
      { q: "Le Passeport Musées vaut-il la peine pour une famille ?", a: "La version pour 2 adultes et 3 enfants de moins de 16 ans coûte CHF 313 et vaut un an dans plus de 500 musées et châteaux. Si vous allez plusieurs fois par an au musée avec vos enfants, c'est en général plus avantageux." },
      { q: "Comment les enfants voyagent-ils à bon prix en train ?", a: "Les enfants de moins de 6 ans accompagnés voyagent gratuitement. Pour les 6 à 15 ans, la carte Junior des CFF coûte CHF 30 par an : avec elle, ils voyagent gratuitement accompagnés d'un parent muni d'un billet valable." },
    ],
  },
  it: {
    title: "Pass famiglia in Svizzera: riduzioni per le famiglie",
    desc: "Passaporto musei per famiglie, KulturLegi, carta Junior e Familienpass della regione di Basilea: come risparmiano le famiglie in Svizzera per gite, musei e treno.",
    h1: "Pass famiglia: come risparmiano le famiglie in Svizzera",
    intro: [
      "Un pass famiglia generale valido in tutta la Svizzera non esiste. Ci sono però alcune carte con cui le famiglie pagano molto meno per gite, musei, piscine e trasporti pubblici.",
      "Qui trovate le principali, con le condizioni indicate dagli enti stessi. Prezzi e condizioni possono cambiare: verificate sul loro sito prima dell'acquisto.",
    ],
    checked: "Informazioni verificate il 2 gennaio 2027 sui siti degli enti.",
    more: "Al sito",
    items: [
      { id: "museum", name: "Passaporto Musei Svizzeri – famiglia", where: "tutta la Svizzera", url: "https://www.museumspass.ch/it/", source: "museumspass.ch",
        facts: ["Ingresso libero per un anno in oltre 500 musei e castelli in tutta la Svizzera.", "1 persona con 3 bambini sotto i 16 anni: CHF 212.", "2 persone con 3 bambini sotto i 16 anni: CHF 313.", "Valido 12 mesi da una data d'inizio a scelta."] },
      { id: "legi", name: "KulturLegi (Caritas)", where: "tutta la Svizzera", url: "https://www.kulturlegi.ch/", source: "kulturlegi.ch",
        facts: ["Tessera personale per adulti e bambini dai cinque anni che vivono con un budget ridotto.", "Sconti fino al 70 % su oltre 4300 offerte, per esempio musei, piscine, zoo o biblioteche.", "Si richiede all'ufficio KulturLegi regionale, vale un anno ed è rinnovabile.", "Le condizioni dipendono dal cantone di domicilio."] },
      { id: "junior", name: "Carta Junior (FFS)", where: "tutta la Svizzera, trasporti pubblici", url: "https://www.sbb.ch/it/", source: "sbb.ch",
        facts: ["Con la carta Junior i vostri figli dai 6 ai 15 anni viaggiano gratis in treno, bus e battello se accompagnati da un genitore con un titolo di trasporto valido.", "Per bambini che non sono i vostri, per esempio nipoti o figliocci, le FFS offrono una carta analoga per accompagnatori.", "La carta Junior costa CHF 30 per bambino all'anno.", "I bambini sotto i 6 anni accompagnati viaggiano comunque gratis."] },
      { id: "basel", name: "Familienpass regione di Basilea", where: "Basilea Città, Basilea Campagna, Dorneck/Thierstein (SO), Rheinfelden/Laufenburg (AG)", url: U.basel, source: "familienpass.ch",
        facts: ["Oltre 150 offerte gratuite e riduzioni per tutta la famiglia.", "CHF 30 all'anno.", "Per genitori con figli fino a 14 anni domiciliati nella regione del pass.", "Per le famiglie con poco budget c'è il FamilienpassPlus con vantaggi supplementari, sempre a CHF 30 all'anno."] },
    ],
    alsoH: "Risparmiare ancora di più",
    also: { free: "Gite gratuite", museums: "Musei per bambini", camps: "Passaporto vacanze e campi" },
    faq: [
      { q: "Esiste un pass famiglia per tutta la Svizzera?", a: "Un pass generale per tutto no. In tutta la Svizzera valgono il Passaporto Musei per famiglie (musei e castelli), la KulturLegi per famiglie con budget ridotto e la carta Junior delle FFS per treno, bus e battello." },
      { q: "Come viaggiano i bambini a buon prezzo in treno?", a: "I bambini sotto i 6 anni accompagnati viaggiano gratis. Per i 6-15 anni la carta Junior delle FFS costa CHF 30 all'anno: con essa viaggiano gratis accompagnati da un genitore con biglietto valido." },
    ],
  },
  en: {
    title: "Family pass in Switzerland: discounts for families",
    desc: "Swiss Museum Pass for families, KulturLegi, Junior Travelcard and the Basel region Familienpass: how families in Switzerland save on outings, museums and trains.",
    h1: "Family pass: how families save in Switzerland",
    intro: [
      "There is no general family pass valid for all of Switzerland. But a few passes and cards let families pay much less for outings, museums, pools and public transport.",
      "Here are the main ones, with the conditions as the providers state them. Prices and conditions change – please check the provider's website before buying.",
    ],
    checked: "Details checked on 2 January 2027 on the providers' websites.",
    more: "Provider website",
    items: [
      { id: "museum", name: "Swiss Museum Pass – family", where: "all of Switzerland", url: "https://www.museumspass.ch/en/", source: "museumspass.ch",
        facts: ["Free entry for a year to more than 500 museums and castles across Switzerland.", "1 adult including 3 children under 16: CHF 212.", "2 adults including 3 children under 16: CHF 313.", "Valid for 12 months from a start date of your choice."] },
      { id: "junior", name: "Junior Travelcard and Children's Co-Travel Card (SBB)", where: "all of Switzerland, public transport", url: "https://www.sbb.ch/en/", source: "sbb.ch",
        facts: ["With the Junior Travelcard your own children aged 6 to 15 travel free by train, bus and boat when accompanied by a parent with a valid ticket.", "The Children's Co-Travel Card is for children who are not your own, for example grandchildren or godchildren.", "Both cost CHF 30 per child per year.", "Accompanied children under 6 travel free anyway."] },
      { id: "legi", name: "KulturLegi (Caritas)", where: "all of Switzerland", url: "https://www.kulturlegi.ch/en/all-of-switzerland/about-us/kulturlegi-in-switzerland", source: "kulturlegi.ch",
        facts: ["Personal card for adults and children from five years who live on a tight budget.", "Discounts of up to 70 per cent on more than 4,300 offers, such as museums, pools, zoos or libraries.", "Apply at the regional KulturLegi office; valid for a year and renewable.", "Eligibility depends on the canton of residence."] },
      { id: "basel", name: "Familienpass Basel region", where: "Basel-Stadt, Basel-Landschaft, Dorneck/Thierstein (SO), Rheinfelden/Laufenburg (AG)", url: U.basel, source: "familienpass.ch",
        facts: ["More than 150 free offers and discounts for the whole family.", "CHF 30 a year.", "For parents with children up to 14 living in the pass region.", "Families on a low income can get the FamilienpassPlus with extra discounts, also for CHF 30 a year."] },
    ],
    alsoH: "Save even more",
    also: { free: "Free outings", museums: "Museums for children", camps: "Holiday camps" },
    faq: [
      { q: "Is there a family pass for all of Switzerland?", a: "Not one general pass for everything. Nationwide there are the Swiss Museum Pass for families (museums and castles), the KulturLegi for families on a tight budget and the SBB Junior Travelcard for trains, buses and boats." },
      { q: "How can children travel cheaply by train?", a: "Accompanied children under 6 travel free. For ages 6 to 15 the SBB Junior Travelcard costs CHF 30 a year: with it they travel free with a parent holding a valid ticket." },
    ],
  },
};
