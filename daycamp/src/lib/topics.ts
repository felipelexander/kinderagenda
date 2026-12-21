import type { DayCamp } from "./data";
import type { DcLang } from "./site";
import { hasLang } from "../../../src/lib/i18n";

export const themes = [
  ["computercamps","camps-informatique","Computercamps","Camps informatiques",/futurekids|computercamp|camp informatique|techlabs|minecraft|roblox|videospiel mit candli/i],
  ["bike","velo","Velo & Bike","Vélo et VTT",/\b(bike|velo|vélo|vtt)\b/i],
  ["padel","padel","Padel","Padel",/\bpadel\b/i],
  ["racketsport","raquettes","Racketsport","Sports de raquette",/racket|raquette|tennis|badminton|squash/i],
  ["gaming-sport","jeux-video-sport","Gaming & Sport","Jeux vidéo et sport",/gaming (?:&|and) sport/i],
  ["fussball","football","Fussball","Football",/football|fussball|foot kids|soccer/i],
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
export const topicPath = (t:Theme, lang:DcLang) => lang==="en"||lang==="it" ? "/"+lang+(lang==="en"?"/theme/":"/tema/")+topicName(t,lang).toLowerCase().replaceAll(" ","-").replace("à","a") : lang==="fr" ? "/fr/theme/"+t[1] : "/thema/"+t[0];
export const themeOf = (c:DayCamp) => themes.find(t=>t[4].test(c.title)) ??
  themes.find(t=>t[4].test(c.categories.join(" ")));
export function available(all: DayCamp[], lang: DcLang, min: number) {
  return themes.filter(t=>all.filter(c=>hasLang(c,lang) && themeOf(c)===t).reduce((n,c)=>n+(c.dates?.length ?? 1),0)>=min);
}
