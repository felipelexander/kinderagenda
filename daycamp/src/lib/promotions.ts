import {stays} from "./stays";
import {signupUrl,type Action} from "./signup";
import {gallery,detail,booking} from "./premium";
import {brandOf,type Brand} from "./brands";
import {sessions} from "./insights";
import {ageLabel,dateLabel,day,pathFor,sessionPathFor} from "./discover";
import type {DayCamp} from "./data";
import type {DcLang} from "./site";
import {DC_LANGS} from "./site";
import {tr} from "./translate";
import {slugify} from "../../../src/lib/i18n";
export type Pick={actions:Action[];brand:Brand;group:string;name:string;town:string;age:string;dates:string;price:number|null;url:string;image:string;start:string;languages:string[];night:boolean;tags:string[]};
const cached=new WeakMap<DayCamp[],Map<string,Pick[]>>();
export function offers(all:DayCamp[],lang:DcLang){
 if(!cached.has(all))cached.set(all,new Map());
 const cache=cached.get(all)!;
 if(cache.has(lang))return cache.get(lang)!;
 const names=new Intl.DisplayNames([lang],{type:"language"});
 const list:Pick[]=stays(lang).map(s=>({actions:booking(s).map(o=>({url:o.url,label:[names.of(o.lang),o.sport].filter(Boolean).join(" · ")})),brand:"frilingue",group:s.group,name:s.name,town:s.town,age:s.age,dates:s.dates,price:s.price,url:detail(s.group,lang)+"#"+s.id,image:gallery(s)[0],start:s.start,languages:s.languages,night:true,tags:s.tags}));
 const today=day(new Date().toISOString());
 for(const {group,d} of sessions(all,lang)){
  const brand=brandOf(d);
  if(!brand||day(d.starts_at)<today)continue;
  const tech=brand==="futurekids";
  const target=tech?d.registration_url||d.source_url:/^https:\/\/(?:www\.)?family-?hostel\.ch\/daycamp/.test(d.source_url)?"https://familyhostel.ch/"+(lang==="de"?"":lang+"/")+"daycamp":d.registration_url||d.source_url;
  const url=signupUrl(target,brand,"suggestion");
  list.push({actions:url?[{url,label:""}]:[],brand,group:group.slug,name:d.title,town:d.locality||"",age:ageLabel(d,lang)||"",dates:dateLabel(lang,d.starts_at,d.ends_at),
    price:d.price_note?null:d.price_chf,url:group.dates?sessionPathFor(d,lang):pathFor(group,lang),
    image:tech?(/spike/i.test(d.title)?"/brands/spike.webp":"/brands/future0.webp"):(d.locality==="Braunwald"?"/brands/braunwald0.webp":"/brands/liddes0.webp"),
    start:day(d.starts_at),languages:tech?[]:["de","fr","en"],night:false,tags:tech?["computer"]:["language"]});
 }
 list.sort((a,b)=>a.start.localeCompare(b.start));cache.set(lang,list);return list;
}
export function distinct(list:Pick[]){
 const seen=new Set<string>();
 return list.filter(p=>!seen.has(p.group)&&!!seen.add(p.group));
}
export const themes=[
 ["Englischcamp Schweiz Sommer 2027","Camps anglais en Suisse été 2027","English summer camps Switzerland 2027","Campi estivi di inglese Svizzera 2027"],
 ["Ferienlager ab 8 Jahren","Colonies dès 8 ans","Overnight camps for 8 year olds","Colonie da 8 anni"],
 ["Minecraft Camps Schweiz","Stages Minecraft en Suisse","Minecraft camps Switzerland","Campi Minecraft in Svizzera"],
 ["Robotikcamp Basel","Stage robotique Bâle","Robotics camps Basel","Robotica a Basilea"],
 ["KI Camps für Kinder","Stages IA enfants","AI camps for kids","Campi IA per bambini"],
 ["Französisch lernen Sommerferien","Apprendre le français en été","French summer immersion","Francese nelle vacanze estive"],
 ["Sprachlager mit Übernachtung","Séjours linguistiques en pension complète","Residential language camps","Soggiorni linguistici con pernottamento"],
 ["Internationale Sommercamps","Camps internationaux été","International summer camps","Campi estivi internazionali"],
 ["Programmiercamps Schweiz","Stages de programmation Suisse","Coding camps Switzerland","Campi di programmazione Svizzera"],
 ["Feriencamps für Geschwister","Camps pour frères et sœurs","Camps for siblings","Campi per fratelli e sorelle"]
] as const;
export function promoName(i:number,l:DcLang){return themes[i][DC_LANGS.indexOf(l)]}
export function promoPath(i:number,l:DcLang){return tr(l,"/campideen/","/fr/idees/","/en/ideas/","/it/idee/")+slugify(promoName(i,l))}
export function matchOffer(i:number,p:Pick){
 const summer=/^2027-0[678]/.test(p.start);
 switch(i){
  case 0:return p.night&&summer&&p.town!=="Bournemouth"&&p.languages.includes("en")&&!p.tags.includes("family");
  case 1:return p.night&&p.age.startsWith("8–")&&!p.tags.includes("family");
  case 2:return /minecraft/i.test(p.name);
  case 3:return /spike|robot/i.test(p.name)&&p.town==="Basel";
  case 4:return /AI Studio|KI Studio/i.test(p.name);
  case 5:return summer&&p.languages.includes("fr")&&!p.tags.includes("family");
  case 6:return p.night&&!p.tags.includes("family")&&p.tags.includes("language")&&!p.tags.includes("sport");
  case 7:return summer&&p.night&&["Bournemouth","Schwarzsee","Estavayer-le-Lac"].includes(p.town);
  case 8:return p.brand==="futurekids"&&/spike|roblox|minecraft|programm/i.test(p.name);
  default:return !p.night&&p.brand==="frilingue";
 }
}
export function availablePromos(all:DayCamp[]){
 return themes.map((_,i)=>i).filter(i=>DC_LANGS.every(l=>offers(all,l).some(p=>matchOffer(i,p))));
}
