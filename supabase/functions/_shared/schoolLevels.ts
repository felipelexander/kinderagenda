// Schulstufen aus einem wörtlichen Zitat der offiziellen Seite ablesen (für kinderagenda-schoolcheck).
//
// Die KI liefert nur das Zitat; welche Stufen gemeint sind, liest dieser Code selbst heraus. So steht keine Stufe
// in den Daten, die nicht ausdrücklich auf der Seite steht. Altersangaben ("ab 8 Jahren") zählen nicht als Stufe.
//
// Gerechnet wird in HarmoS-Jahren (1–2 Kindergarten, 3–8 Primarschule = 1.–6. Klasse, 9–11 Oberstufe = 7.–9. Klasse),
// 12 steht für die Sekundarstufe II. Eine Stufe gilt, wenn das Zitat mindestens ein Jahr daraus nennt.

export const LEVELS = ["kindergarten", "unterstufe", "mittelstufe", "oberstufe", "sek2"] as const;
export type Level = (typeof LEVELS)[number];

const BUCKET: Record<Level, [number, number]> = {
  kindergarten: [1, 2], unterstufe: [3, 5], mittelstufe: [6, 8], oberstufe: [9, 11], sek2: [12, 12],
};
const CYCLE: Record<string, [number, number]> = { "1": [1, 4], "2": [5, 8], "3": [9, 11] };

const WORDS: [RegExp, number, number][] = [
  [/\b(alle|samtliche) (schul)?stufen\b|\btous les (degres|niveaux)\b|\btutti i livelli\b/, 1, 12],
  [/\bkindergarten|\bkiga\b|\becole enfantine\b|\bscuola dell'infanzia\b/, 1, 2],
  [/\bunterstufe/, 3, 5],
  [/\bmittelstufe/, 6, 8],
  [/\bprimar(schule|stufe|schuler|klasse)|\becoles? primaires?\b|\bprimaires?\b|\bscuola (elementare|primaria)\b/, 3, 8],
  [/\boberstufe|\bsekundarstufe (i|1)\b|\bsek (i|1)\b|\bsekundarschul|\brealschul|\bsecondaire (i|1)\b|\bcycle d'orientation\b|\bscuola media\b/, 9, 11],
  [/\bsekundarstufe (ii|2)\b|\bsek (ii|2)\b|\bgymnasi|\bgymnase|\bmittelschul|\bkantonsschul|\bberufs(fach)?schul|\blycee|\bsecondaire (ii|2)\b|\bscuola superiore\b/, 12, 12],
];

export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’‘`´]/g, "'").replace(/[–—‑]/g, "-").replace(/\s+/g, " ").trim();
}

function add(set: Set<number>, from: number, to: number) {
  if (!(from >= 1 && to <= 12 && from <= to)) return;
  for (let y = from; y <= to; y++) set.add(y);
}

/** HarmoS-Jahre, die das Zitat ausdrücklich nennt. */
export function yearsFromText(text: string): Set<number> {
  const t = normalize(text);
  const years = new Set<number>();
  for (const [rx, a, b] of WORDS) if (rx.test(t)) add(years, a, b);

  // Spannen zwischen Stufennamen: "Kindergarten bis Mittelstufe", "Unterstufe - Oberstufe"
  const START: Record<string, number> = { kindergarten: 1, unterstufe: 3, primarschule: 3, primarstufe: 3, mittelstufe: 6, oberstufe: 9 };
  const END: Record<string, number> = { unterstufe: 5, mittelstufe: 8, primarschule: 8, primarstufe: 8, oberstufe: 11, gymnasium: 12, mittelschule: 12, kantonsschule: 12, "sekundarstufe ii": 12, "sek ii": 12 };
  for (const m of t.matchAll(/\b(kindergarten|unterstufe|primarschule|primarstufe|mittelstufe|oberstufe)\s*(?:-|bis(?: zur?| in die)?)\s*(unterstufe|mittelstufe|primarschule|primarstufe|oberstufe|gymnasium|mittelschule|kantonsschule|sekundarstufe ii|sek ii)/g)) {
    add(years, START[m[1]], END[m[2]]);
  }

  // Zyklus / cycle (Lehrplan 21, PER)
  for (const m of t.matchAll(/\b(?:zyklus|zyklen|cycles?)\s+([123])(?:\s*(?:-|und|et|bis|a|au)\s*([123]))?\b/g)) {
    add(years, CYCLE[m[1]][0], CYCLE[m[2] ?? m[1]][1]);
  }
  for (const m of t.matchAll(/\b([123])(?:er|e|\.)?\s*(?:zyklus|cycle)\b/g)) add(years, CYCLE[m[1]][0], CYCLE[m[1]][1]);

  // Klassen (Deutschschweiz): "3.–6. Klasse", "4. bis 6. Klasse", "5. Klasse", "ab der 4. Klasse", "Klassen 4-6"
  for (const m of t.matchAll(/\b(ab (?:der )?)?(\d)\.?\s*(?:(?:-|bis|und|or)\s*(\d)\.?\s*)?(?:klasse|kl\.|schuljahr)/g)) {
    const a = Number(m[2]), b = m[3] ? Number(m[3]) : a;
    if (a < 1 || b > 9) continue;
    add(years, a + 2, m[1] ? 11 : b + 2);
  }
  for (const m of t.matchAll(/\bklassen\s+(\d)\s*(?:-|bis)\s*(\d)\b/g)) {
    const a = Number(m[1]), b = Number(m[2]);
    if (a >= 1 && b <= 9) add(years, a + 2, b + 2);
  }
  // HarmoS-Jahre (Romandie): nur als Spanne nach einem Schulwort, damit Uhrzeiten ("de 9h a 11h") nicht zählen
  for (const m of t.matchAll(/\b(?:classes?|eleves|degres?|niveaux?|harmos)\s+(?:de\s+(?:la\s+)?)?(\d{1,2})\s*h?\s*(?:-|a|au)\s*(?:la\s+)?(\d{1,2})\s*h\b/g)) {
    add(years, Number(m[1]), Number(m[2]));
  }
  for (const m of t.matchAll(/\b(\d{1,2})h\s*-\s*(\d{1,2})h\s*harmos\b/g)) add(years, Number(m[1]), Number(m[2]));
  return years;
}

/** Schulstufen, die das Zitat nennt, in fester Reihenfolge. Leer, wenn keine Stufe ausdrücklich genannt ist. */
export function levelsFromQuote(quote: string | null | undefined): Level[] {
  if (!quote) return [];
  const years = yearsFromText(quote);
  return LEVELS.filter((l) => { const [a, b] = BUCKET[l]; for (let y = a; y <= b; y++) if (years.has(y)) return true; return false; });
}
