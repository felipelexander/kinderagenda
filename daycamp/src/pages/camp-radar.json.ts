import {loadDayCamps} from "../lib/data";
import {day,pathFor} from "../lib/discover";
export async function GET(){
 const now=Date.now(),today=day(new Date(now).toISOString());
 const items=(await loadDayCamps()).flatMap(group=>{
  const dates=(group.dates??[group]).filter(d=>d.created_at&&Date.parse(d.created_at)>now-30*86400000&&Date.parse(d.created_at)<=now&&day(d.starts_at)>=today)
   .map(({id,starts_at,ends_at,age_min,age_max,zip,canton,locality,title})=>({id,starts_at,ends_at,age_min,age_max,zip,canton,locality,title}));
  return dates.length?[{url:pathFor(group,"de"),title:group.title,dates}]:[];
 });
 return Response.json({today,items});
}
