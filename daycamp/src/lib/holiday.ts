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
 if(!s.overnight&&(drop||pick)){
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
type Plan={days:number;cost:number;spent:number;items:Session[]};
export const monday=(d:string)=>addDays(d,-((new Date(d).getUTCDay()+6)%7));
export function withinWeek(s:Session){
 const dates=weekdays(s.start,s.end||s.start);
 return dates.length>0&&monday(dates[0])===monday(dates[dates.length-1]);
}
// Keep the cheapest itinerary for each coverage and current-week spend.
// On Monday the weekly allowance resets, including for Sunday arrivals.
export function suggest(rows:Session[],from:string,to:string,kids:number,limit:number,weekly=Infinity){
 const ends=new Map<string,Session[]>();
 for(const s of rows){
  if(!s.end||s.start<from||s.start>s.end||s.end>to||s.half===true||s.note||s.price==null||!Number.isFinite(s.price)||s.price<0)continue;
  if(isFinite(weekly)&&!withinWeek(s))continue;
  if(!ends.has(s.end))ends.set(s.end,[]);
  ends.get(s.end)!.push(s);
 }
 const plans=new Map<string,Map<string,Plan>>();
 let current=new Map<string,Plan>([["0/0",{cost:0,days:0,spent:0,items:[]}]]);
 for(let d=from;d<=to;d=addDays(d,1)){
  const next=new Map<string,Plan>();
  function keep(p:Plan){
   const key=p.days+"/"+p.spent;
   if(p.cost<(next.get(key)?.cost??Infinity))next.set(key,p);
  }
  for(const p of current.values())keep(isFinite(weekly)&&d===monday(d)?{...p,spent:0}:p);
  plans.set(d,new Map(next));
  for(const s of ends.get(d)||[]){
   const n=weekdays(s.start,d).length;
   if(!n)continue;
   const price=amount(s,kids),reset=monday(s.start)!==monday(d);
   for(const p of plans.get(s.start)!.values()){
    const spent=isFinite(weekly)?price+(reset?0:p.spent):0;
    if(p.cost+price<=limit&&spent<=weekly)
     keep({days:p.days+n,spent,cost:p.cost+price,items:[...p.items,s]});
   }
  }
  current=next;
 }
 return [...current.values()].sort((a,b)=>b.days-a.days||a.cost-b.cost)[0];
}
