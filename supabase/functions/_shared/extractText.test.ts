// node --test supabase/functions/_shared/extractText.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { ageRange, cantonOrNull, dateSupport, decodeEntities, endOrNull, evidenceOnPage, findSame, keepKnown, sameTitle, splitText, townName } from "./extractText.ts";

test("numerische und benannte Entitäten", () => {
  assert.equal(decodeEntities("15.&#8211;19.&nbsp;Februar &ccedil;a &#x2013; Fe&shy;rien"), "15.–19. Februar ça – Ferien");
  assert.equal(decodeEntities("&unbekannt;&#0;"), "  ");
});
test("Zitat trotz anderer Striche, Umbrüche und Links erkannt", () => {
  const page = "Sportferien\nWoche 1: 15. – 19. Februar 2027 [https://x.ch/a?b=2028]\nKinder 6–12";
  assert.ok(evidenceOnPage("Woche 1: 15.-19. Februar 2027", page));
  assert.ok(evidenceOnPage("19. Februar 2027 Kinder 6-12", page));
});
test("falsches Datum bleibt unbelegt", () => {
  const page = "Woche 1: 15.–19. Februar 2027";
  assert.ok(!evidenceOnPage("5.–19. Februar 2027", page));
  assert.ok(!evidenceOnPage("15.–19. Februar 2028", page));
  assert.ok(!evidenceOnPage("15.–19. Februar 202", page));
  assert.ok(!evidenceOnPage("Februar", page));
  assert.ok(!evidenceOnPage(null, page));
  assert.ok(!evidenceOnPage("2028", "Termin [https://x.ch/2028]"));
});
test("Ende vor Anfang wird unbekannt", () => {
  assert.equal(endOrNull("2027-02-01T20:00:00+01:00", "2027-02-01T02:00:00+01:00"), null);
  assert.equal(endOrNull("2027-02-01T20:00:00+01:00", "2027-02-01T22:00:00+01:00"), "2027-02-01T22:00:00+01:00");
  assert.equal(endOrNull("2027-02-01T20:00:00+01:00", null), null);
});
test("Alter nur, wenn es zusammenpasst", () => {
  assert.deepEqual(ageRange(6, 12), { min: 6, max: 12 });
  assert.deepEqual(ageRange(12, 6), { min: null, max: null });
  assert.deepEqual(ageRange(6, 99), { min: 6, max: null });
});
test("Teilen verliert keinen Text", () => {
  const t = Array.from({ length: 500 }, (_, i) => `Zeile ${i} Kurs`).join("\n");
  const [a, b] = splitText(t)!;
  assert.ok(t.startsWith(a) && t.endsWith(b) && a.length + b.length >= t.length);
  assert.equal(splitText("kurz"), null);
});
test("Datum: Jahr, Wochentag und Monat", () => {
  const d = (e: string, date: string, extra = "") => dateSupport(e, date, `${extra}\n${e}\nEnde`);
  assert.equal(d("15.–19. Februar 2027", "2027-02-15"), "strong");
  assert.equal(d("15.02.27 bis 19.02.27", "2027-02-15"), "strong");
  assert.equal(d("du 15 au 19 février 2027", "2027-02-15"), "strong");
  assert.equal(d("1er mars 2027", "2027-03-01"), "strong");
  assert.equal(d("Mo 15. Februar, 9 Uhr", "2027-02-15"), "strong");
  assert.equal(d("mar 16 mars", "2027-03-16"), "strong");
  assert.equal(d("So 3.5. Frau Gerolds Garten", "2027-05-03", "Programm 2027"), "none"); // 3.5.2027 ist ein Montag
  assert.equal(d("15.–19. Februar", "2027-02-15"), "none");
  assert.equal(d("15.–19. Februar", "2027-02-15", "© 2027 Verein"), "none");
  assert.equal(d("15.–19. Februar", "2027-02-15", "Ferienkurse 2027"), "weak");
  assert.equal(d("15.–19. Februar 2026", "2027-02-15", "Ferienkurse 2027"), "none");
  assert.equal(d("Kinder 6-12 Jahre", "2027-02-15", "2027"), "none");
  assert.equal(d("am 3. um 10 Uhr", "2027-03-03", "2027"), "none");
  assert.equal(d("15. März 2027", "2027-02-15"), "none");
});

test("gleicher Titel in anderer Schreibweise", () => {
  assert.ok(sameTitle("Zirkuswoche Frühling", "Zirkuswoche – Frühling 2027"));
  assert.ok(!sameTitle("Kletterkurs 1", "Kletterkurs 2"));
  assert.ok(!sameTitle("Fussballcamp Zug", "Tenniscamp Zug"));
});

test("bekannter Termin wird erkannt, verschiedene Camps bleiben getrennt", () => {
  const T = "2027-02-15T08:00:00.000Z", DAY = "2027-02-14T23:00:00.000Z";
  const a = { id: "a", title: "Fussballcamp", starts_at: T, all_day: false, venue_name: "Halle", locality: "Zug", status: "published" };
  const row = { title: "Tenniscamp", starts_at: T, all_day: false, venue_name: "Halle", locality: "Zug" };
  assert.equal(findSame(row, [a], new Set(["a"])), null); // dieselbe Seite nennt beide
  assert.equal(findSame(row, [a], new Set())?.id, "a"); // andere Seite, gleicher Ort und Zeit: bisherige Regel
  assert.equal(findSame({ title: "Fussballcamp 2027", starts_at: DAY, all_day: true, locality: "Zug" }, [a], new Set())?.id, "a");
  assert.equal(findSame({ title: "Fussballcamp", starts_at: DAY, all_day: true, locality: "Bern" }, [a], new Set()), null);
  assert.equal(findSame({ title: "Fussballcamp", starts_at: T, all_day: false }, [{ ...a, status: "rejected" }], new Set())?.id, "a"); // Abgelehntes nicht neu anlegen
});

test("CH ist kein Kanton", () => {
  assert.equal(cantonOrNull("CH", "CH"), null);
  assert.equal(cantonOrNull("CH", "ZH"), "ZH");
  assert.equal(cantonOrNull("BE", "ZH"), "BE");
});

test("Orte haben nur eine Schreibweise", () => {
  assert.equal(townName("Zurich"), "Zürich");
  assert.equal(townName(" Geneva "), "Genève");
  assert.equal(townName("Zürich"), "Zürich");
  assert.equal(townName("Bernex"), "Bernex");
  assert.equal(townName(""), null);
});
test("Aktualisieren: Unbekanntes überschreibt Ort und Camp-Art nicht", () => {
  assert.deepEqual(keepKnown({ locality: null, camp_kind: null, day_start: "09:00", price_chf: null }), { day_start: "09:00", price_chf: null });
  assert.deepEqual(keepKnown({ locality: "Sion" }), { locality: "Sion" });
  assert.equal(townName("St.Gallen"), "St. Gallen");
  assert.equal(townName("Yverdon"), "Yverdon-les-Bains");
});
