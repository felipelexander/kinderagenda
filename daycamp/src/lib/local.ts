import { cantonName, slugify } from "../../../src/lib/i18n";
import { inLang, MIN_PER_PAGE, type DayCamp } from "./data";
import { day } from "./discover";
import type { DcLang } from "./site";

const edk="https://edudoc.ch/record/240657/files/Schulferien_2027.pdf";
const geneva="https://www.ge.ch/vacances-scolaires-jours-feries/vacances-scolaires-2026-2027";
const vaud="https://www.vd.ch/formation/jours-feries-et-vacances-scolaires/jours-feries-et-vacances-scolaires-2027";
const seasons = {
  winter:["Sportferien","Vacances de février"],
  spring:["Frühlingsferien","Vacances de printemps"],
  summer:["Sommerferien","Vacances d’été"],
  autumn:["Herbstferien","Vacances d’automne"],
};
type Period = { canton:string; town?:string; season:keyof typeof seasons; start:string; end:string; source:string };
function period(canton:string,season:Period["season"],start:string,end:string,source=edk,town?:string):Period {
  return {canton,season,start:"2027-"+start,end:"2027-"+end,source,town};
}
// Only use confirmed school calendars. Dates vary by municipality, notably in Zurich.
const periods = [
  period("ZH","winter","02-15","02-26","https://www.stadt-zuerich.ch/schulferien","Zürich"),
  period("BS","winter","02-06","02-21"),
  period("GE","winter","02-15","02-19",geneva),
  period("GE","spring","03-26","04-09",geneva),
  period("VD","spring","03-26","04-11",vaud),
  period("VD","summer","07-03","08-22",vaud),
  period("VD","autumn","10-09","10-24",vaud),
  period("TI","summer","06-17","08-29"),
  period("ZG","summer","07-03","08-15"),
  period("SG","summer","07-10","08-15"),
  period("LU","summer","07-03","08-15"),
  period("JU","autumn","10-02","10-17"),
  period("BE","summer","07-03","08-15"),
];
const names:Record<string,[string,string]> = {
  "Genève":["Genf","Genève"],"Zürich":["Zürich","Zurich"],"Basel":["Basel","Bâle"],
  "Bern":["Bern","Berne"],"Zug":["Zug","Zoug"],"Luzern":["Luzern","Lucerne"],
};
function townName(town:string,lang:DcLang) {
  return names[town]?.[lang==="fr"?1:0] || town;
}
export type LocalPage = {
  id:string; slug:string; path:string; canton:string; town?:string; name:string;
  period?:Period; season?:string; heading:string; camps:DayCamp[]; count:number;
};
export const countDates = (camps:DayCamp[]) => camps.reduce((n,c)=>n+(c.dates?.length||1),0);

// Keep only matching dates and use the correct registration link for each series.
function during(camps:DayCamp[], p:Period) {
  return camps.flatMap(c=>{
    const dates=(c.dates?.length ? c.dates : [c]).filter(d=>
      day(d.starts_at)>=p.start && day(d.ends_at || d.starts_at)<=p.end);
    if (!dates.length) return [];
    const d=dates[0];
    return [{...c,starts_at:d.starts_at,ends_at:d.ends_at,source_url:d.source_url,
      registration_url:d.registration_url,dates:c.dates?.length ? dates : undefined}];
  }).sort((a,b)=>a.starts_at.localeCompare(b.starts_at));
}
const cache=new WeakMap<DayCamp[],Partial<Record<DcLang,LocalPage[]>>>();
export function localPages(all:DayCamp[],lang:DcLang) {
  const cached=cache.get(all) || {};
  if (cached[lang]) return cached[lang]!;
  const pages:LocalPage[]=[];
  const fr=lang==="fr";
  const prefix=fr?"/fr/lieu/":"/ort/";
  const list=inLang(all,lang);
  function add(camps:DayCamp[],code:string,town?:string,p?:Period,combined=false) {
    const count=countDates(camps);
    if (count<MIN_PER_PAGE) return;
    const name=town ? townName(town,lang) : (fr?"Canton de ":"Kanton ")+cantonName(lang,code);
    const season=p ? seasons[p.season][fr?1:0]+" "+p.start.slice(0,4) : undefined;
    const suffix=season && !combined ? "-"+slugify(season) : "";
    const slug=(town ? slugify(name)+"-"+code.toLowerCase() : (fr?"canton-":"kanton-")+code.toLowerCase())+suffix;
    const heading=town ? (fr?"Camps de jour à ":"Daycamps in ")+name : (fr?"Camps de jour · ":"Daycamps · ")+name;
    pages.push({id:[code,town,p&&!combined?p.start:""].join("|"),slug,path:prefix+slug,
      canton:code,town,name,period:p,season,heading:season ? heading+" – "+season : heading,camps,count});
  }
  for (const code of new Set(list.map(c=>c.canton))) {
    if (!code) continue;
    const regional=list.filter(c=>c.canton===code);
    const calendars=periods.filter(p=>p.canton===code);
    for (const town of new Set(regional.map(c=>c.locality))) {
      if (!town) continue;
      const local=regional.filter(c=>c.locality===town);
      if (countDates(local)<MIN_PER_PAGE) continue;
      const groups=calendars.filter(p=>!p.town || p.town===town).map(p=>({p,camps:during(local,p)}));
      const whole=groups.find(g=>countDates(g.camps)===countDates(local));
      add(local,code,town,whole?.p,true);
      if (!whole) for (const g of groups) add(g.camps,code,town,g.p);
    }
    for (const p of calendars.filter(p=>!p.town)) {
      const subset=during(regional,p);
      if (new Set(subset.map(c=>c.locality).filter(Boolean)).size>=2 && countDates(subset)<countDates(regional))
        add(subset,code,undefined,p);
    }
  }
  cached[lang]=pages.sort((a,b)=>a.name.localeCompare(b.name,lang)||a.slug.length-b.slug.length);
  cache.set(all,cached);
  return pages;
}
