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
