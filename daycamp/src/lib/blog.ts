import {guides} from "./guides";
import type {DcLang} from "./site";
import {tr} from "./translate";
import {day,cohorts} from "./discover";
import {activityKeys,activityOf} from "./topics";
import {unique,type Row} from "./insights";
import {brandOf} from "./brands";
import features from "./features.json";

export const categories=(l:DcLang)=>[
 tr(l,"Ferienplanung","Organisation","Planning","Organizzazione"),
 tr(l,"Regionen","Régions","Regions","Regioni"),
 tr(l,"Digitales","Numérique","Technology","Tecnologia"),
 tr(l,"Kosten","Budget","Costs","Costi"),
 tr(l,"Camp-Alltag","Vie au camp","Camp life","Vita al campo"),
 tr(l,"Aktivitäten","Activités","Activities","Attività")];
export const category=(id:string)=>
 /rund-um-zuerich|romandie|internationale-familien/.test(id)?1:
 /computercamp|minecraft|robotik|^ki$/.test(id)?2:
 /preisvergleich|kosten|storno/.test(id)?3:
 /allergien|freundschaft|mittagessen|regen|inklusion|erster-camptag/.test(id)?4:
 /englisch|sprachcamp|schwimmen|velo|berge/.test(id)?5:0;
const images:Record<string,number>={
 "beste-daycamps-schweiz-2027":14,"sommerferien-2027":7,"ferienbetreuung-preisvergleich":4,
 "minecraft-roblox-programmieren":8,"englisch-ohne-uebernachtung":11,"feriencamps-rund-um-zuerich":12,
 "ferienbetreuung-berufstaetige":2,"daycamp-oder-ferienlager":13,"mindestalter-daycamp":5,
 "bildschirmzeit-computercamp":10,"feriencamps-romandie":6,"sommercamps-internationale-familien":3,
 computercamp:8,robotik:9,ki:10,sprachcamp:11,schwimmen:7,velo:3,berge:1
};
export const posts=[...features,...guides.slice(0,guides.length-features.length)];
export function meta(g:typeof guides[number],l:DcLang){
 const a=g[l],id=g.de.slug,cat=category(id);
 const body=[a.intro,...a.sections.flat(),a.tip].join(" ");
 return {id,cat,label:categories(l)[cat],pic:images[id]??(guides.indexOf(g)*7+2)%16,
   minutes:Math.max(1,Math.ceil(body.split(/\s+/).length/190)),body};
}
export function matching(rows:Row[],id:string){
 const seen=new Set<string>();
 const filtered=rows.filter(({d})=>{
  const date=day(d.starts_at);
  if(id==="beste-daycamps-schweiz-2027")return date.startsWith("2027");
  if(id==="sommerferien-2027")return /^2027-0[78]/.test(date);
  if(id==="sommercamps-internationale-familien")return /-0[78]-/.test(date);
  if(category(id)===2)return activityKeys(d).includes("computercamps")||brandOf(d)==="futurekids";
  if(id==="sprachcamp"||id.startsWith("englisch"))return activityKeys(d).includes("sprachen")||brandOf(d)==="frilingue";
  if(id==="feriencamps-romandie")return ["GE","VD","FR","NE","JU"].includes(d.canton||"");
  if(id==="feriencamps-rund-um-zuerich")return d.canton==="ZH";
  if(id==="halbtag"||id==="mindestalter-daycamp")return d.half_day===true;
  if(id==="ferienbetreuung-berufstaetige"||id==="randzeiten")return d.half_day===false&&!!d.day_end&&d.day_end>="16:00";
  if(id==="mittagessen")return d.lunch_included===true;
  if(id==="schwimmen")return activityKeys(d).includes("schwimmen");
  if(id==="velo")return activityKeys(d).includes("bike");
  if(id==="berge")return ["VS","GR","UR","OW","BE"].includes(d.canton||"");
  if(category(id)===3)return d.price_chf!=null&&!d.price_note;
  if(id==="acht-jahre"){
   const y=cohorts(d),year=+date.slice(0,4)-8;
   return y?year>=y[0]&&year<=y[1]:d.age_min!=null&&d.age_min<=8&&(d.age_max??18)>=8;
  }
  return true;
 });
 const list=unique(filtered);
 const varied=list.filter(({d})=>{
  const k=id==="feriencamps-romandie"?d.canton:activityOf(d)?.[0]||d.organizer_name;
  return !!k&&!seen.has(k)&&!!seen.add(k);
 });
 return unique([...varied,...list]).slice(0,4);
}
