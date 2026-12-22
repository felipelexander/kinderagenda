// Run after the production Astro build; inspect every rendered camp detail page.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import assert from "node:assert/strict";

const root = process.argv[2] || "dist-daycamp";
const site = "https://daycamp.ch";
const langs = ["de","fr","en","it"];
const counts = Object.fromEntries(langs.map(l=>[l,{pages:0,events:0,groups:0,noEvent:0,sessions:0}]));
const errors = [];
const xml = readFileSync(join(root,"sitemap.xml"),"utf8");

function pageFile(url) {
  const path = decodeURIComponent(new URL(url).pathname).replace(/^\//,"");
  return join(root,path+".html");
}
function walk(path) {
  if (!existsSync(path)) return [];
  return readdirSync(path,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(path,e.name)):[join(path,e.name)]);
}
for (const lang of langs) {
  const folder = join(root,lang==="de"?"":lang,"camp");
  for (const file of walk(folder).filter(p=>p.endsWith(".html"))) {
    counts[lang].pages++;
    if (file.endsWith("/session.html")) counts[lang].sessions++;
    try {
      const html = readFileSync(file,"utf8");
      const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/)?.[1];
      assert.ok(canonical,"missing canonical");
      const items = Array.from(html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
        m=>JSON.parse(m[1])).flatMap(x=>x["@graph"]??[x]);
      const events = items.filter(x=>x["@type"]==="Event");
      assert.ok(events.length<=1,"more than one Event on a leaf page");
      if (!events.length) {
        const group = items.find(x=>x["@type"]==="ItemList");
        if (group) {
          counts[lang].groups++;
          for (const item of group.itemListElement) {
            assert.ok(item.url.endsWith("/session"),"group member must have a session URL");
            assert.ok(existsSync(pageFile(item.url)),"missing session detail: "+item.url);
          }
        } else counts[lang].noEvent++;
        continue;
      }
      counts[lang].events++;
      const e = events[0];
      assert.equal(e.url,canonical,"event URL must match canonical");
      assert.equal(e["@id"],canonical+"#event");
      assert.ok(e.name && /^\d{4}-\d\d-\d\d$/.test(e.startDate),"missing name or start date");
      assert.ok(!e.endDate||e.endDate>=e.startDate,"invalid dates");
      assert.equal(e.eventStatus,"https://schema.org/EventScheduled");
      assert.equal(e.location?.["@type"],"Place");
      assert.equal(e.location?.address?.["@type"],"PostalAddress");
      assert.ok(e.location.address.addressLocality&&(e.location.name||e.location.address.streetAddress),"insufficient location evidence");
      const image = new URL(e.image);
      assert.equal(image.origin,site);
      assert.ok(existsSync(join(root,decodeURIComponent(image.pathname).replace(/^\//,""))),"missing image asset");
      if (e.offers) {
        assert.ok(/^https?:\/\//.test(e.offers.url),"invalid booking URL");
        assert.ok(Number.isFinite(e.offers.price)&&e.offers.price>=0,"invalid offer price");
        assert.equal(e.offers.priceCurrency,"CHF");
      }
    } catch (err) { errors.push(relative(root,file)+": "+err.message); }
  }
}
for (const [,url] of xml.matchAll(/<loc>([^<]+\/camp\/[^<]+\/session)<\/loc>/g)) {
  if (!existsSync(pageFile(url))) errors.push("Sitemap session missing: "+url);
}
console.log(JSON.stringify(counts,null,2));
if (errors.length) {
  console.error(errors.slice(0,30).join("\n"));
  throw new Error(errors.length+" invalid camp markup/page(s)");
}
