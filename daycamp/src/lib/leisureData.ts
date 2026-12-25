import {cities} from "./regions";
import {type Row,km} from "./leisure";
import seed from "./leisureSeed.json";
import missing from "./leisureMissing.json";
import cevi from "./leisureCevi.json";
import jubla from "./leisureJubla.json";
import raw from "./ch.tsv?raw";
const today=new Date().toISOString().slice(0,10);
const postal=raw.trim().split("\n").map(line=>{
 const [zip,name,code,a,b]=line.split("\t");
 return {zip,name,code,lat:+a,lon:+b};
});
export const places=[...cities,...postal.filter(p=>!/ [0-9]+\b/.test(p.name)),...postal.filter(p=>/ [0-9]+\b/.test(p.name))];
function pins(k:string,list:(string|number)[][],url:string){
 return list.map(([name,a,b])=>{
 const point={lat:+a,lon:+b};
 const town=places.reduce((best,p)=>km(p,point)<km(best,point)?p:best).name;
 return {...point,n:String(name),k,town,url};
 });
}
export const rows:Row[]=[
 ...seed.flatMap(r=>{
 const loc=r.zip?postal.find(p=>p.zip===r.zip):cities.find(c=>c.name===r.town);
 if((!loc&&r.town!=="Online")||(missing as string[]).includes(r.url))return [];
 const dates=r.dates?.filter(d=>"20"+d.slice(-8).split(".").reverse().join("-")>=today);
 if(dates&&!dates.length)return [];
 return [{...r,dates,lat:loc?.lat??0,lon:loc?.lon??0}];
 }),
 ...pins("jubla",jubla,"https://www.jubla.ch/aktivitaeten/gruppen-in-deiner-naehe"),
 ...pins("cevi",cevi,"https://www.cevimap.ch/gruppen")
];
