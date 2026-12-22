// Futurekids-Feriencamps von futurekids.io lesen (Bubble-App, Inhalte erst im Browser).
// Der Import kinderagenda-extract findet dort nichts; die Camps werden deshalb von Hand eingetragen
// (events.dedupe_key 'daycamp:verified:futurekids-…', own_offer = true). Philipp 22.12.2026: «Trag die Sommercamps nach».
//
//   node daycamp/tools/futurekids-camps.cjs list [Ort …]       → JSON: alle Camps pro Ort (Datum, Zeit, Alter, Titel)
//   node daycamp/tools/futurekids-camps.cjs links <Ort> <TT.MM> → JSON: Anmeldelink jedes Camps, das an diesem Tag beginnt
//
// Braucht Playwright (vorinstalliert) und im Netz: futurekids.io, 65edfd863339dd733c8d7ec9cf3d33ab.cdn.bubble.io,
// notifier-rs.api.us-west-2.bubble.io. Orte wie in der Ortsauswahl der Website.
const { chromium } = require("playwright");
const CITIES = ["Basel","Bern","Brugg","Fribourg","Genève","Lausanne","Luzern-Lucerne","Montreux","Neuchâtel","Nyon","Sion","Windisch","Winterthur","Yverdon","Zug","Zürich"];
const page = async (b, city) => {
  const p = await b.newPage({ locale: "de-CH" });
  await p.goto("https://futurekids.io/activities/stages-vacances?city=" + encodeURIComponent(city) + "&online=", { waitUntil: "load", timeout: 90000 });
  await p.waitForTimeout(12000);
  for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 3000); await p.waitForTimeout(700); }
  return p;
};
const RE = /(\d+)-(\d+) ans\n(?:[^\n]*CHF[^\n]*\n)+([^\n]+)\nDu (\d\d\.\d\d) au (\d\d\.\d\d) \/\s+([\d:]+)-([\d:]+)\n\s*([^\n]*)/g;
(async () => {
  const [mode, ...args] = process.argv.slice(2);
  const b = await chromium.launch();
  if (mode === "list") {
    const out = [];
    for (const city of args.length ? args : CITIES) {
      const p = await page(b, city);
      const t = await p.evaluate(() => document.body.innerText);
      const price = (s) => (s.match(/(\d+) CHF/) || [])[1];
      for (const m of t.matchAll(RE)) out.push({ city, start: m[4], end: m[5], from: m[6], to: m[7], ageMin: +m[1], ageMax: +m[2], title: m[3].trim(), venue: m[8].trim(), price: +price(m[0]) || null });
      await p.close();
    }
    console.log(JSON.stringify(out, null, 1));
  } else if (mode === "links") {
    const [city, date] = args, out = [];
    for (let k = 0; ; k++) {
      const p = await page(b, city);
      const btns = p.getByText("Détails & Inscriptions", { exact: true });
      const n = await btns.count(), hits = [];
      for (let i = 0; i < n; i++) {
        const card = await btns.nth(i).evaluate((el) => { let e = el; for (let j = 0; j < 6 && e; j++) { if (/Du \d\d\.\d\d au/.test(e.innerText) && e.innerText.length < 400) return e.innerText; e = e.parentElement; } return ""; });
        if (card.includes("Du " + date)) hits.push([i, card.replace(/\s+/g, " ")]);
      }
      if (k >= hits.length) { await p.close(); break; }
      const [popup] = await Promise.all([p.waitForEvent("popup", { timeout: 8000 }).catch(() => null), btns.nth(hits[k][0]).click()]);
      await p.waitForTimeout(5000);
      out.push({ card: hits[k][1], url: popup ? popup.url() : p.url() });
      await p.close();
    }
    console.log(JSON.stringify(out, null, 1));
  } else console.error("Aufruf: list [Ort …] | links <Ort> <TT.MM>");
  await b.close();
})();
