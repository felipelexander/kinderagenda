// Eltern-Checks: beim Build laden (nur öffentliche Spalten) und je Ziel zusammenfassen.
import { createClient } from "@supabase/supabase-js";
import type { Lang } from "./types";
import { IS_DEMO } from "./data";

export type Check = { attraction_id: string | null; hike_id: string | null; child_ages: number[]; rating: number;
  stayed_minutes: number | null; stroller_ok: boolean | null; rain_ok: boolean | null; tip_public: string | null; name_public: string | null; created_at: string };

let cache: Promise<Check[]> | null = null;
export function loadChecks(): Promise<Check[]> {
  cache ??= (async () => {
    const url = import.meta.env.PUBLIC_SUPABASE_URL, key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
    if (IS_DEMO || !url || !key) return [];
    const sb = createClient(url, key, { db: { schema: "kinderagenda" } });
    const { data, error } = await sb.from("parent_checks")
      .select("attraction_id,hike_id,child_ages,rating,stayed_minutes,stroller_ok,rain_ok,tip_public,name_public,created_at")
      .eq("status", "published").order("created_at", { ascending: false });
    if (error) throw new Error(`Supabase parent_checks: ${error.message}`);
    return (data ?? []) as Check[];
  })();
  return cache;
}

export const MIN_CHECKS = 2; // Zusammenfassung erst ab zwei Familien, damit eine Einzelmeinung nicht als „die Eltern“ erscheint

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]; };
const majority = (xs: (boolean | null)[]) => { const y = xs.filter((x) => x === true).length, n = xs.filter((x) => x === false).length; return y + n < 2 ? null : y > n ? true : n > y ? false : null; };

export function summarize(checks: Check[]) {
  if (checks.length < MIN_CHECKS) return null;
  const liked = checks.filter((c) => c.rating >= 4).flatMap((c) => c.child_ages);
  const ages = liked.length ? liked : checks.flatMap((c) => c.child_ages);
  const mins = checks.map((c) => c.stayed_minutes).filter((m): m is number => m != null);
  return {
    count: checks.length,
    rating: Math.round((checks.reduce((s, c) => s + c.rating, 0) / checks.length) * 10) / 10,
    ageFrom: pct(ages, 0.1), ageTo: pct(ages, 0.9),
    minutes: mins.length >= MIN_CHECKS ? median(mins) : null,
    stroller: majority(checks.map((c) => c.stroller_ok)),
    rain: majority(checks.map((c) => c.rain_ok)),
    tips: checks.filter((c) => c.tip_public).slice(0, 4).map((c) => ({ text: c.tip_public!, name: c.name_public })),
  };
}

export const durationLabel = (lang: Lang, m: number) => {
  const h = m / 60;
  const L = { de: ["Std.", "ca."], fr: ["h", "env."], it: ["ore", "circa"], en: ["h", "about"] }[lang];
  return `${L[1]} ${h < 1 ? `${Math.round(m)} min` : `${(Math.round(h * 2) / 2).toLocaleString(`${lang}-CH`)} ${L[0]}`}`;
};

export const CT = {
  de: { title: "Eltern-Check", says: (n: number) => `Laut ${n} Familien`, ideal: (a: number, b: number) => a === b ? `ideal mit ${a} Jahren` : `ideal mit ${a} bis ${b} Jahren`,
    stroller: ["mit Kinderwagen gut", "mit Kinderwagen schwierig"], rain: ["auch bei Regen gut", "eher bei schönem Wetter"], tips: "Tipps von Eltern",
    none: "Noch keine Eltern-Checks. Wart ihr schon da? Eure Erfahrung hilft anderen Familien.", few: "Erst ein Eltern-Check. Wart ihr auch schon da?",
    cta: "Eltern-Check ausfüllen (1 Minute)", ages: "Wie alt waren eure Kinder?", rating: "Wie hat es den Kindern gefallen?",
    time: "Wie lange wart ihr dort?", times: ["unter 1 Std.", "1–2 Std.", "2–3 Std.", "halber Tag", "ganzer Tag"], strollerQ: "Kinderwagen?", rainQ: "Auch bei Regen gut?",
    yes: "ja", no: "nein", skip: "weiss nicht", tip: "Euer Tipp für andere Eltern", tipHint: "optional – z. B. Feuerstelle, beste Uhrzeit, was Kinder lieben. Erscheint nach kurzer Prüfung.",
    name: "Name für den Tipp", nameHint: "optional – z. B. „Familie Meier“", email: "E-Mail", emailHint: "optional, wird nie veröffentlicht – falls wir uns mit einem Dankeschön melden dürfen",
    consent: "Ich bin einverstanden, dass die Angaben (ohne E-Mail) anonym ausgewertet und der Tipp veröffentlicht wird.", send: "Senden",
    sent: "Danke! Euer Check zählt ab dem nächsten Update der Seite (innert eines Tages).", dup: "Für diesen Ort habt ihr in den letzten 30 Tagen schon einen Check geschickt. Danke!",
    err: "Das hat nicht geklappt. Bitte Alter und Bewertung auswählen und die Einwilligung bestätigen.", rate: "Zu viele Checks heute. Bitte morgen nochmals." },
  fr: { title: "Avis des parents", says: (n: number) => `Selon ${n} familles`, ideal: (a: number, b: number) => a === b ? `idéal à ${a} ans` : `idéal de ${a} à ${b} ans`,
    stroller: ["praticable en poussette", "difficile en poussette"], rain: ["bien aussi par temps de pluie", "plutôt par beau temps"], tips: "Conseils de parents",
    none: "Pas encore d’avis de parents. Vous y êtes allés ? Votre expérience aide d’autres familles.", few: "Un seul avis pour l’instant. Vous y êtes allés aussi ?",
    cta: "Donner mon avis (1 minute)", ages: "Quel âge avaient vos enfants ?", rating: "Les enfants ont-ils aimé ?",
    time: "Combien de temps êtes-vous restés ?", times: ["moins d’1 h", "1–2 h", "2–3 h", "une demi-journée", "une journée"], strollerQ: "Poussette ?", rainQ: "Bien aussi par temps de pluie ?",
    yes: "oui", no: "non", skip: "je ne sais pas", tip: "Votre conseil pour d’autres parents", tipHint: "facultatif – p. ex. foyer, meilleure heure, ce que les enfants adorent. Publié après une courte vérification.",
    name: "Nom pour le conseil", nameHint: "facultatif – p. ex. « Famille Dupont »", email: "E-mail", emailHint: "facultatif, jamais publié – si nous pouvons vous remercier",
    consent: "J’accepte que les informations (sans e-mail) soient évaluées de façon anonyme et que le conseil soit publié.", send: "Envoyer",
    sent: "Merci ! Votre avis compte dès la prochaine mise à jour du site (dans la journée).", dup: "Vous avez déjà donné un avis sur ce lieu ces 30 derniers jours. Merci !",
    err: "Cela n’a pas fonctionné. Choisissez l’âge et la note, et confirmez votre accord.", rate: "Trop d’avis aujourd’hui. Réessayez demain." },
  it: { title: "Parere dei genitori", says: (n: number) => `Secondo ${n} famiglie`, ideal: (a: number, b: number) => a === b ? `ideale a ${a} anni` : `ideale da ${a} a ${b} anni`,
    stroller: ["adatto al passeggino", "difficile con il passeggino"], rain: ["bello anche con la pioggia", "meglio col bel tempo"], tips: "Consigli dei genitori",
    none: "Ancora nessun parere. Ci siete stati? La vostra esperienza aiuta altre famiglie.", few: "Finora un solo parere. Ci siete stati anche voi?",
    cta: "Dai il tuo parere (1 minuto)", ages: "Quanti anni avevano i bambini?", rating: "Ai bambini è piaciuto?",
    time: "Quanto tempo siete rimasti?", times: ["meno di 1 ora", "1–2 ore", "2–3 ore", "mezza giornata", "una giornata"], strollerQ: "Passeggino?", rainQ: "Bello anche con la pioggia?",
    yes: "sì", no: "no", skip: "non so", tip: "Il vostro consiglio per altri genitori", tipHint: "facoltativo – p. es. griglia, orario migliore, cosa amano i bambini. Pubblicato dopo un breve controllo.",
    name: "Nome per il consiglio", nameHint: "facoltativo – p. es. «Famiglia Rossi»", email: "E-mail", emailHint: "facoltativa, mai pubblicata – se possiamo ringraziarvi",
    consent: "Accetto che i dati (senza e-mail) siano valutati in forma anonima e che il consiglio sia pubblicato.", send: "Invia",
    sent: "Grazie! Il vostro parere conta dal prossimo aggiornamento del sito (entro un giorno).", dup: "Avete già inviato un parere su questo luogo negli ultimi 30 giorni. Grazie!",
    err: "Non ha funzionato. Scegliete età e valutazione e confermate il consenso.", rate: "Troppi pareri oggi. Riprovate domani." },
  en: { title: "Parent check", says: (n: number) => `According to ${n} families`, ideal: (a: number, b: number) => a === b ? `ideal at age ${a}` : `ideal for ages ${a} to ${b}`,
    stroller: ["pushchair-friendly", "hard with a pushchair"], rain: ["good on rainy days too", "better in fine weather"], tips: "Tips from parents",
    none: "No parent checks yet. Have you been? Your experience helps other families.", few: "Only one parent check so far. Have you been too?",
    cta: "Do the parent check (1 minute)", ages: "How old were your children?", rating: "How much did the children enjoy it?",
    time: "How long did you stay?", times: ["under 1 h", "1–2 h", "2–3 h", "half a day", "a full day"], strollerQ: "Pushchair?", rainQ: "Good on rainy days too?",
    yes: "yes", no: "no", skip: "not sure", tip: "Your tip for other parents", tipHint: "optional – e.g. fire pit, best time, what kids love. Published after a short check.",
    name: "Name for the tip", nameHint: "optional – e.g. “the Smith family”", email: "Email", emailHint: "optional, never published – in case we may thank you",
    consent: "I agree that the details (without email) are evaluated anonymously and that the tip is published.", send: "Send",
    sent: "Thank you! Your check counts from the next site update (within a day).", dup: "You already sent a check for this place in the last 30 days. Thank you!",
    err: "That didn't work. Please choose ages and a rating and confirm your consent.", rate: "Too many checks today. Please try again tomorrow." },
} as const;
