import {extraHolidays} from "./extraHolidays";
import { tr } from "./translate";
import { cantonName, slugify } from "../../../src/lib/i18n";
import { inLang, MIN_PER_PAGE, type DayCamp } from "./data";
import { day } from "./discover";
import type { DcLang } from "./site";

const edk="https://edudoc.ch/record/240657/files/Schulferien_2027.pdf";
const geneva="https://www.ge.ch/vacances-scolaires-jours-feries/vacances-scolaires-2026-2027";
const vaud="https://www.vd.ch/formation/jours-feries-et-vacances-scolaires/jours-feries-et-vacances-scolaires-2027";
export const seasons = {
  christmas:["Weihnachtsferien","Vacances de Noël","Christmas holidays","Vacanze di Natale"],
  winter:["Sportferien","Vacances de février","Winter break","Vacanze invernali"],
  spring:["Frühlingsferien","Vacances de printemps","Spring break","Vacanze di primavera"],
  summer:["Sommerferien","Vacances d’été","Summer holidays","Vacanze estive"],
  autumn:["Herbstferien","Vacances d’automne","Autumn break","Vacanze autunnali"],
};
export type Period = { region?:string; canton:string; town?:string; season:keyof typeof seasons; start:string; end:string; source:string };
function period(canton:string,season:Period["season"],start:string,end:string,source=edk,town?:string):Period {
  return {canton,season,start:"2027-"+start,end:"2027-"+end,source,town};
}
// Only use confirmed school calendars. Dates vary by municipality, notably in Zurich.
export const periods = [
  period("AR","spring","04-10","04-25"),
  period("AR","summer","07-10","08-15"),
  period("AR","autumn","10-09","10-24"),
  period("BL","winter","02-06","02-21"),
  period("BL","spring","03-20","04-04"),
  period("BL","summer","07-03","08-15"),
  period("BL","autumn","10-02","10-17"),
  period("BS","spring","03-20","04-04"),
  period("BS","summer","07-03","08-15"),
  period("BS","autumn","10-02","10-17"),
  period("GE","summer","07-03","08-25"),
  period("GE","autumn","10-23","10-31"),
  period("GL","winter","01-30","02-07"),
  period("GL","spring","04-01","04-18"),
  period("GL","summer","07-03","08-15"),
  period("GL","autumn","10-09","10-24"),
  period("JU","winter","02-13","02-21"),
  period("JU","spring","03-26","04-11"),
  period("JU","summer","07-03","08-15"),
  period("LU","winter","01-30","02-14"),
  period("LU","spring","03-26","04-11"),
  period("LU","autumn","09-25","10-10"),
  period("NE","winter","02-27","03-07"),
  period("NE","spring","03-26","04-11"),
  period("NE","summer","07-03","08-15"),
  period("NE","autumn","10-02","10-17"),
  period("NW","winter","01-30","02-14"),
  period("NW","spring","03-26","04-11"),
  period("NW","summer","07-03","08-15"),
  period("NW","autumn","09-25","10-10"),
  period("SG","spring","04-10","04-25"),
  period("SG","autumn","10-02","10-24"),
  period("SH","winter","01-30","02-14"),
  period("SH","spring","04-17","05-02"),
  period("SH","summer","07-10","08-15"),
  period("SH","autumn","10-02","10-24"),
  period("TI","winter","02-06","02-14"),
  period("TI","spring","03-26","04-04"),
  period("TI","autumn","10-30","11-07"),
  period("UR","winter","02-27","03-07"),
  period("UR","spring","05-01","05-17"),
  period("UR","summer","07-03","08-15"),
  period("UR","autumn","10-02","10-17"),
  period("VD","winter","02-06","02-14"),
  period("ZG","winter","02-06","02-21"),
  period("ZG","spring","04-17","05-02"),
  period("ZG","autumn","10-02","10-17"),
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
// Regional school systems and recommended dates are shown with scope notes only in the calendar.
export const schoolCalendar:Period[]=[...periods,...extraHolidays,
  period("AG","spring","04-10","04-25"),
  period("AG","summer","07-17","08-08"),
  period("AG","autumn","10-02","10-17"),
  period("AI","spring","04-10","04-25"),
  period("AI","summer","07-03","08-15"),
  period("AI","autumn","10-02","10-17"),
  period("BE","spring","04-10","04-25"),
  period("BE","autumn","09-25","10-17"),
  period("BE","spring","03-26","04-11"),
  period("BE","autumn","10-02","10-17"),
  period("FR","winter","02-06","02-14",edk,"Fribourg"),
  period("FR","spring","03-26","04-11",edk,"Fribourg"),
  period("FR","summer","07-10","08-25",edk,"Fribourg"),
  period("FR","autumn","10-16","11-01",edk,"Fribourg"),
  period("OW","winter","02-04","02-14",edk,"Engelberg"),
  period("OW","spring","03-26","04-11",edk,"Engelberg"),
  period("OW","summer","06-26","08-08",edk,"Engelberg"),
  period("OW","autumn","10-02","10-24",edk,"Engelberg"),
  period("SO","winter","02-06","02-21"),
  period("SO","spring","04-10","04-25"),
  period("SO","summer","07-10","08-15"),
  period("SO","autumn","10-02","10-24"),
  period("SZ","winter","02-27","03-07"),
  period("SZ","spring","05-01","05-16"),
  period("SZ","summer","07-10","08-15"),
  period("SZ","autumn","10-02","10-17"),
  period("TG","winter","01-30","02-07"),
  period("TG","spring","03-26","04-11"),
  period("TG","summer","07-10","08-15"),
  period("TG","autumn","10-09","10-24"),
  period("VS","winter","02-20","03-07"),
  period("VS","spring","05-01","05-09"),
  period("VS","summer","06-30","08-15"),
  period("VS","autumn","10-09","10-24"),
  period("VS","winter","02-06","02-14"),
  period("VS","spring","03-26","04-04"),
  period("VS","summer","06-26","08-18"),
  period("VS","autumn","10-14","10-24"),
  period("ZH","spring","04-24","05-09"),
  period("ZH","summer","07-17","08-22"),
  period("ZH","autumn","10-09","10-24"),
  period("GR","autumn","10-09","10-24"),
];
const names:Record<string,[string,string]> = {
  "Genève":["Genf","Genève"],"Zürich":["Zürich","Zurich"],"Basel":["Basel","Bâle"],
  "Bern":["Bern","Berne"],"Zug":["Zug","Zoug"],"Luzern":["Luzern","Lucerne"],
};
export function townName(town:string,lang:DcLang) {
  if(lang==="it"||lang==="en") return (lang==="en"?{"Genève":"Geneva","Zürich":"Zurich"}:{"Genève":"Ginevra","Zürich":"Zurigo","Bern":"Berna","Basel":"Basilea","Zug":"Zugo","Luzern":"Lucerna"})[town] || town;
  return names[town]?.[lang==="fr"?1:0] || town;
}
export type LocalPage = {
  id:string; slug:string; path:string; canton:string; town?:string; name:string;
  period?:Period; season?:string; heading:string; camps:DayCamp[]; count:number;
};
export const countDates = (camps:DayCamp[]) => camps.reduce((n,c)=>n+(c.dates?.length||1),0);

// Keep only matching dates and use the correct registration link for each series.
export function during(camps:DayCamp[], p:Period) {
  return camps.flatMap(c=>{
    const dates=(c.dates?.length ? c.dates : [c]).filter(d=>
      day(d.starts_at)>=p.start && day(d.ends_at || d.starts_at)<=p.end);
    if (!dates.length) return [];
    const d=dates[0];
    return [{...d,slug:c.slug,title:c.title,aliases:c.aliases,dates:c.dates ? dates : undefined}];
  }).sort((a,b)=>a.starts_at.localeCompare(b.starts_at));
}
const cache=new WeakMap<DayCamp[],Partial<Record<DcLang,LocalPage[]>>>();
export function localPages(all:DayCamp[],lang:DcLang) {
  const cached=cache.get(all) || {};
  if (cached[lang]) return cached[lang]!;
  const pages:LocalPage[]=[];
  const prefix=tr(lang,"/ort/", "/fr/lieu/", "/en/place/", "/it/localita/");
  const list=inLang(all,lang);
  function add(camps:DayCamp[],code:string,town?:string,p?:Period,combined=false) {
    const count=countDates(camps);
    if (count<MIN_PER_PAGE) return;
    const name=town ? townName(town,lang) : (tr(lang,"Kanton ", "Canton de ", "Canton of ", "Cantone "))+cantonName(lang,code);
    const season=p ? seasons[p.season][["de","fr","en","it"].indexOf(lang)]+" "+p.start.slice(0,4) : undefined;
    const suffix=season && !combined ? "-"+slugify(season) : "";
    const slug=(town ? slugify(name)+"-"+code.toLowerCase() : (tr(lang,"kanton-", "canton-", "canton-", "cantone-"))+code.toLowerCase())+suffix;
    const heading=town ? (tr(lang,"Daycamps in ", "Camps de jour à ", "Day camps in ", "Campi diurni a "))+name : (tr(lang,"Daycamps · ", "Camps de jour · ", "Day camps · ", "Campi diurni · "))+name;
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
