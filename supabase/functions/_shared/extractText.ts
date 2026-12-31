// Reine Textregeln für kinderagenda-extract (ohne Netz und Datenbank, Tests daneben).

const NAMED: Record<string, string> = {
  nbsp: " ", amp: "&", quot: '"', apos: "'", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', bdquo: '"', laquo: "«", raquo: "»",
  ndash: "–", mdash: "—", hellip: "…", shy: "", middot: "·", bull: "•", deg: "°", szlig: "ß", euro: "€", lt: "<", gt: ">",
  agrave: "à", egrave: "è", eacute: "é", ecirc: "ê", euml: "ë", acirc: "â", ccedil: "ç", icirc: "î", iuml: "ï", ocirc: "ô",
  ograve: "ò", ugrave: "ù", ucirc: "û", igrave: "ì", auml: "ä", ouml: "ö", uuml: "ü",
  Agrave: "À", Egrave: "È", Eacute: "É", Ecirc: "Ê", Ccedil: "Ç", Auml: "Ä", Ouml: "Ö", Uuml: "Ü",
};

/** Löst HTML-Entitäten auf, auch numerische (&#8211;, &#x2013;). Unbekannte werden zu einem Leerzeichen. */
export function decodeEntities(s: string): string {
  return s.replace(/&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z][A-Za-z0-9]*));/g, (_m, dec, hex, name) => {
    if (name) return NAMED[name] ?? " ";
    const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
    if (code === 0xad) return "";
    try { return code > 0 ? String.fromCodePoint(code) : " "; } catch { return " "; }
  });
}

// Für den Vergleich zählen nur Buchstaben und Ziffern: Striche, Anführungszeichen, Zeilenumbrüche und die
// eingefügten Link-Adressen ("Text [https://…]") unterscheiden sich zwischen Seite und Zitat, der Inhalt nicht.
const letters = (s: string) => s.replace(/\[(?:https?:|mailto:|tel:)[^\]]*\]/g, " ").normalize("NFKC").toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Steht das Zitat auf der Seite? Wortgenau und in derselben Reihenfolge; Zahlen müssen ganz übereinstimmen. */
export function evidenceOnPage(evidence: string | null | undefined, page: string): boolean {
  const e = letters(evidence ?? "");
  if (e.length < 4 || !/\p{N}/u.test(e)) return false; // ohne Ziffer belegt ein Zitat kein Datum
  return ` ${letters(page)} `.includes(` ${e} `);
}

const MONTHS: RegExp[] = [
  /^(jan|januar|jaenner|jänner|janv|janvier|gen|gennaio|january)$/, /^(feb|februar|fev|fév|févr|fevr|février|fevrier|febbraio|february)$/,
  /^(mär|maerz|märz|mrz|mars|mar|marzo|march)$/, /^(apr|april|avr|avril|aprile)$/, /^(mai|mag|maggio|may)$/, /^(jun|juni|juin|giu|giugno|june)$/,
  /^(jul|juli|juil|juillet|lug|luglio|july)$/, /^(aug|august|août|aout|ago|agosto)$/, /^(sep|sept|september|septembre|set|sett|settembre)$/,
  /^(okt|oktober|oct|octobre|ott|ottobre|october)$/, /^(nov|november|novembre)$/, /^(dez|dezember|déc|dec|décembre|decembre|dic|dicembre|december)$/,
];
const WEEKDAYS: RegExp[] = [ // 0 = Sonntag
  /^(so|sonntag|dim|dimanche|dom|domenica|sun|sunday)$/, /^(mo|montag|lun|lundi|lunedì|lunedi|mon|monday)$/, /^(di|dienstag|mar|mardi|martedì|martedi|tue|tuesday)$/,
  /^(mi|mittwoch|mer|mercredi|mercoledì|mercoledi|wed|wednesday)$/, /^(do|donnerstag|jeu|jeudi|gio|giovedì|giovedi|thu|thursday)$/,
  /^(fr|freitag|ven|vendredi|venerdì|venerdi|fri|friday)$/, /^(sa|samstag|sam|samedi|sab|sabato|sat|saturday)$/,
];

/**
 * Belegt das Zitat genau dieses Startdatum? Tag und Monat müssen im Zitat stehen, ein anderes Jahr darf nicht dastehen.
 * Das Jahr gilt als belegt durch das Zitat selbst oder durch den Wochentag direkt vor dem Tag ("strong"); steht es nur sonst auf
 * der Seite (Überschrift "Ferienkurse 2027"), ist der Beleg "weak": genug für neue Termine, nicht für die Freigabe wartender.
 */
export function dateSupport(evidence: string | null | undefined, startDate: string, page: string): "strong" | "weak" | "none" {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate);
  if (!m || !evidenceOnPage(evidence, page)) return "none";
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  // "15h30" und "1er" als Zahl plus Buchstaben lesen
  const words = letters(evidence!).replace(/(\p{N})(?=\p{L})|(\p{L})(?=\p{N})/gu, "$1$2 ").split(" ");
  const isDay = (w: string) => /^\d{1,2}$/.test(w) && Number(w) === day;
  const dayAt = words.map((w, i) => (isDay(w) ? i : -1)).filter((i) => i >= 0);
  const monthAt = words.map((w, i) => (MONTHS[month - 1].test(w) || (/^\d{1,2}$/.test(w) && Number(w) === month) ? i : -1)).filter((i) => i >= 0);
  // Tag und Monat an verschiedenen Stellen ("3.3." braucht zwei Zahlen)
  if (!dayAt.some((d) => monthAt.some((k) => k !== d))) return "none";
  const years = words.filter((w) => /^20\d{2}$/.test(w)).map(Number);
  if (years.length) return years.includes(year) ? "strong" : "none";
  // TT.MM.JJ
  const short = monthAt.some((k) => dayAt.includes(k - 1) && words[k + 1] === String(year).slice(2) && /^\d+$/.test(words[k]));
  if (short) return "strong";
  const wd = new Date(`${startDate}T12:00:00Z`).getUTCDay();
  for (const d of dayAt) {
    const before = words[d - 1] ?? "";
    // "mar" ist Dienstag und März, darum alle passenden Tage prüfen
    const named = WEEKDAYS.map((r, i) => (r.test(before) ? i : -1)).filter((i) => i >= 0);
    if (named.length) return named.includes(wd) ? "strong" : "none";
  }
  const body = page.split("\n").filter((l) => !/©|copyright|&copy;/i.test(l)).join("\n");
  return ` ${letters(body)} `.includes(` ${year} `) ? "weak" : "none";
}

/** Ende nie vor dem Anfang: die Datenbank lehnt solche Zeilen ab. Ein widersprüchliches Ende gilt als unbekannt. */
export function endOrNull(startIso: string, endIso: string | null): string | null {
  return endIso && Date.parse(endIso) >= Date.parse(startIso) ? endIso : null;
}

/** Altersangaben nur, wenn sie zusammenpassen. */
export function ageRange(min: unknown, max: unknown): { min: number | null; max: number | null } {
  const ok = (n: unknown): number | null => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 18 ? n as number : null;
  const a = ok(min), b = ok(max);
  return a != null && b != null && a > b ? { min: null, max: null } : { min: a, max: b };
}

/** Teilt einen langen Seitentext an einem Zeilenende in zwei Hälften (mit etwas Überlappung). */
export function splitText(text: string, overlap = 400): [string, string] | null {
  if (text.length < 4000) return null;
  const nl = text.indexOf("\n", Math.floor(text.length / 2));
  const cut = nl === -1 || nl > text.length * 0.75 ? Math.floor(text.length / 2) : nl;
  return [text.slice(0, cut), text.slice(Math.max(0, cut - overlap))];
}

export type Seen = { id: string; title: string; starts_at: string; all_day: boolean; venue_name?: string | null; locality?: string | null; source_url?: string | null; status?: string; review_reason?: string | null };

const FILLER = new Set(["der", "die", "das", "und", "mit", "für", "im", "in", "am", "de", "la", "le", "les", "du", "des", "et", "il", "e", "di", "camp", "kurs", "stage"]);
const tokens = (s: string) => new Set(letters(s).split(" ").filter((w) => w && !FILLER.has(w)));

/** Gleicher Titel in anderer Schreibweise: Wörter des kürzeren stecken fast ganz im längeren, Zahlen (Kurs 1 / Kurs 2) stimmen überein. */
export function sameTitle(a: string, b: string): boolean {
  const [x, y] = [tokens(a), tokens(b)];
  if (!x.size || !y.size) return letters(a) === letters(b);
  const nums = (t: Set<string>) => [...t].filter((w) => /^\d+$/.test(w)).sort().join(",");
  if (nums(x) && nums(y) && nums(x) !== nums(y)) return false;
  const [small, big] = x.size <= y.size ? [x, y] : [y, x];
  const hit = [...small].filter((w) => big.has(w)).length;
  return hit / small.size >= 0.8 && hit / big.size >= 0.5;
}

/**
 * Bekannter Termin derselben Quelle am selben Tag? Zuerst nach Titel (Ort darf nicht widersprechen, eine der Zeiten darf fehlen), dann
 * nach gleicher Startzeit und gleichem Ort. `touched` = Termine, die dieselbe Seite schon geliefert hat: zwei Einträge einer Seite
 * sind zwei Angebote, auch wenn Ort und Zeit gleich sind.
 */
export function findSame(row: Omit<Seen, "id">, known: Seen[], touched: Set<string>): Seen | null {
  const place = (e: { venue_name?: string | null; locality?: string | null }) => letters(e.venue_name || e.locality || "");
  const at = (e: { starts_at: string }) => new Date(e.starts_at).getTime();
  const places = (e: { venue_name?: string | null; locality?: string | null }) => [e.venue_name, e.locality].filter(Boolean).map((v) => letters(v!));
  const fits = (e: Seen) => {
    const [a, b] = [places(row), places(e)];
    return !a.length || !b.length || a.some((v) => b.some((w) => v.includes(w) || w.includes(v)));
  };
  const free = known.filter((e) => !touched.has(e.id));
  return free.find((e) => sameTitle(e.title, row.title) && fits(e) && (at(e) === at(row) || e.all_day || row.all_day))
    ?? free.find((e) => e.status !== "rejected" && at(e) === at(row) && !!place(row) && place(e) === place(row))
    ?? null;
}

const CANTONS = new Set("AG AI AR BE BL BS FR GE GL GR JU LU NE NW OW SG SH SO SZ TG TI UR VD VS ZG ZH".split(" "));

/** Erster gültiger Kanton. "CH" (Quelle für die ganze Schweiz) ist keiner: sonst fehlt der Termin auf allen Kantonsseiten. */
export function cantonOrNull(...values: (string | null | undefined)[]): string | null {
  return values.find((v) => CANTONS.has(v ?? "")) ?? null;
}

const TOWNS: Record<string, string> = {
  zurich: "Zürich", zuerich: "Zürich", zurigo: "Zürich", geneva: "Genève", genf: "Genève", geneve: "Genève", ginevra: "Genève",
  berne: "Bern", berna: "Bern", bâle: "Basel", bale: "Basel", basle: "Basel", basilea: "Basel",
  lucerne: "Luzern", lucerna: "Luzern", zoug: "Zug", zugo: "Zug",
  "st.gallen": "St. Gallen", "st gallen": "St. Gallen", "sankt gallen": "St. Gallen", yverdon: "Yverdon-les-Bains",
};

/** Ein Ort, eine Schreibweise. «Zurich» neben «Zürich» ergibt zwei Ortsseiten mit derselben Adresse und bricht den Build von daycamp.ch ab. */
export function townName(town: string | null | undefined): string | null {
  const name = town?.trim();
  return name ? TOWNS[name.toLowerCase()] ?? name : null;
}

const KEEP = ["venue_name", "address", "zip", "locality", "canton", "camp_kind", "day_start", "day_end"];

/** Beim Aktualisieren: Ort, Camp-Art und Tageszeiten nie mit «unbekannt» überschreiben. Sie sind oft von Hand ergänzt. */
export function keepKnown<T extends Record<string, unknown>>(update: T): Partial<T> {
  return Object.fromEntries(Object.entries(update).filter(([k, v]) => v != null || !KEEP.includes(k))) as Partial<T>;
}
