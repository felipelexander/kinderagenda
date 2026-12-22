import type { DayCamp } from "./data";
import type { DcLang } from "./site";
import { hasLang } from "../../../src/lib/i18n";

export const themes = [
  ["computercamps","camps-informatique","Computercamps","Camps informatiques",/futurekids|computercamp|camp informatique|techlabs|minecraft|roblox|videospiel mit candli/i],
  ["bike","velo","Velo & Bike","Vélo et VTT",/\b(bike|velo|vélo|vtt)\b/i],
  ["padel","padel","Padel","Padel",/\bpadel\b/i],
  ["racketsport","raquettes","Racketsport","Sports de raquette",/racket|raquette|tennis|badminton|squash/i],
  ["gaming-sport","jeux-video-sport","Gaming & Sport","Jeux vidéo et sport",/gaming (?:&|and) sport/i],
  ["fussball","football","Fussball","Football",/football|fu(?:ss|ß)ball|foot kids|soccer|calcio/i],
  ["reiten","equitation","Reiten","Équitation",/pferde|reitcamp|pony|cheval|équitation/i],
  ["tanz","danse","Tanz","Danse",/groove|dance|tanz|danse/i],
  ["technik","technologie","Technik","Technologie",/lego|candli|videospiel|retro arcade|robot|techni|cod(e|ing)|programm|informat|digital|science|minecraft/i],
  ["sprachen","langues","Sprachen","Langues",/tasis|sprach|language|langue|englisch|anglais|französisch|français|allemand|german camp/i],
  ["schwimmen","natation","Schwimmen","Natation",/swimming|schwimm|natation/i],
  ["kreativ","creation","Kreativität","Création",/petits flocons|boule de neige|brickmasters|jeux de rôle|chasse aux oeufs|petits lapins|graffiti|multi-activity|visual arts|fashion design|creative play|film|hörspiel|cotillons|réveillon enchanté|kreativ|créati|kunst|mus[ií]|theat|théât|zirkus|cirque|malen|dessin/i],
  ["natur","nature","Natur","Nature",/natur|wald|forêt|outdoor|bauern|ferme|animal|tier|montagne|abenteuer/i],
  ["sport","sport","Sport","Sport",/sport|ball|tennis|schwimm|natation|kletter|climbing|gymnastics|escalade|bike|velo|ski|hockey|surf/i],
] as const;
export type Theme = typeof themes[number];
const labels:Record<Theme[0],[string,string]>={
  computercamps:["Computer camps","Campi di informatica"],bike:["Cycling","Ciclismo"],padel:["Padel","Padel"],racketsport:["Racket sports","Sport di racchetta"],"gaming-sport":["Gaming and sport","Videogiochi e sport"],fussball:["Football","Calcio"],reiten:["Horse riding","Equitazione"],tanz:["Dance","Danza"],technik:["Technology","Tecnologia"],sprachen:["Languages","Lingue"],schwimmen:["Swimming","Nuoto"],kreativ:["Creative arts","Creatività"],natur:["Nature","Natura"],sport:["Sport","Sport"]
};
export const topicName = (t:Theme, lang:DcLang) => lang==="en"?labels[t[0]][0]:lang==="it"?labels[t[0]][1]:t[lang==="fr"?3:2];
// Existing indexed routes remain unchanged.
const legacyTopicPath = (t:Theme, lang:DcLang) => lang==="en"||lang==="it" ? "/"+lang+(lang==="en"?"/theme/":"/tema/")+topicName(t,lang).toLowerCase().replaceAll(" ","-").replace("à","a") : lang==="fr" ? "/fr/theme/"+t[1] : "/thema/"+t[0];
export const themeOf = (c:DayCamp) => themes.find(t=>t[4].test(c.title)) ??
  themes.find(t=>t[4].test(c.categories.join(" ")));

/* More specific browsing activities; keep the established SEO theme pages intact. */
export const specificActivities = [
  ["basketball","basketball","Basketball","Basketball",/basket[- ]?ball|\bbasket(?:camp|s)?\b|pallacanestro/i],
  ["programmieren","programmation","Programmieren","Programmation",/\bcoding\b|programmier|programming|programmation|programmazione|codage|\bscratch\b|roblox studio|minecraft modding|\bpython\b|\bjavascript\b/i],
  ["ski","ski","Ski & Snowboard","Ski et snowboard",/\bski(?:ing|s|camp|camps|lager|ferien|kurs|woche)?\b|snowboard|sports? d['’]hiver|wintersport|\bschisport\b|\bsci(?:are|stico)?\b/i],
] as const;
export type Activity = Theme | typeof specificActivities[number];
export const activityThemes: readonly Activity[] = [...specificActivities,...themes];
const specificNames: Record<typeof specificActivities[number][0],[string,string]> = {
  basketball:["Basketball","Pallacanestro"], programmieren:["Coding","Programmazione"], ski:["Ski & snowboard","Sci e snowboard"],
};
export function activityName(t: Activity, lang: DcLang) {
  if (t[0]==="basketball" || t[0]==="ski" || t[0]==="programmieren")
    return lang==="en" ? specificNames[t[0]][0] : lang==="it" ? specificNames[t[0]][1] : t[lang==="fr"?3:2];
  return topicName(t,lang);
}
export const activityLabel = (t:Activity|undefined,lang:DcLang) =>
  t ? activityName(t,lang) : lang==="fr"?"Autres":lang==="en"?"Other":lang==="it"?"Altro":"Weitere";
export const activityOf = (c:DayCamp):Activity|undefined =>
  specificActivities.find(t=>t[0]!=="programmieren" && t[4].test(c.title)) ??
  themes.find(t=>t[4].test(c.title)) ??
  specificActivities.find(t=>t[4].test(c.categories.join(" "))) ??
  themeOf(c) ?? specificActivities.find(t=>t[4].test(c.title));

export const activityIcon: Record<Activity[0] | "other",string> = {
  basketball:"🏀", programmieren:"💻", ski:"⛷️", fussball:"⚽", bike:"🚲", padel:"🎾", racketsport:"🏸",
  reiten:"🐴", tanz:"💃", schwimmen:"🏊", computercamps:"💻", technik:"🤖",
  "gaming-sport":"🎮", sprachen:"💬", kreativ:"🎨", natur:"🌿", sport:"🏃", other:"✨",
};
export const activityArt: Record<Activity[0] | "other",number> = {
  basketball:0, programmieren:8, ski:1, fussball:2, bike:3, padel:4, racketsport:4,
  reiten:5, tanz:6, schwimmen:7, computercamps:8, technik:9,
  "gaming-sport":10, sprachen:11, kreativ:12, natur:13, sport:14, other:15,
};


// A camp has one primary illustration but may belong to several browsing
// topics. Evaluate sessions independently so filters cannot combine attributes
// from two different dates or variants of a programme.
export type ActivityKey = Activity[0] | "other";
const keyCache=new WeakMap<DayCamp,ActivityKey[]>();
export function activityKeys(c:DayCamp):ActivityKey[] {
  const cached=keyCache.get(c);
  if(cached)return cached;
  const title = c.title;
  const categories = c.categories.join(" ");
  const keys = new Set<ActivityKey>(activityThemes
    .filter(t=>t[4].test(title) || t[4].test(categories))
    .map(t=>t[0]));
  const coding = specificActivities.find(t=>t[0]==="programmieren")!;
  // Provider descriptions sometimes specify coding only in the programme text.
  if (coding[4].test([c.summary_de,c.summary_fr,c.summary_en,c.summary_it].filter(Boolean).join(" "))) keys.add("programmieren");
  if (keys.has("programmieren")) { keys.add("computercamps"); keys.add("technik"); }
  if (["fussball","basketball","ski","bike","padel","racketsport","reiten","tanz","schwimmen"].some(k=>keys.has(k as ActivityKey))) keys.add("sport");
  const result:ActivityKey[]=keys.size ? [...keys] : ["other"];
  keyCache.set(c,result);
  return result;
}
export const activityKeyName=(key:ActivityKey,lang:DcLang)=>activityLabel(activityThemes.find(t=>t[0]===key),lang);
export const matchesTheme=(c:DayCamp,t:Activity,lang:DcLang)=> (c.dates?.length?c.dates:[c]).some(d=>hasLang(d,lang)&&activityKeys(d).includes(t[0]));
const availableCache=new WeakMap<DayCamp[],Map<string,Activity[]>>();
export function available(all:DayCamp[],lang:DcLang,min:number) {
  let cache=availableCache.get(all);
  if(!cache){cache=new Map();availableCache.set(all,cache);}
  const id=lang+":"+min;
  const previous=cache.get(id);
  if(previous)return previous;
  const counts=new Map<ActivityKey,number>();
  for(const c of all)for(const d of c.dates?.length?c.dates:[c])if(hasLang(d,lang))for(const key of activityKeys(d))counts.set(key,(counts.get(key)??0)+1);
  const result=activityThemes.filter(t=>(counts.get(t[0])??0)>=min);
  cache.set(id,result);
  return result;
}
export function topicPath(t:Activity,lang:DcLang) {
  const special:Record<string,[string,string]>={basketball:["basketball","pallacanestro"],ski:["ski-snowboard","sci-snowboard"],programmieren:["coding","programmazione"]};
  if (t[0]==="basketball"||t[0]==="ski"||t[0]==="programmieren") {
    return lang==="en"?"/en/theme/"+special[t[0]][0]:lang==="it"?"/it/tema/"+special[t[0]][1]:lang==="fr"?"/fr/theme/"+t[1]:"/thema/"+t[0];
  }
  return legacyTopicPath(t,lang);
}
