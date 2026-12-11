import { test } from "node:test";
import assert from "node:assert/strict";
import { classify } from "./osmClassify.ts";

test("Spielplätze, Abenteuerspielplätze, private ausgeschlossen", () => {
  assert.equal(classify({ leisure: "playground" }), "playground");
  assert.equal(classify({ leisure: "playground", name: "Robinsonspielplatz Heuried" }), "adventure_playground");
  assert.equal(classify({ leisure: "playground", name: "Place de jeux d'aventure" }), "adventure_playground");
  assert.equal(classify({ leisure: "playground", access: "private" }), null);
  assert.equal(classify({ leisure: "playground", access: "customers" }), null);
});
test("Feuerstellen", () => {
  assert.equal(classify({ leisure: "firepit" }), "firepit");
  assert.equal(classify({ amenity: "bbq" }), "firepit");
});
test("Bäder drinnen und draussen", () => {
  assert.equal(classify({ leisure: "swimming_area", name: "Strandbad Mythenquai" }), "swim_outdoor");
  assert.equal(classify({ amenity: "public_bath", name: "Hallenbad City" }), "swim_indoor");
  assert.equal(classify({ leisure: "sports_centre", sport: "swimming", indoor: "yes" }), "swim_indoor");
  assert.equal(classify({ leisure: "sports_centre", sport: "tennis" }), null);
  assert.equal(classify({ leisure: "water_park" }), "water_park");
});
test("Skateparks und Pumptracks, BMX-Rennbahn nicht", () => {
  assert.equal(classify({ leisure: "pitch", sport: "skateboard" }), "skatepark");
  assert.equal(classify({ leisure: "track", sport: "bmx", name: "Pumptrack Wil" }), "pumptrack");
  assert.equal(classify({ leisure: "track", sport: "bmx" }), null);
});
test("FKK und Geschäfte ausgeschlossen", () => {
  assert.equal(classify({ leisure: "swimming_area", name: "Badestelle Choller FKK" }), null);
  assert.equal(classify({ leisure: "swimming_area", nudism: "yes" }), null);
  assert.equal(classify({ shop: "sports", sport: "skateboard", name: "Decathlon" }), null);
});
