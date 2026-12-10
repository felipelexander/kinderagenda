// node --experimental-strip-types --test supabase/functions/_shared/schoolLevels.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { levelsFromQuote as L } from "./schoolLevels.ts";

test("Klassen der Deutschschweiz", () => {
  assert.deepEqual(L("Angebot für die 3.–6. Klasse"), ["unterstufe", "mittelstufe"]);
  assert.deepEqual(L("für Schulklassen der 4. bis 6. Klasse"), ["mittelstufe"]);
  assert.deepEqual(L("Workshop für die 5. Klasse"), ["mittelstufe"]);
  assert.deepEqual(L("ab der 7. Klasse"), ["oberstufe"]);
  assert.deepEqual(L("Klassen 1-3"), ["unterstufe"]);
});

test("Stufen mit Namen", () => {
  assert.deepEqual(L("Führungen für Kindergarten und Unterstufe"), ["kindergarten", "unterstufe"]);
  assert.deepEqual(L("Für Primarschulen"), ["unterstufe", "mittelstufe"]);
  assert.deepEqual(L("Oberstufe und Sekundarstufe II"), ["oberstufe", "sek2"]);
  assert.deepEqual(L("Angebote für Gymnasien und Berufsschulen"), ["sek2"]);
  assert.deepEqual(L("für alle Schulstufen"), ["kindergarten", "unterstufe", "mittelstufe", "oberstufe", "sek2"]);
});

test("Mittelstufe ist nicht Mittelschule", () => {
  assert.deepEqual(L("Mittelstufe"), ["mittelstufe"]);
  assert.deepEqual(L("Mittelschulen"), ["sek2"]);
});

test("Zyklen und Romandie", () => {
  assert.deepEqual(L("Lehrmittel für den Zyklus 2"), ["unterstufe", "mittelstufe"]);
  assert.deepEqual(L("pour les classes de 5H à 8H"), ["unterstufe", "mittelstufe"]);
  assert.deepEqual(L("élèves du cycle 3"), ["oberstufe"]);
  assert.deepEqual(L("visites pour les écoles primaires"), ["unterstufe", "mittelstufe"]);
});

test("Uhrzeiten und Alter zählen nicht", () => {
  assert.deepEqual(L("Visites pour écoles de 9h à 11h"), []);
  assert.deepEqual(L("Für Kinder ab 8 Jahren"), []);
  assert.deepEqual(L("Schulklassen sind herzlich willkommen"), []);
  assert.deepEqual(L(""), []);
  assert.deepEqual(L(null), []);
});

test("Spannen zwischen Stufen", () => {
  assert.deepEqual(L("vom Kindergarten bis zur Mittelstufe"), ["kindergarten", "unterstufe", "mittelstufe"]);
  assert.deepEqual(L("Unterstufe - Oberstufe"), ["unterstufe", "mittelstufe", "oberstufe"]);
  assert.deepEqual(L("Kindergarten und Mittelstufe"), ["kindergarten", "mittelstufe"]);
  assert.deepEqual(L("Kindergarten bis Mittelschule"), ["kindergarten", "unterstufe", "mittelstufe", "oberstufe", "sek2"]);
});
