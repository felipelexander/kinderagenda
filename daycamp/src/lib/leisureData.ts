import checks from "./youthChecks.json";
import climb from "./leisureSport-climb.json";
import gym from "./leisureSport-gym.json";
import swim from "./leisureSport-swim.json";
import ride from "./leisureSport-ride.json";
import tennis from "./leisureSport-tennis.json";
import {cities} from "./regions";
import {type Row,km} from "./leisure";
import seed from "./leisureSeed.json";
import missing from "./leisureMissing.json";
import cevi from "./leisureCevi.json";
import jubla from "./leisureJubla.json";
import clubs from "./leisureClubs.json";
import sources from "./leisureSources.json";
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
 const nearest=places.reduce((best,p)=>km(p,point)<km(best,point)?p:best);
 return {...point,n:String(name),k,town:nearest.name,code:nearest.code,url};
 });
}
export const rows:Row[]=[
 ...seed.flatMap(r=>{
 const loc=r.zip?(postal.find(p=>p.zip===r.zip&&p.name===r.town)??postal.find(p=>p.zip===r.zip)):cities.find(c=>c.name===r.town);
 if((!loc&&r.town!=="Online")||(missing as string[]).includes(r.url))return [];
 const dates=r.dates?.filter(d=>"20"+d.slice(-8).split(".").reverse().join("-")>=today);
 if(dates&&!dates.length)return [];
 return [{...r,code:loc?.code,dates,lat:loc?.lat??0,lon:loc?.lon??0}];
 }),
 ...pins("jubla",jubla,"https://www.jubla.ch/aktivitaeten/gruppen-in-deiner-naehe"),
 ...pins("cevi",cevi,"https://www.cevimap.ch/gruppen")
];

// Keep the more specific, curated junior and scout pages when lists overlap.
function clubKey(r:Row){
 const name=(r.k==="fc"?r.n.split(" – ")[0]:r.n).normalize("NFD").replace(/\p{M}/gu,"").toLowerCase()
 .replace(/\([^)]*\)/g,"").replace(/\bf\.c\./g,"").replace(/\b(fussballclub|football club|fc|pfadi(?:corps)?|ag|sa|zh|be|sg|ge|vd)\b/g,"")
 .replace(/[^a-z0-9]/g,"");
 return [r.k,r.code,name||r.n].join("|");
}
const seen=new Set(rows.map(clubKey));
for(const id of Object.keys(clubs) as (keyof typeof clubs)[]){
 for(const [n,town,code,slug] of clubs[id]){
  const place=places.find(p=>p.name===town&&p.code===code);
  if(!place)continue;
  const url=id==="fo"?"https://firmenschweiz.ch/unternehmen/"+slug+"/":
    id==="k2"?"https://www.musegg.ch/abteilungen/"+slug:
    id==="k0"?"https://www.pfadibern.ch/abteilung/"+slug:sources[id];
  const r:Row={n,town,code,url,k:id==="fo"?"fc":"pfadi",directory:true,lat:place.lat,lon:place.lon};
  if(seen.has(clubKey(r)))continue;
  seen.add(clubKey(r));
  rows.push(r);
 }
}

// Prefer the specific lesson if a directory also lists the business.
const sports={gym,swim,tennis,ride,climb};
const clean=(name:string)=>name.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"")
 .replace(/\b(ag|gmbh|sa|sarl|sagl|stv)\b/g,"").replace(/[^a-z0-9]/g,"");
const sportsSeen=new Set<string>();
const sportKey=(r:Row)=>[r.k,r.code,clean(r.n)].join("|");
for(const r of rows)if(r.k in sports){
 sportsSeen.add(sportKey(r));
 r.verifiedYouth??=true;
}
for(const [k,entries] of Object.entries(sports)){
 for(const [n,town,code,target] of entries){
  const p=places.find(p=>p.code===code&&p.name===town);
  if(!p)continue;
  const url=k==="gym"?(target||"https://www.stv-fsg.ch/mitglieder-vereine/fuer-mitglieder/turnverein-finder/"):
    "https://firmenschweiz.ch/unternehmen/"+target+"/";
  const r:Row={k,n,town,code,lat:p.lat,lon:p.lon,url,verifiedYouth:k==="gym",directory:k!=="gym"||!target};
  if(sportsSeen.has(sportKey(r)))continue;
  sportsSeen.add(sportKey(r));
  rows.push(r);
 }
}

// Retire automated badges if a refresh fails repeatedly.
const proofs:Record<string,string>=checks.proofs;
if(Date.parse(today)-Date.parse(checks.checked)<21*86400000){
 for(const r of rows){
  if(r.verifiedYouth!==false)continue;
  const key=r.url.match(/^https:\/\/firmenschweiz\.ch\/unternehmen\/([a-z0-9-]+)\/$/)?.[1]??r.url;
  const link=proofs[key];
  if(typeof link==="string"&&link.startsWith("https://")){
   r.evidence=link;
   r.checked=checks.checked;
   r.verifiedYouth=true;
  }
 }
}
