import {cityPath,cities,type City} from "./regions";
import type {DcLang} from "./site";
import {tr} from "./translate";
export const leisurePath=(l:DcLang,c?:City|null)=>tr(l,"/freizeit","/fr/loisirs","/en/activities","/it/tempo-libero")+(c?"/"+cityPath(l,c).split("/").pop():"");
export const leisureLabel=(l:DcLang)=>tr(l,"Freizeit & Vereine","Loisirs et clubs","Activities & clubs","Attività e club");
export type Point={lat:number;lon:number};
export const km=(p:Point,c:Point)=>111.2*Math.hypot((p.lon-c.lon)*Math.cos(c.lat*Math.PI/180),p.lat-c.lat);
export type Row=Point & {k:string;n:string;town:string;url:string;evidence?:string;checked?:string;verifiedYouth?:boolean;directory?:boolean;code?:string;venue?:string;days?:number[];time?:string;age?:number[];fee?:number;dates?:string[];trial?:boolean;free?:boolean;intro?:boolean};
export function nearby(rows:Row[],c:Point){
 return rows.filter(r=>r.town!=="Online").sort((a,b)=>km(a,c)-km(b,c));
}
export const key=(r:Row)=>[r.k,r.n,r.town,r.venue].join("|");
export function sample(rows:Row[],c?:City){
 const sorted=c?nearby(rows,c).filter(r=>km(r,c)<=30):rows;
 const first=[...new Map(sorted.slice().reverse().map(r=>[r.k,r])).values()].reverse();
 return [...new Map([...first,...sorted].map(r=>[key(r),r])).values()].slice(0,9);
}
