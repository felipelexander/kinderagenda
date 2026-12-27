import {DC_LANGS,type DcLang} from "../lib/site";
import {loadDayCamps} from "../lib/data";
import {offers} from "../lib/promotions";
import {sessions} from "../lib/insights";
import {locate} from "../lib/locations";
import {stays} from "../lib/stays";
import {sessionPathFor,pathFor} from "../lib/discover";
export function getStaticPaths(){return DC_LANGS.map(lang=>({params:{lang}}))}
export async function GET({params}:{params:{lang:DcLang}}){
 const l=params.lang,all=await loadDayCamps();
 const day=new Map(sessions(all,l).map(({d,group})=>[group.dates?sessionPathFor(d,l):pathFor(group,l),d]));
 const night=stays(l);
 const seen=new Set<string>();
 return Response.json(offers(all,l).flatMap(p=>{
 const s=night.find(x=>x.group===p.group&&x.start===p.start);
 const d=day.get(p.url);
 const id=[p.group,p.town,p.age,p.name].join("|");
 if(seen.has(id))return [];
 seen.add(id);
 const point=d?locate(d):s;
 return [{...p,min:s?.min??d?.age_min,max:s?.max??d?.age_max,lat:point?.lat,lon:point?.lon}];
 }));
}
