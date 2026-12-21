import {slugify} from "../../../src/lib/i18n";
import {type DayCamp,inLang,MIN_PER_PAGE} from "./data";
import {activityName,activityOf} from "./topics";
import {brandOf,brandPath} from "./brands";
import {cohorts,day} from "./discover";
import {townName} from "./local";
import {tr} from "./translate";
import {DC_LANGS,type DcLang} from "./site";

export const directory=(l:DcLang)=>tr(l,"/entdecken","/fr/decouvrir","/en/discover","/it/scopri");
export type Collection={id:string;kind:"age"|"place"|"provider";title:string;path:string;camps:DayCamp[];town?:string;provider?:string};
const cache=new WeakMap<DayCamp[],Map<DcLang,Collection[]>>();
const dates=(c:DayCamp)=>c.dates?.length?c.dates:[c];
function fits(c:DayCamp,age:number){
  const years=cohorts(c);
  const birth=Number(day(c.starts_at).slice(0,4))-age;
  return years ? birth>=years[0]&&birth<=years[1] :
    (c.age_min!=null||c.age_max!=null)&&age>=(c.age_min??0)&&age<=(c.age_max??Infinity);
}
export function collections(all:DayCamp[],lang:DcLang){
  let memo=cache.get(all);
  if(!memo){memo=new Map();cache.set(all,memo)}
  const hit=memo.get(lang);
  if(hit)return hit;
  const list=inLang(all,lang);
  const groups=new Map<string,Collection>();
  const base=directory(lang)+"/";
  function add(id:string,kind:Collection["kind"],slug:string,title:string,camp:DayCamp,town?:string,provider?:string){
    if(!slug)return;
    if(!groups.has(id))groups.set(id,{id,kind,title,path:base+slug,camps:[],town,provider});
    groups.get(id)!.camps.push(camp);
  }
  for(const c of list){
    const name=c.organizer_name?.trim().replace(/^ms\s*sports$/i,"MS Sports");
    if(name&&!brandOf(c)&&slugify(name)&&!/^https?:|@/i.test(name)){
      const prefix=tr(lang,"anbieter","organisateur","provider","organizzatore");
      add("provider/"+slugify(name),"provider",prefix+"-"+slugify(name),name,c,undefined,name);
    }
    const activities=new Map<string,DayCamp[]>();
    for(const d of dates(c)){
      const a=activityOf(d);
      if(a)activities.set(a[0],[...(activities.get(a[0])??[]),d]);
    }
    if(c.locality&&c.canton)for(const [key,items] of activities){
      const place=townName(c.locality,lang);
      const title=activityName(activityOf(items[0])!,lang);
      const german:Record<string,string>={fussball:"Fussballcamps",sport:"Sportcamps",technik:"Technikcamps",tanz:"Tanzcamps",reiten:"Reitcamps",schwimmen:"Schwimmcamps",sprachen:"Sprachcamps",kreativ:"Kreativcamps",natur:"Naturcamps"};
      const label=tr(lang,(german[key]??title)+" in ",(title.startsWith("Camps")?title:"Camps · "+title)+" à ",(/camps$/i.test(title)?title:title+" camps")+" in ",(title.startsWith("Campi")?title:"Campi · "+title)+" a ")+place;
      add("place/"+c.canton+"/"+c.locality+"/"+key,"place",slugify(label+"-"+c.canton),label,
        {...items[0],slug:c.slug,dates:items},c.locality);
    }
    for(let age=5;age<=16;age++){
      const items=dates(c).filter(d=>fits(d,age));
      if(!items.length)continue;
      const title=tr(lang,"Daycamps für "+age+"-Jährige","Camps de jour à "+age+" ans","Day camps for "+age+"-year-olds","Campi diurni a "+age+" anni");
      add("age/"+age,"age",slugify(title),title,{...items[0],slug:c.slug,dates:items});
    }
  }
  const pages=[...groups.values()].filter(p=>p.camps.length>=(p.kind==="provider"?1:Math.max(3,MIN_PER_PAGE)))
    .filter((p,i,all)=>all.findIndex(x=>x.path===p.path)===i);
  pages.forEach(p=>p.camps.sort((a,b)=>a.starts_at.localeCompare(b.starts_at)));
  memo.set(lang,pages);
  return pages;
}
export function variants(all:DayCamp[],page?:Collection){
  return Object.fromEntries(DC_LANGS.flatMap(l=>{
    const url=page?collections(all,l).find(p=>p.id===page.id)?.path:directory(l);
    return url?[[l,url]]:[];
  }));
}
export function providerUrl(c:DayCamp,all:DayCamp[],lang:DcLang){
  const brand=brandOf(c);
  if(brand)return brandPath(brand,lang);
  return collections(all,lang).find(p=>p.kind==="provider"&&p.camps.some(x=>x.slug===c.slug))?.path;
}
export const art=(n:number)=>"/camp-activities/activity-"+String(n).padStart(2,"0")+".webp";
