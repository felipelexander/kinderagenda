import type {DcLang} from "./site";
import {tr} from "./translate";
import {art} from "./collections";
import {addDays} from "./holiday";
import {dateLabel,day} from "./discover";
import type {DayCamp} from "./data";
import {activityKeys} from "./topics";
import type {Session} from "./family";

export const labels={
 day:["Tagescamps","Camps de jour","Day camps","Campi diurni"],
 night:["Ferienlager mit Übernachtung","Camps avec hébergement","Overnight camps","Campi con pernottamento"],
 language:["Sprachcamps","Séjours linguistiques","Language camps","Campi linguistici"],
 computer:["Computercamps","Camps informatiques","Computer camps","Campi di informatica"],
 sport:["Sportcamps","Camps sportifs","Sports camps","Campi sportivi"],
 adventure:["Abenteuercamps","Camps aventure","Adventure camps","Campi avventura"],
 creative:["Kreativcamps","Camps créatifs","Creative camps","Campi creativi"],
 winter:["Wintercamps","Camps d’hiver","Winter camps","Campi invernali"],
 family:["Familiencamps","Camps en famille","Family camps","Campi per famiglie"],
 study:["Lerncamps","Camps de révision","Study camps","Campi di studio"]
} as const;
export type Kind=keyof typeof labels;
export const kinds=Object.keys(labels) as Kind[];
export const label=(k:Kind,l:DcLang)=>tr(l,...labels[k]);
export const path=(k:Kind,l:DcLang)=>tr(l,"/ferienlager/","/fr/sejours/","/en/camps/","/it/campi/")+label(k,l).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z]+/g,"-");
export function interests(s:DayCamp){
 const keys=new Set<string>(activityKeys(s));
 const tags:Kind[]=["day"];
 for(const [key,k] of Object.entries({sprachen:"language",computercamps:"computer",sport:"sport",natur:"adventure",kreativ:"creative",ski:"winter"}) as [string,Kind][])if(keys.has(key))tags.push(k);
 if(/IB .*Year 13|revision|nachhilfe|lern(camp|lager)|prüfungsvorbereitung/i.test(s.title))tags.push("study");
 return tags;
}
// Official course start lists checked 2026-12-23. One-week rates in CHF, Sunday to Saturday in Switzerland.
const weeks=(start:string,count:number)=>Array.from({length:count},(_,i)=>addDays(start,7*i));
const summer=weeks("2027-06-27",7),spring=weeks("2027-03-28",5),autumn=weeks("2027-09-26",4),winter=weeks("2026-12-27",10);
const all=["de","fr","en"],pair=["de","fr"];
const places={
 "liddes-saint-bernard":["Liddes","VS",45.9921,7.1859],
 braunwald:["Braunwald","GL",46.9427,8.9976],
 schwarzsee:["Schwarzsee","FR",46.6769,7.2897],
 "estavayer-le-lac":["Estavayer-le-Lac","FR",46.8481,6.8479],
 "bourg-saint-pierre":["Bourg-St-Pierre","VS",45.9497,7.209],
 uk:["Bournemouth","GB",50.72,-1.88]
} as const;
const vs="liddes-saint-bernard";
type Course=[string,keyof typeof places,string,number,number,string[],Kind[],number,[string[],number|null][]];
const programs:Course[]=[
 ["Braunwald", "braunwald","sprachcamp-braunwald",8,17,all,[],11,[[summer,950]]],
 ["ArtCamp Braunwald","braunwald","artcamp-feriencamp",8,17,all,["creative"],12,[[summer.slice(1,5),1150]]],
 ["St. Bernhard",vs,"feriensprachreise",9,17,all,[],11,[[spring,1050]]],
 ["St. Bernhard",vs,"feriensprachkurs",9,17,all,[],11,[[summer,1250]]],
 ["St. Bernhard",vs,"schulersprachreise-herbstcamp",9,17,all,[],11,[[weeks("2027-09-26",5),1050]]],
 ["Ski & Snowboard",vs,"skicamp-wallis-franzoesisch-lernen",8,17,all,["sport","winter"],1,[[winter,1300]]],
 ["Adventure",vs,"sommercamp-abenteuer-feriencamp",12,17,all,["adventure"],13,[[summer,1500],[autumn,1300]]],
 ["Tennis",vs,"frilingue-open-tennis-camp",10,15,all,["sport"],4,[[spring,1200],[summer,1400],[autumn,1200]]],
 ["Bilingue Schwarzsee · 20","schwarzsee","sprachcamp-schwarzsee",12,17,pair,[],11,[[summer.slice(3,6),1550]]],
 ["Beachcamp Estavayer","estavayer-le-lac","sprachaufenthalt-franzosisch-schuler",12,17,pair,["sport"],7,[[summer.slice(2,5),1400]]],
 ["English · Bournemouth","uk","bournemouth-feriensprachkurse-englisch",10,15,["en"],[],11,[[weeks("2027-06-27",8),1730]]],
 ["Family Workation","bourg-saint-pierre","familien-workation",8,17,all,["family"],13,[[winter.slice(0,3),null],[spring,null],[summer,null]]]
];
export function stays(lang:DcLang):Session[]{
 const today=day(new Date().toISOString());
 return programs.flatMap(([title,place,slug,min,max,languages,tags,picture,rates])=>{
  const [town,canton,lat,lon]=places[place];
  const prefix=place==="uk"?"sprachaufenthalt-schuler-england/feriensprachkurse-englisch-bournemouth":"sprachaufenthalt-schweiz-jugendliche/"+place;
  const url="https://www.frilingue.ch/jugendliche/"+prefix+"/"+slug+"?utm_source=daycamp.ch&utm_medium=referral&utm_campaign=overnight";
  const group="fri-night-"+title.toLowerCase().replace(/[^a-z0-9]+/g,"-");
  const name="friLingue · "+title;
  return rates.flatMap(([dates,price])=>dates.filter(start=>start>=today).map(start=>{
   const end=addDays(start,place==="uk"?7:6);
   return {id:group+"-"+start,group,name,variant:name,own:true,url,image:art(picture),canton,town,lat,lon,approx:true,
    start,end,added:null,dates:dateLabel(lang,start,end),age:min+"–"+max,years:null,min,max,price,note:price==null,half:null,lunch:null,hours:null,
    overnight:true,languages,tags:["night","language",...tags]};
  }));
 }).sort((a,b)=>a.start.localeCompare(b.start));
}
