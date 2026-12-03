// Fragen & Antworten (FAQ) für Wanderungen und Ausflugsziele – für KI-Suchen und Google.
// Ohne KI: jede Antwort ist ein Satz aus bereits belegten Feldern. Fehlt ein Feld, fehlt die Frage.
// Preise und Öffnungszeiten speichern wir bewusst nicht → Verweis auf die offizielle Website.
import type { Lang, Hike, Attraction } from "./types";
import { formatKm, formatDuration } from "./hikes";

export type QA = { q: string; a: string };

const L = {
  de: {
    long: (n: string) => `Wie lang ist ${n}?`, longA: (km: string | null, d: string | null) => [km && `Die Strecke ist ${km} lang`, d && `${km ? "die" : "Die"} Gehzeit beträgt ${d}`].filter(Boolean).join(", ") + " (Angaben des Anbieters, Pausen nicht eingerechnet).",
    strollerH: (n: string) => `Ist ${n} kinderwagentauglich?`, strollerA: (n: string) => `Ist ${n} mit dem Kinderwagen machbar?`,
    yes: "Ja, laut offizieller Seite geht es mit dem Kinderwagen.", no: "Nein, laut offizieller Seite ist der Weg für Kinderwagen nicht geeignet – besser eine Rückentrage mitnehmen.",
    noA: "Eher nicht: laut offizieller Seite ist es mit dem Kinderwagen schwierig.",
    age: (n: string) => `Ab welchem Alter eignet sich ${n}?`, ageA: (x: string) => `Empfohlen ${x}.`,
    start: (n: string) => `Wo startet ${n}?`, startA: (s: string, stop: string | null, loop: boolean) => `Start ist ${s}.${stop ? ` Die nächste ÖV-Haltestelle ist ${stop}.` : ""}${loop ? " Der Weg ist ein Rundweg." : ""}`,
    rain: (n: string) => `Kann man ${n} auch bei Regen besuchen?`, rainYes: "Ja, das meiste findet drinnen statt.", rainNo: "Eher bei schönem Wetter: ein grosser Teil ist draussen.",
    price: (n: string) => `Was kostet ${n} und wann ist geöffnet?`, priceA: (w: string) => `Aktuelle Preise und Öffnungszeiten stehen auf der offiziellen Website (${w}). Wir übernehmen sie nicht, weil sie sich oft ändern.`,
    years: (a: number, b: number | null) => (b != null ? `für ${a}–${b} Jahre` : `ab ${a} Jahren`),
    h: "Häufige Fragen",
  },
  fr: {
    long: (n: string) => `Quelle est la longueur de ${n} ?`, longA: (km: string | null, d: string | null) => [km && `Le parcours fait ${km}`, d && `${km ? "la" : "La"} durée de marche est de ${d}`].filter(Boolean).join(", ") + " (selon le site officiel, pauses non comprises).",
    strollerH: (n: string) => `${n} est-il praticable en poussette ?`, strollerA: (n: string) => `Peut-on visiter ${n} avec une poussette ?`,
    yes: "Oui, selon le site officiel, c'est praticable en poussette.", no: "Non, selon le site officiel, le chemin n'est pas praticable en poussette – mieux vaut un porte-bébé.",
    noA: "Plutôt non : selon le site officiel, c'est difficile avec une poussette.",
    age: (n: string) => `À partir de quel âge ${n} convient-il ?`, ageA: (x: string) => `Recommandé ${x}.`,
    start: (n: string) => `Où commence ${n} ?`, startA: (s: string, stop: string | null, loop: boolean) => `Le départ est à ${s}.${stop ? ` L'arrêt de transports publics le plus proche est ${stop}.` : ""}${loop ? " C'est une boucle." : ""}`,
    rain: (n: string) => `Peut-on visiter ${n} quand il pleut ?`, rainYes: "Oui, l'essentiel se passe à l'intérieur.", rainNo: "Plutôt par beau temps : une grande partie est en plein air.",
    price: (n: string) => `Combien coûte ${n} et quels sont les horaires ?`, priceA: (w: string) => `Les prix et horaires actuels figurent sur le site officiel (${w}). Nous ne les reprenons pas car ils changent souvent.`,
    years: (a: number, b: number | null) => (b != null ? `pour les ${a}–${b} ans` : `dès ${a} ans`),
    h: "Questions fréquentes",
  },
  it: {
    long: (n: string) => `Quanto è lungo ${n}?`, longA: (km: string | null, d: string | null) => [km && `Il percorso è lungo ${km}`, d && `${km ? "il" : "Il"} tempo di cammino è di ${d}`].filter(Boolean).join(", ") + " (secondo il sito ufficiale, pause escluse).",
    strollerH: (n: string) => `${n} è adatto al passeggino?`, strollerA: (n: string) => `Si può visitare ${n} con il passeggino?`,
    yes: "Sì, secondo il sito ufficiale è percorribile con il passeggino.", no: "No, secondo il sito ufficiale il sentiero non è adatto al passeggino – meglio uno zaino porta-bimbo.",
    noA: "Meglio di no: secondo il sito ufficiale con il passeggino è difficile.",
    age: (n: string) => `Da che età è adatto ${n}?`, ageA: (x: string) => `Consigliato ${x}.`,
    start: (n: string) => `Dove inizia ${n}?`, startA: (s: string, stop: string | null, loop: boolean) => `La partenza è a ${s}.${stop ? ` La fermata dei trasporti pubblici più vicina è ${stop}.` : ""}${loop ? " È un percorso ad anello." : ""}`,
    rain: (n: string) => `Si può visitare ${n} quando piove?`, rainYes: "Sì, quasi tutto si svolge al chiuso.", rainNo: "Meglio col bel tempo: gran parte è all'aperto.",
    price: (n: string) => `Quanto costa ${n} e quali sono gli orari?`, priceA: (w: string) => `Prezzi e orari aggiornati si trovano sul sito ufficiale (${w}). Non li riportiamo perché cambiano spesso.`,
    years: (a: number, b: number | null) => (b != null ? `per bambini di ${a}–${b} anni` : `da ${a} anni`),
    h: "Domande frequenti",
  },
  en: {
    long: (n: string) => `How long is ${n}?`, longA: (km: string | null, d: string | null) => [km && `The route is ${km} long`, d && `${km ? "walking" : "Walking"} time is ${d}`].filter(Boolean).join(", ") + " (per the official site, breaks not included).",
    strollerH: (n: string) => `Is ${n} pushchair-friendly?`, strollerA: (n: string) => `Can you visit ${n} with a pushchair?`,
    yes: "Yes, according to the official site it works with a pushchair.", no: "No, according to the official site the path is not suitable for pushchairs – take a baby carrier instead.",
    noA: "Not really: according to the official site it is difficult with a pushchair.",
    age: (n: string) => `What age is ${n} suitable for?`, ageA: (x: string) => `Recommended ${x}.`,
    start: (n: string) => `Where does ${n} start?`, startA: (s: string, stop: string | null, loop: boolean) => `It starts at ${s}.${stop ? ` The nearest public transport stop is ${stop}.` : ""}${loop ? " It is a loop." : ""}`,
    rain: (n: string) => `Can you visit ${n} when it rains?`, rainYes: "Yes, most of it is indoors.", rainNo: "Better in good weather: much of it is outdoors.",
    price: (n: string) => `How much does ${n} cost and when is it open?`, priceA: (w: string) => `Current prices and opening hours are on the official website (${w}). We don't copy them because they change often.`,
    years: (a: number, b: number | null) => (b != null ? `for ages ${a}–${b}` : `from age ${a}`),
    h: "Frequently asked questions",
  },
} as const;

export const faqHeading = (lang: Lang) => L[lang].h;

export function hikeFaq(h: Hike, lang: Lang): QA[] {
  const T = L[lang], n = h.name, out: QA[] = [];
  const km = formatKm(lang, h.distance_km), d = formatDuration(lang, h.duration_min);
  if (km || d) out.push({ q: T.long(n), a: T.longA(km, d) });
  if (h.stroller_ok != null) out.push({ q: T.strollerH(n), a: h.stroller_ok ? T.yes : T.no });
  if (h.min_age != null) out.push({ q: T.age(n), a: T.ageA(T.years(h.min_age, null)) });
  if (h.start_point) out.push({ q: T.start(n), a: T.startA(h.start_point, h.transport_stop, h.end_point === "Rundweg") });
  return out;
}

export function attractionFaq(a: Attraction, lang: Lang): QA[] {
  const T = L[lang], n = a.name, out: QA[] = [];
  if (a.rain_ok != null) out.push({ q: T.rain(n), a: a.rain_ok ? T.rainYes : T.rainNo });
  if (a.age_min != null) out.push({ q: T.age(n), a: T.ageA(T.years(a.age_min, a.age_max)) });
  if (a.stroller_ok != null) out.push({ q: T.strollerA(n), a: a.stroller_ok ? T.yes : T.noA });
  if (a.website) out.push({ q: T.price(n), a: T.priceA(new URL(a.website).hostname.replace(/^www\./, "")) });
  return out;
}

// Erst ab 2 Fragen: eine einzelne Frage ist kein FAQ und wirkt aufgeblasen
export const faqLd = (qs: QA[]) => qs.length < 2 ? null : {
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: qs.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
};
