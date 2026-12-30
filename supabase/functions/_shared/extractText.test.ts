// node --test supabase/functions/_shared/extractText.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { ageRange, decodeEntities, endOrNull, evidenceOnPage, splitText } from "./extractText.ts";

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
