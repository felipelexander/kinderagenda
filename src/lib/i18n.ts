import { SITE } from "./site";
import type { Lang, Place, Category, EventItem } from "./types";

// Sprache kommt immer aus der URL: Deutsch ohne Präfix, Französisch unter /fr.
export const prefix = (lang: Lang) => (lang === "de" ? "" : `/${lang}`);

export const homePath = (lang: Lang) => prefix(lang) || "/";
export const placePath = (lang: Lang, p: Place) => `${prefix(lang)}/${p[`slug_${lang}`]}`;
export const eventPath = (lang: Lang, e: EventItem) => `${prefix(lang)}/event/${e.slug}`;

export function slugify(s: string) {
  return s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
// Kantons- und Ortsseiten: /kanton/thurgau, /fr/canton/thurgovie, /it/cantone/turgovia, /en/canton/thurgau
export const CANTON_SEG: Record<Lang, string> = { de: "kanton", fr: "canton", it: "cantone", en: "canton" };
export const cantonSlug = (lang: Lang, code: string) => slugify(cantonName(lang, code));
export const cantonPath = (lang: Lang, code: string) => `${prefix(lang)}/${CANTON_SEG[lang]}/${cantonSlug(lang, code)}`;
export const localityPath = (lang: Lang, code: string, locality: string) => `${cantonPath(lang, code)}/${slugify(locality)}`;

export const placeName = (lang: Lang, p: Place) => p[`name_${lang}`];
export const categoryName = (lang: Lang, c: Category) => c[`name_${lang}`];

// Eine Event-Seite gibt es in einer Sprache nur, wenn es dort einen Text gibt.
export const summary = (e: EventItem, lang: Lang) => e[`summary_${lang}`];
export const hasLang = (e: EventItem, lang: Lang) => !!summary(e, lang);

const TZ = "Europe/Zurich";
export const locale = (lang: Lang) => `${lang}-CH`;

export function formatDate(lang: Lang, iso: string, withTime: boolean) {
  return new Intl.DateTimeFormat(locale(lang), {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "long",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));
const timeOf = (lang: Lang, iso: string) =>
  new Intl.DateTimeFormat(locale(lang), { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

// Gleicher Tag: „Mi., 31. März, 13:30–15:00“; sonst von–bis mit Datum.
export function formatRange(lang: Lang, start: string, end: string | null, allDay: boolean) {
  if (!end) return formatDate(lang, start, !allDay);
  if (dayKey(start) === dayKey(end))
    return allDay ? formatDate(lang, start, false) : `${formatDate(lang, start, false)}, ${timeOf(lang, start)}–${timeOf(lang, end)}`;
  return `${formatDate(lang, start, !allDay)} – ${formatDate(lang, end, !allDay)}`;
}

export function formatAge(lang: Lang, min: number | null, max: number | null) {
  const T = t[lang];
  if (min != null && max != null) return `${min}–${max} ${T.years}`;
  if (min != null) return T.ageFrom(min);
  if (max != null) return T.ageTo(max);
  return null; // unbekannt → nichts anzeigen
}

export function formatPrice(lang: Lang, chf: number | null, note: string | null) {
  if (chf === 0) return t[lang].free;
  if (chf != null) return `CHF ${chf.toFixed(2).replace(/\.00$/, ".–")}`;
  return note; // unbekannt → nur ein Hinweis, falls vorhanden
}

export const LANG_LABEL: Record<Lang, string> = { de: "Deutsch", fr: "Français", it: "Italiano", en: "English" };
export const LANG_SHORT: Record<Lang, string> = { de: "DE", fr: "FR", it: "IT", en: "EN" };

// Kantonsnamen [de, fr, it, en]
const CANTONS: Record<string, [string, string, string, string]> = {
  AG: ["Aargau", "Argovie", "Argovia", "Aargau"], AI: ["Appenzell Innerrhoden", "Appenzell Rhodes-Intérieures", "Appenzello Interno", "Appenzell Innerrhoden"],
  AR: ["Appenzell Ausserrhoden", "Appenzell Rhodes-Extérieures", "Appenzello Esterno", "Appenzell Ausserrhoden"],
  BE: ["Bern", "Berne", "Berna", "Bern"], BL: ["Basel-Landschaft", "Bâle-Campagne", "Basilea Campagna", "Basel-Landschaft"],
  BS: ["Basel-Stadt", "Bâle-Ville", "Basilea Città", "Basel-Stadt"], FR: ["Freiburg", "Fribourg", "Friburgo", "Fribourg"],
  GE: ["Genf", "Genève", "Ginevra", "Geneva"], GL: ["Glarus", "Glaris", "Glarona", "Glarus"], GR: ["Graubünden", "Grisons", "Grigioni", "Grisons"],
  JU: ["Jura", "Jura", "Giura", "Jura"], LU: ["Luzern", "Lucerne", "Lucerna", "Lucerne"], NE: ["Neuenburg", "Neuchâtel", "Neuchâtel", "Neuchâtel"],
  NW: ["Nidwalden", "Nidwald", "Nidvaldo", "Nidwalden"], OW: ["Obwalden", "Obwald", "Obvaldo", "Obwalden"], SG: ["St. Gallen", "Saint-Gall", "San Gallo", "St. Gallen"],
  SH: ["Schaffhausen", "Schaffhouse", "Sciaffusa", "Schaffhausen"], SO: ["Solothurn", "Soleure", "Soletta", "Solothurn"], SZ: ["Schwyz", "Schwytz", "Svitto", "Schwyz"],
  TG: ["Thurgau", "Thurgovie", "Turgovia", "Thurgau"], TI: ["Tessin", "Tessin", "Ticino", "Ticino"], UR: ["Uri", "Uri", "Uri", "Uri"],
  VD: ["Waadt", "Vaud", "Vaud", "Vaud"], VS: ["Wallis", "Valais", "Vallese", "Valais"], ZG: ["Zug", "Zoug", "Zugo", "Zug"], ZH: ["Zürich", "Zurich", "Zurigo", "Zurich"],
};
// Französisch braucht den Artikel: du Jura, du Valais, du Tessin, des Grisons, d'Argovie, de Fribourg
export function cantonPhraseFr(code: string) {
  const special: Record<string, string> = { JU: "du Jura", VS: "du Valais", TI: "du Tessin", GR: "des Grisons" };
  const n = cantonName("fr", code);
  return special[code] ?? (/^[AEIOUÂÉÈ]/i.test(n) ? `d'${n}` : `de ${n}`);
}
export const cantonName = (lang: Lang, code: string) => CANTONS[code]?.[LANGS_INDEX[lang]] ?? code;
const LANGS_INDEX: Record<Lang, number> = { de: 0, fr: 1, it: 2, en: 3 };

export const t = {
  de: {
    siteName: SITE.name,
    tagline: "Ausflüge und Angebote für Kinder in der ganzen Schweiz",
    heroTitle: "Was machen wir heute?",
    heroLead: "Kurse, Workshops, Ferienpass-Angebote und Ausflüge für Kinder, nach Ort, Alter und Datum sortiert.",
    homeDesc: "Kurse, Workshops, Museen, Theater und Ferienpass-Angebote für Kinder und Familien in der ganzen Schweiz, laufend aktualisiert.",
    upcoming: "Nächste Angebote", places: "Orte", none: "Zurzeit sind keine Angebote eingetragen.",
    placeTitle: (n: string) => `Kinder-Aktivitäten in ${n} – FamilyMap`,
    placeDesc: (n: string) => `Angebote für Kinder und Familien in ${n}: Workshops, Museen, Sport, Theater und mehr.`,
    placeH1: (n: string) => `Mit Kindern in ${n}`,
    dates: "Termine", moreDates: (n: number) => n === 1 ? "+1 weiterer Termin" : `+${n} weitere Termine`, evPast: (d: string) => `Dieses Angebot hat zuletzt am ${d} stattgefunden. Sobald ein neuer Termin bekannt ist, erscheint er hier. Unten: was in der Nähe als Nächstes läuft.`, evLast: (d: string) => `zuletzt ${d}`, evPlace: "Der Ort als Ausflugsziel", evNearby: "Ausflugsziele in der Nähe", evIn: (p: string) => `in ${p}`, evFrom: (d: string) => `ab ${d}`, evDates: (n: number) => `${n} Termine`, when: "Wann", where: "Wo", age: "Alter", price: "Preis", organizer: "Veranstalter",
    register: "Zur Anmeldung", source: "Quelle", allIn: "Alle Angebote in", map: "Auf der Karte",
    years: "Jahre", ageFrom: (n: number) => `ab ${n} Jahren`, ageTo: (n: number) => `bis ${n} Jahre`, free: "Gratis",
    demo: "Vorschau mit erfundenen Beispieldaten – nicht öffentlich.",
    fCanton: "Kanton", fPlace: "Ort", fAge: "Alter des Kindes", fWhen: "Wann", fTopic: "Thema", fPrice: "Preis",
    all: "Alle", allCantons: "Ganze Schweiz", allPlaces: "Alle Orte", anyAge: "Jedes Alter", ageN: (n: number) => `${n} Jahre`,
    priceAny: "Egal", priceFree: "Gratis", priceUpTo: (n: number) => `bis CHF ${n}`,
    results: (n: number) => (n === 1 ? "1 Angebot" : `${n} Angebote`), reset: "Filter zurücksetzen",
    noResults: "Keine Angebote für diese Auswahl. Probier ein anderes Alter oder einen anderen Ort.",
    stats: (n: number, c: number) => `${n} Angebote in ${c} ${c === 1 ? "Kanton" : "Kantonen"}`,
    ferienpassNote: "Ferienpass-Angebot: Anmeldung über den Ferienpass der Region. Oft nur für Kinder aus den beteiligten Gemeinden.",
    ownBadge: "Unser Angebot",
    ownNote: "Transparenz: Dieses Angebot ist von uns, den Machern dieser Agenda (Family Hostel / friLingue). Wir listen es wie alle anderen, aber wir möchten, dass du das weisst.",
    stayTitle: "In der Nähe übernachten",
    stayText: "Mehrere Tage in der Region? Im Family Hostel wohnen Familien zusammen mit anderen Familien – mit Küche, Spielzimmer und Kinderprogramm.",
    stayLink: "Zum Family Hostel",
    more: "Mehr in der Nähe", submitPath: "/eintragen", submitCta: "Angebot eintragen", submitTitle: "Angebot eintragen", submitLead: "Sie organisieren etwas für Kinder? Tragen Sie es kostenlos ein. Wir prüfen jeden Eintrag, bevor er erscheint.",
    fTitle: "Titel", fDesc: "Beschreibung", fDescHint: "Was erleben die Kinder? Mindestens ein, zwei Sätze.", fDate: "Datum", fEndDate: "Bis (bei mehrtägigen Angeboten)", fStart: "Beginn", fEnd: "Ende",
    fVenue: "Ort / Lokal", fAddress: "Adresse", fZip: "PLZ", fLocality: "Ortschaft", fAgeFrom: "Alter von", fAgeTo: "bis", fPriceChf: "Preis in CHF", fFree: "Gratis",
    fUrl: "Link zur Anmeldung oder Info", fOrganizer: "Veranstalter", fContactName: "Ihr Name", fContactEmail: "Ihre E-Mail (wird nicht veröffentlicht)",
    fConsent: "Ich bestätige, dass die Angaben stimmen und veröffentlicht werden dürfen.", fSend: "Eintrag senden", fOptional: "optional", fChoose: "Bitte wählen",
    sending: "Wird gesendet …", sent: "Danke! Wir prüfen Ihren Eintrag und melden uns per E-Mail, sobald er online ist.", sendError: "Das hat nicht geklappt. Bitte prüfen Sie die markierten Felder.", rateLimited: "Zu viele Einträge in kurzer Zeit. Bitte versuchen Sie es morgen wieder.",
    fewHere: "Hier gibt es noch wenige Angebote. Kennen Sie eines? Tragen Sie es ein.", noneHere: "Im Moment ist hier noch nichts eingetragen.", allCantonsTitle: "Alle Kantone", cantonTitle: (n: string) => `${n} mit Kindern: Ausflüge, Wanderungen & Termine`, cantonH1: (n: string) => `Mit Kindern im Kanton ${n}`, cantonDesc: (n: string) => `Ausflugsziele, Familienwanderungen und aktuelle Termine für Kinder im Kanton ${n} – mit Preisen, Alter und Links zu den offiziellen Seiten.`, localityH1: (n: string) => `Mit Kindern in ${n}`, localityDesc: (n: string) => `Kurse, Workshops, Ferienpass-Angebote und Ausflüge für Kinder in ${n}.`, cantons: "Kantone", localitiesIn: "Orte", next: "Als Nächstes", back: "Alle Angebote", filters: "Filter",
    footer: "Angaben ohne Gewähr. Massgeblich ist jeweils die verlinkte Quelle. Daten unter anderem von Pro Juventute Feriennet.",
  },
  fr: {
    siteName: SITE.name,
    tagline: "Sorties et activités pour enfants dans toute la Suisse",
    heroTitle: "On fait quoi aujourd'hui ?",
    heroLead: "Cours, ateliers, passeports vacances et sorties pour enfants, triés par lieu, âge et date.",
    homeDesc: "Cours, ateliers, musées, théâtre et passeports vacances pour enfants et familles dans toute la Suisse, mis à jour en continu.",
    upcoming: "Prochaines activités", places: "Lieux", none: "Aucune activité n'est inscrite pour le moment.",
    placeTitle: (n: string) => `Activités pour enfants à ${n} – FamilyMap`,
    placeDesc: (n: string) => `Activités pour enfants et familles à ${n} : ateliers, musées, sport, théâtre et plus.`,
    placeH1: (n: string) => `Avec des enfants à ${n}`,
    dates: "Dates", moreDates: (n: number) => n === 1 ? "+1 autre date" : `+${n} autres dates`, evPast: (d: string) => `Cette activité a eu lieu pour la dernière fois le ${d}. Dès qu'une nouvelle date est connue, elle apparaît ici. Ci-dessous : ce qui se passe bientôt près d'ici.`, evLast: (d: string) => `dernière fois le ${d}`, evPlace: "Le lieu comme excursion", evNearby: "Excursions à proximité", evIn: (p: string) => `à ${p}`, evFrom: (d: string) => `dès le ${d}`, evDates: (n: number) => `${n} dates`, when: "Quand", where: "Où", age: "Âge", price: "Prix", organizer: "Organisation",
    register: "S'inscrire", source: "Source", allIn: "Toutes les activités à", map: "Voir sur la carte",
    years: "ans", ageFrom: (n: number) => `dès ${n} ans`, ageTo: (n: number) => `jusqu'à ${n} ans`, free: "Gratuit",
    demo: "Aperçu avec des données d'exemple inventées – non public.",
    fCanton: "Canton", fPlace: "Lieu", fAge: "Âge de l'enfant", fWhen: "Quand", fTopic: "Thème", fPrice: "Prix",
    all: "Tous", allCantons: "Toute la Suisse", allPlaces: "Tous les lieux", anyAge: "Tout âge", ageN: (n: number) => `${n} ans`,
    priceAny: "Peu importe", priceFree: "Gratuit", priceUpTo: (n: number) => `jusqu'à CHF ${n}`,
    results: (n: number) => (n === 1 ? "1 activité" : `${n} activités`), reset: "Réinitialiser les filtres",
    noResults: "Aucune activité pour cette sélection. Essayez un autre âge ou un autre lieu.",
    stats: (n: number, c: number) => `${n} activités dans ${c} canton${c === 1 ? "" : "s"}`,
    ferienpassNote: "Passeport vacances : inscription via le passeport vacances de la région, souvent réservé aux enfants des communes participantes.",
    ownBadge: "Notre offre",
    ownNote: "Transparence : cette offre est la nôtre, celle des créateurs de cet agenda (Family Hostel / friLingue). Nous la listons comme les autres, mais nous tenons à ce que vous le sachiez.",
    stayTitle: "Dormir dans la région",
    stayText: "Plusieurs jours dans la région ? Au Family Hostel, les familles logent avec d’autres familles – cuisine, salle de jeux et programme pour les enfants.",
    stayLink: "Vers le Family Hostel",
    more: "À proximité", submitPath: "/fr/proposer", submitCta: "Proposer une activité", submitTitle: "Proposer une activité", submitLead: "Vous organisez quelque chose pour les enfants ? Inscrivez-le gratuitement. Nous vérifions chaque proposition avant publication.",
    fTitle: "Titre", fDesc: "Description", fDescHint: "Que vivent les enfants ? Une ou deux phrases au moins.", fDate: "Date", fEndDate: "Jusqu'au (activités sur plusieurs jours)", fStart: "Début", fEnd: "Fin",
    fVenue: "Lieu / salle", fAddress: "Adresse", fZip: "NPA", fLocality: "Localité", fAgeFrom: "Âge de", fAgeTo: "à", fPriceChf: "Prix en CHF", fFree: "Gratuit",
    fUrl: "Lien d'inscription ou d'information", fOrganizer: "Organisation", fContactName: "Votre nom", fContactEmail: "Votre e-mail (non publié)",
    fConsent: "Je confirme que les informations sont exactes et peuvent être publiées.", fSend: "Envoyer", fOptional: "facultatif", fChoose: "Veuillez choisir",
    sending: "Envoi …", sent: "Merci ! Nous vérifions votre proposition et vous écrivons dès qu'elle est en ligne.", sendError: "Cela n'a pas fonctionné. Veuillez vérifier les champs marqués.", rateLimited: "Trop de propositions en peu de temps. Veuillez réessayer demain.",
    fewHere: "Encore peu d'activités ici. Vous en connaissez une ? Proposez-la.", noneHere: "Rien n'est encore inscrit ici pour le moment.", allCantonsTitle: "Tous les cantons", cantonTitle: (n: string) => `Que faire avec des enfants dans le canton ${n} : sorties, randonnées, agenda`, cantonH1: (n: string) => `Avec des enfants dans le canton ${n}`, cantonDesc: (n: string) => `Cours, ateliers, passeports vacances et sorties pour enfants dans le canton ${n}.`, localityH1: (n: string) => `Avec des enfants à ${n}`, localityDesc: (n: string) => `Cours, ateliers, passeports vacances et sorties pour enfants à ${n}.`, cantons: "Cantons", localitiesIn: "Lieux", next: "Prochainement", back: "Toutes les activités", filters: "Filtres",
    footer: "Informations sans garantie. La source indiquée fait foi. Données notamment de Pro Juventute Feriennet.",
  },
  it: {
    siteName: SITE.name,
    tagline: "Gite e attività per bambini in tutta la Svizzera",
    heroTitle: "Cosa facciamo oggi?",
    heroLead: "Corsi, laboratori, passaporti vacanze e gite per bambini, ordinati per luogo, età e data.",
    homeDesc: "Corsi, laboratori, musei, teatro e passaporti vacanze per bambini e famiglie in tutta la Svizzera, aggiornati di continuo.",
    upcoming: "Prossime attività", places: "Luoghi", none: "Al momento non ci sono attività.",
    placeTitle: (n: string) => `Attività per bambini a ${n} – FamilyMap`,
    placeDesc: (n: string) => `Attività per bambini e famiglie a ${n}: laboratori, musei, sport, teatro e altro.`,
    placeH1: (n: string) => `Con i bambini a ${n}`,
    dates: "Date", moreDates: (n: number) => n === 1 ? "+1 altra data" : `+${n} altre date`, evPast: (d: string) => `Questa attività si è svolta l'ultima volta il ${d}. Appena è nota una nuova data, compare qui. Qui sotto: cosa c'è presto nei dintorni.`, evLast: (d: string) => `ultima volta il ${d}`, evPlace: "Il luogo come meta di gita", evNearby: "Gite nei dintorni", evIn: (p: string) => `a ${p}`, evFrom: (d: string) => `dal ${d}`, evDates: (n: number) => `${n} date`, when: "Quando", where: "Dove", age: "Età", price: "Prezzo", organizer: "Organizzazione",
    register: "Iscrizione", source: "Fonte", allIn: "Tutte le attività a", map: "Sulla mappa",
    years: "anni", ageFrom: (n: number) => `da ${n} anni`, ageTo: (n: number) => `fino a ${n} anni`, free: "Gratuito",
    demo: "Anteprima con dati di esempio inventati – non pubblica.",
    fCanton: "Cantone", fPlace: "Luogo", fAge: "Età del bambino", fWhen: "Quando", fTopic: "Tema", fPrice: "Prezzo",
    all: "Tutti", allCantons: "Tutta la Svizzera", allPlaces: "Tutti i luoghi", anyAge: "Ogni età", ageN: (n: number) => `${n} anni`,
    priceAny: "Qualsiasi", priceFree: "Gratuito", priceUpTo: (n: number) => `fino a CHF ${n}`,
    results: (n: number) => (n === 1 ? "1 attività" : `${n} attività`), reset: "Azzera i filtri",
    noResults: "Nessuna attività per questa selezione. Prova un'altra età o un altro luogo.",
    stats: (n: number, c: number) => `${n} attività in ${c} cantoni`,
    ferienpassNote: "Passaporto vacanze: iscrizione tramite il passaporto vacanze della regione, spesso riservato ai bambini dei comuni partecipanti.",
    ownBadge: "La nostra offerta",
    ownNote: "Trasparenza: questa offerta è nostra, di chi ha creato questa agenda (Family Hostel / friLingue). La elenchiamo come le altre, ma vogliamo che tu lo sappia.",
    stayTitle: "Pernottare nei dintorni",
    stayText: "Più giorni nella regione? Al Family Hostel le famiglie alloggiano insieme ad altre famiglie, con cucina, sala giochi e programma per bambini.",
    stayLink: "Al Family Hostel",
    more: "Nelle vicinanze", submitPath: "/it/proponi", submitCta: "Proponi un'attività", submitTitle: "Proponi un'attività", submitLead: "Organizzate qualcosa per bambini? Inseritelo gratuitamente. Controlliamo ogni proposta prima della pubblicazione.",
    fTitle: "Titolo", fDesc: "Descrizione", fDescHint: "Cosa vivono i bambini? Almeno una o due frasi.", fDate: "Data", fEndDate: "Fino al (attività su più giorni)", fStart: "Inizio", fEnd: "Fine",
    fVenue: "Luogo / sala", fAddress: "Indirizzo", fZip: "NPA", fLocality: "Località", fAgeFrom: "Età da", fAgeTo: "a", fPriceChf: "Prezzo in CHF", fFree: "Gratuito",
    fUrl: "Link per iscrizione o informazioni", fOrganizer: "Organizzazione", fContactName: "Il vostro nome", fContactEmail: "La vostra e-mail (non pubblicata)",
    fConsent: "Confermo che i dati sono corretti e possono essere pubblicati.", fSend: "Invia", fOptional: "facoltativo", fChoose: "Scegliere",
    sending: "Invio …", sent: "Grazie! Controlliamo la proposta e vi scriviamo appena è online.", sendError: "Non ha funzionato. Controllate i campi segnati.", rateLimited: "Troppe proposte in poco tempo. Riprovate domani.",
    fewHere: "Qui ci sono ancora poche attività. Ne conoscete una? Proponetela.", noneHere: "Per ora qui non c'è ancora nulla.", allCantonsTitle: "Tutti i cantoni", cantonTitle: (n: string) => `${n} con i bambini: gite, escursioni ed eventi`, cantonH1: (n: string) => `Con i bambini nel Canton ${n}`, cantonDesc: (n: string) => `Gite, escursioni per famiglie ed eventi per bambini nel Canton ${n}, con prezzi, età e link ai siti ufficiali.`, localityH1: (n: string) => `Con i bambini a ${n}`, localityDesc: (n: string) => `Corsi, laboratori, passaporti vacanze e gite per bambini a ${n}.`, cantons: "Cantoni", localitiesIn: "Luoghi", next: "Prossimamente", back: "Tutte le attività", filters: "Filtri",
    footer: "Dati senza garanzia. Fa fede la fonte indicata. Dati tra l'altro da Pro Juventute Feriennet.",
  },
  en: {
    siteName: SITE.name,
    tagline: "Days out and activities for kids across Switzerland",
    heroTitle: "What shall we do today?",
    heroLead: "Courses, workshops, holiday-pass activities and outings for children, sorted by place, age and date.",
    homeDesc: "Courses, workshops, museums, theatre and holiday-pass activities for children and families across Switzerland, updated continuously.",
    upcoming: "Coming up", places: "Places", none: "No activities listed at the moment.",
    placeTitle: (n: string) => `Things to do with kids in ${n} – FamilyMap`,
    placeDesc: (n: string) => `Activities for children and families in ${n}: workshops, museums, sport, theatre and more.`,
    placeH1: (n: string) => `With kids in ${n}`,
    dates: "Dates", moreDates: (n: number) => n === 1 ? "+1 more date" : `+${n} more dates`, evPast: (d: string) => `This activity last took place on ${d}. As soon as a new date is known, it will appear here. Below: what's on nearby soon.`, evLast: (d: string) => `last held ${d}`, evPlace: "The venue as a day out", evNearby: "Days out nearby", evIn: (p: string) => `in ${p}`, evFrom: (d: string) => `from ${d}`, evDates: (n: number) => `${n} dates`, when: "When", where: "Where", age: "Age", price: "Price", organizer: "Organiser",
    register: "Register", source: "Source", allIn: "All activities in", map: "Show on map",
    years: "years", ageFrom: (n: number) => `${n}+ years`, ageTo: (n: number) => `up to ${n} years`, free: "Free",
    demo: "Preview with made-up sample data – not public.",
    fCanton: "Canton", fPlace: "Place", fAge: "Child's age", fWhen: "When", fTopic: "Topic", fPrice: "Price",
    all: "All", allCantons: "All of Switzerland", allPlaces: "All places", anyAge: "Any age", ageN: (n: number) => `${n} years`,
    priceAny: "Any", priceFree: "Free", priceUpTo: (n: number) => `up to CHF ${n}`,
    results: (n: number) => (n === 1 ? "1 activity" : `${n} activities`), reset: "Reset filters",
    noResults: "No activities for this selection. Try another age or place.",
    stats: (n: number, c: number) => `${n} activities in ${c} canton${c === 1 ? "" : "s"}`,
    ferienpassNote: "Holiday-pass activity: book through the region's holiday pass, often only for children from the participating municipalities.",
    ownBadge: "Our offer",
    ownNote: "Transparency: this offer is ours, from the people behind this calendar (Family Hostel / friLingue). We list it like any other, but we want you to know.",
    stayTitle: "Stay nearby",
    stayText: "Several days in the area? At the Family Hostel families stay together with other families, with a kitchen, playroom and children's programme.",
    stayLink: "To the Family Hostel",
    more: "Nearby", submitPath: "/en/submit", submitCta: "Add an activity", submitTitle: "Add an activity", submitLead: "Organising something for children? Add it for free. We check every entry before it goes live.",
    fTitle: "Title", fDesc: "Description", fDescHint: "What will the children do? At least a sentence or two.", fDate: "Date", fEndDate: "Until (multi-day activities)", fStart: "Start", fEnd: "End",
    fVenue: "Venue", fAddress: "Address", fZip: "Postcode", fLocality: "Town", fAgeFrom: "Age from", fAgeTo: "to", fPriceChf: "Price in CHF", fFree: "Free",
    fUrl: "Link for booking or information", fOrganizer: "Organiser", fContactName: "Your name", fContactEmail: "Your email (not published)",
    fConsent: "I confirm the details are correct and may be published.", fSend: "Send", fOptional: "optional", fChoose: "Please choose",
    sending: "Sending …", sent: "Thank you! We will check your entry and email you once it is live.", sendError: "That didn't work. Please check the marked fields.", rateLimited: "Too many entries in a short time. Please try again tomorrow.",
    fewHere: "Only a few activities here so far. Know one? Add it.", noneHere: "Nothing listed here yet.", allCantonsTitle: "All cantons", cantonTitle: (n: string) => `${n} with kids: days out, walks & events`, cantonH1: (n: string) => `With kids in the canton of ${n}`, cantonDesc: (n: string) => `Courses, workshops, holiday-pass activities and outings for children in the canton of ${n}.`, localityH1: (n: string) => `With kids in ${n}`, localityDesc: (n: string) => `Courses, workshops, holiday-pass activities and outings for children in ${n}.`, cantons: "Cantons", localitiesIn: "Places", next: "Up next", back: "All activities", filters: "Filters",
    footer: "No guarantee for the details. The linked source is authoritative. Data includes Pro Juventute Feriennet.",
  },
} satisfies Record<Lang, unknown>;

// Datumsteile für den Abriss-Abschnitt der Karte
export function dateParts(lang: Lang, iso: string) {
  const d = new Date(iso);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(lang), { timeZone: "Europe/Zurich", ...o }).format(d);
  return { weekday: f({ weekday: "short" }).replace(".", ""), day: f({ day: "numeric" }).replace(".", ""), month: f({ month: "short" }).replace(".", ""),
    monthKey: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit" }).format(d),
    monthLabel: f({ month: "long", year: "numeric" }) };
}
export const timeRange = (lang: Lang, start: string, end: string | null, allDay: boolean) => {
  if (allDay) return "";
  const f = (iso: string) => new Intl.DateTimeFormat(locale(lang), { timeZone: "Europe/Zurich", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  return end && new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date(start)) === new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date(end))
    ? `${f(start)}–${f(end)}` : f(start);
};

export const ALL_CANTONS = ["AG","AI","AR","BE","BL","BS","FR","GE","GL","GR","JU","LU","NE","NW","OW","SG","SH","SO","SZ","TG","TI","UR","VD","VS","ZG","ZH"];
