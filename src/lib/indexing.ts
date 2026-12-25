import type { EventItem, Lang } from "./types";
import { summary } from "./i18n";
import { isCamp } from "./special";

// Welche Termin-Seiten Google indexieren soll (25.12.2026, Philipp: «Ja, mach beides»).
// Zwischen 15. und 22.12.2026 fiel familymap.ch von 3'120 auf 1'870 indexierte Seiten;
// 1'359 Seiten «Gecrawlt – zurzeit nicht indexiert». Ursache: rund 1'300 neue Termine in
// 20 Tagen, die Hälfte mit kurzem Text, 900 davon Camps, die auch auf daycamp.ch stehen.
// Viele dünne, fast gleiche Seiten ziehen die guten mit nach unten.
//
// - Camps: Hauptseite ist daycamp.ch → hier noindex.
// - Einzelner Termin mit weniger als MIN_TEXT Zeichen eigenem Text in der Sprache → noindex.
// - Serien (gleicher Titel und Ort, mehrere Termine oder wiederkehrend) bleiben indexiert:
//   Sie haben eine bleibende Adresse und sammeln Ranking über die Jahre (Mercatino Brione).
// Die Seiten bleiben erreichbar und verlinkt (Listen, Karte, Ortsseiten), nur nicht im Index
// und nicht in der Sitemap.
export const MIN_TEXT = 200;

export const eventIndexable = (e: EventItem, lang: Lang) => {
  const text = summary(e, lang);
  if (!text) return false;
  if (e.camp_kind || isCamp(e, lang)) return false;
  if (e.dates && e.dates.length > 1) return true;
  return text.length >= MIN_TEXT;
};
