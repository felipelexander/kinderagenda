import {loadDayCamps,isOwn} from "../lib/data";
import {organizerWebsite} from "../lib/eventSchema.mjs";
import {pathFor,day} from "../lib/discover";

export async function GET(){
 const groups=new Map<string,{name:string;url?:string;affiliated:boolean;offers:Set<string>}>();
 for(const c of await loadDayCamps()){
  const name=c.organizer_name?.trim();
  if(!name)continue;
  const item=groups.get(name)??{name,url:organizerWebsite(c),affiliated:isOwn(c),offers:new Set<string>()};
  item.offers.add("https://daycamp.ch"+pathFor(c,"de"));
  groups.set(name,item);
 }
 return Response.json({asOf:day(new Date().toISOString()),source:"https://daycamp.ch",providers:[...groups.values()].map(g=>({...g,offers:[...g.offers]}))});
}
