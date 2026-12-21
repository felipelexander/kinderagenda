import type {DayCamp} from "./data";
import {PATHS,type DcLang} from "./site";
import {tr} from "./translate";
export const brands=["futurekids","frilingue"] as const;
export type Brand=typeof brands[number];
export function brandOf(c:DayCamp){
 const name=c.organizer_name?.toLowerCase().trim().split(" / ")[0];
 return brands.find(b=>b===name);
}
export const brandPath=(b:Brand,l:DcLang)=>(l==="de"?"":PATHS[l].home)+"/"+b;
export const brandName=(b:Brand)=>b==="futurekids"?"Futurekids":"friLingue";
export const tagline=(b:Brand,l:DcLang)=>b==="futurekids"
 ?tr(l,"Robotik, Coding und KI","Robotique, programmation et IA","Robotics, coding and AI","Robotica, programmazione e IA")
 :tr(l,"Sprachen und Bergabenteuer","Langues et aventures en montagne","Languages and mountain adventures","Lingue e avventure in montagna");
export const disclosure=(l:DcLang)=>tr(l,"Unsere Angebote","Nos offres","Our programmes","Le nostre proposte");
