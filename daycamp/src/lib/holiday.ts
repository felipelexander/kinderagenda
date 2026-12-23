import type {Session} from "./family";
export const addDays=(date:string,n:number)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10);
export function weekdays(from:string,to:string){
 const dates:string[]=[];
 for(let d=from;d<=to;d=addDays(d,1)){
  const w=new Date(d).getUTCDay();
  if(w>0&&w<6)dates.push(d);
 }
 return dates;
}
export function fits(s:Session,ages:number[],drop:string,pick:string){
 const [a,b]=(s.hours||"").split("–");
 if(drop||pick){
  const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if(!time.test(a)||!time.test(b)||a>=b||(drop&&a>drop)||(pick&&b<pick))return false;
 }
 return ages.every(age=>{
  const year=Number(s.start.slice(0,4))-age;
  return s.years?year>=s.years[0]&&year<=s.years[1]:
   (s.min!=null||s.max!=null)&&age>=(s.min??0)&&age<=(s.max??19);
 });
}
export const amount=(s:Session,kids:number)=>Math.round(s.price!*100)*kids;
type Plan={cost:number;items:Session[]};
// For each date and number of weekdays, retain the cheapest non-overlapping itinerary.
export function suggest(rows:Session[],from:string,to:string,kids:number,limit:number){
 const ends=new Map<string,Session[]>();
 for(const s of rows){
  if(!s.end||s.start<from||s.start>s.end||s.end>to||s.half===true||s.note||s.price==null||!Number.isFinite(s.price)||s.price<0)continue;
  if(!ends.has(s.end))ends.set(s.end,[]);
  ends.get(s.end)!.push(s);
 }
 const plans=new Map<string,Map<number,Plan>>();
 let current=new Map<number,Plan>([[0,{cost:0,items:[]}]]);
 for(let d=from;d<=to;d=addDays(d,1)){
  plans.set(d,current);
  current=new Map(current);
  for(const s of ends.get(d)||[]){
   const n=weekdays(s.start,d).length;
   if(!n)continue;
   for(const [days,p] of plans.get(s.start)!){
    const cost=p.cost+amount(s,kids);
    if(cost<=limit&&cost<(current.get(days+n)?.cost??Infinity))
     current.set(days+n,{cost,items:[...p.items,s]});
   }
  }
 }
 const days=Math.max(...current.keys());
 return {days,...current.get(days)!};
}
