// Zuordnung eines OpenStreetMap-Objekts zu einer FamilyMap-Art (kinderagenda-osm). Reine Regel, Tests daneben.

export type Kind = "playground" | "adventure_playground" | "firepit" | "swim_outdoor" | "swim_indoor" | "water_park" | "skatepark" | "pumptrack";

const ADVENTURE = /abenteuer|robinson|bauspielplatz|aventure|avventura/i;
const PUMP = /pump ?track/i;
const INDOOR = /hallenbad|piscine couverte|coperta|indoor|hallen|thermal|therme|bains? thermaux|terme/i;

/** Ordnet ein OSM-Objekt einer Art zu, oder null (privat, unpassend). Reine Regel, ohne Netz. */
export function classify(t: Record<string, string>): Kind | null {
  if (/^(private|no|customers|delivery)$/.test(t.access ?? "")) return null;
  const name = t.name ?? "";
  // FKK-Plätze und Geschäfte (z. B. ein Sportgeschäft mit sport=skateboard) gehören nicht auf eine Familienseite
  if (/^(yes|designated|customary)$/.test(t.nudism ?? "") || /\bFKK\b|naturis|nudis/i.test(name)) return null;
  if (t.shop) return null;
  if (PUMP.test(name) || /pump_?track/.test(t.sport ?? "") || t.bmx === "pump_track" || t.cycling === "pump_track") return "pumptrack";
  if (/skateboard/.test(t.sport ?? "")) return "skatepark";
  if (t.leisure === "playground") return ADVENTURE.test(name) || t.playground === "adventure" ? "adventure_playground" : "playground";
  if (t.leisure === "firepit" || t.amenity === "bbq") return "firepit";
  if (t.leisure === "water_park") return "water_park";
  if (t.leisure === "swimming_area") return "swim_outdoor";
  if (t.amenity === "public_bath" || t.leisure === "sports_centre" || t.leisure === "swimming_pool") {
    if (t.leisure === "sports_centre" && !/swimming/.test(t.sport ?? "")) return null;
    return t.indoor === "yes" || t.covered === "yes" || INDOOR.test(name) ? "swim_indoor" : "swim_outdoor";
  }
  if (/bmx/.test(t.sport ?? "")) return null; // BMX-Rennbahnen ohne Pumptrack sind nicht für Kinder gedacht
  return null;
}

