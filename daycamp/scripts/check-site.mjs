// Verify all canonical production URLs and their rendered links/metadata.
// Aliases may deliberately canonicalize to another URL; they are not in the sitemap.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const root=process.argv[2] || "dist-daycamp";
const origin="https://daycamp.ch";
const xml=readFileSync(join(root,"sitemap.xml"),"utf8");
const decode=s=>s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],decode(m[2])]));
const file=url=>{const p=decodeURIComponent(new URL(url).pathname).replace(/^\//,"");return join(root,p?p+".html":"index.html")};
const urls=new Map();
for(const [,item] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const url=decode(item.match(/<loc>([^<]+)<\/loc>/)[1]);
  assert.ok(!urls.has(url),"Duplicate sitemap URL "+url);
  urls.set(url,Object.fromEntries([...item.matchAll(/<xhtml:link\b[^>]+>/g)].map(m=>{const a=attrs(m[0]);return [a.hreflang,a.href]})));
}
if (!urls.size) { console.log("Empty demo sitemap; production SEO checks skipped."); process.exit(0); }
const errors=[];
const languages={};
const linkExists=url=>{
  const p=new URL(url);
  if(p.origin!==origin)return true;
  const asset=join(root,decodeURIComponent(p.pathname).replace(/^\//,""));
  return existsSync(file(url)) || (existsSync(asset)&&statSync(asset).isFile()) || existsSync(join(asset,"index.html"));
};
for(const [url,alternates] of urls) {
  try {
    const html=readFileSync(file(url),"utf8");
    const tags=[...html.matchAll(/<(?:html|link|meta)\b[^>]*>/g)].map(m=>attrs(m[0]));
    const lang=tags[0].lang;
    const prefix=new URL(url).pathname.split("/")[1];
    const expected=(["en","fr","it"].includes(prefix)?prefix:"de")+"-CH";
    assert.equal(lang,expected,"Wrong language");
    languages[lang]=(languages[lang]??0)+1;
    assert.deepEqual(tags.filter(a=>a.rel==="canonical").map(a=>a.href),[url],"Wrong canonical");
    assert.ok(/<title>[^<]+<\/title>/.test(html),"Missing title");
    assert.ok(tags.some(a=>a.name==="description"&&a.content?.trim()),"Missing description");
    assert.equal([...html.matchAll(/<h1(?:\s|>)/g)].length,1,"Expected one H1");
    assert.ok(!tags.some(a=>a.name==="robots"&&a.content?.includes("noindex")),"Noindex URL in sitemap");
    const links=Object.fromEntries(tags.filter(a=>a.rel==="alternate"&&a.hreflang&&a.hreflang!=="x-default").map(a=>[a.hreflang,a.href]));
    assert.deepEqual(links,alternates,"Hreflang differs from sitemap");
    for(const [language,target] of Object.entries(links)) {
      assert.equal(urls.get(target)?.[lang],url,"Non-reciprocal hreflang "+language);
    }
    for(const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/g)) {
      const target=new URL(decode(m[1]),url);
      assert.ok(linkExists(target.href),"Missing internal link "+target.href);
    }
  } catch(error) { errors.push(url+": "+error.message); }
}
for(const [path,lang] of [["/","de"],["/fr","fr"],["/en","en"],["/it","it"]]) {
  try {
    const html=readFileSync(file(origin+path),"utf8");
    const catalog=readFileSync(file(origin+"/catalog/"+lang),"utf8");
    const payload=catalog.match(/<script\b[^>]*id="camp-data"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    const entries=JSON.parse(payload);
    for(const key of ["fussball","basketball","ski","programmieren"]) {
      const chip=[...html.matchAll(/<button\b[^>]*data-topic="([^"]+)"[^>]*>/g)].find(m=>m[1]===key);
      assert.ok(chip,"Missing topic button "+key);
    }
    assert.ok(entries.every(c=>c.periods.every(p=>{const keys=(p.variant??c).topics;return !keys.includes("programmieren")||keys.includes("computercamps")})),"Coding must also appear under computer camps");
    assert.ok(entries.every(c=>c.periods.every(p=>Array.isArray((p.variant??c).topics))),"Missing session topics");
  } catch(error) {errors.push(path+": "+error.message)}
}
console.log("Verified sitemap pages:",urls.size,languages);
if (errors.length) { console.error(errors.slice(0,25).join("\n")); throw new Error(errors.length+" site check failure(s)"); }

// Keep the public machine-readable directory and dated entries consistent.
const directory=readFileSync(join(root,"llms.txt"),"utf8");
for(const [,href] of directory.matchAll(/\]\((https:\/\/daycamp\.ch\/[^)]+)\)/g)){
  if(href===origin+"/providers.json")assert.ok(Array.isArray(JSON.parse(readFileSync(join(root,"providers.json"),"utf8")).providers));
  else if(href!==origin+"/sitemap.xml")assert.ok(urls.has(href),"Unlisted directory URL "+href);
}
for(const [,date] of xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)){
  assert.ok(Date.parse(date)<=Date.now(),"Invalid sitemap date "+date);
}
for(const slug of ["ferienplaner","fr/planificateur","en/holiday-planner","it/pianificatore"]){
  const page=readFileSync(join(root,slug+".html"),"utf8");
  if(!page.includes('id="family-data">[]'))assert.match(page,/<details[^>]*>[\s\S]*href="[^"]*\/camp\//);
}
