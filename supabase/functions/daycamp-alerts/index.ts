import {createClient} from "npm:@supabase/supabase-js@2.49.8";
import {match,identity,type Filters,type Session} from "./match.ts";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const origin="https://daycamp.ch";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization,apikey,content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
const response=(ok:boolean,status=200)=>Response.json({ok},{status,headers:cors});
const now=()=>new Date().toISOString();
const date=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Zurich"}).format(new Date());
const sender="info@frilingue.ch";

const languages=["de","fr","en","it"];
const paths=["/campberater","/fr/conseiller","/en/advisor","/it/consulente"];
const copy=[
 ["Camp-Alarm bestätigen","Bestätige deine Suche innerhalb von 24 Stunden. Eine bisherige Suche wird ersetzt. Bei neuen Terminen erhältst du 180 Tage lang höchstens eine Nachricht pro Tag. Falls du keine Suche angelegt hast, ignoriere diese Nachricht.","Neue Termine für deine Suche","Verfügbarkeit und Preis direkt beim Anbieter prüfen.","Camp-Alarm abbestellen"],
 ["Confirmer l’alerte","Confirme ta recherche sous 24 heures. Elle remplacera toute recherche précédente. En cas de nouvelles dates, tu recevras au maximum un message par jour pendant 180 jours. Si tu n’as rien demandé, ignore ce message.","Nouvelles dates pour ta recherche","Vérifie les places et les tarifs auprès de l’organisateur.","Se désabonner"],
 ["Confirm your camp alert","Confirm within 24 hours. This replaces any previous search. When new dates match, you will receive at most one email per day for 180 days. Ignore this email if you did not request it.","New dates for your search","Check prices and availability with the organiser.","Unsubscribe"],
 ["Conferma l’avviso","Conferma entro 24 ore. La nuova ricerca sostituisce la precedente. Riceverai al massimo un messaggio al giorno per 180 giorni quando ci sono nuove date. Se non hai fatto richiesta, ignora il messaggio.","Nuove date per la tua ricerca","Verifica prezzi e posti con l’organizzatore.","Annulla gli avvisi"]
];
const table=()=>db.from("daycamp_alerts");
const control=()=>db.from("daycamp_alert_control");
function check(error:unknown){if(error)throw Error("database")}
async function reserve(bucket:string,cap:number,seconds=86400){
 const {data,error}=await db.rpc("daycamp_reserve",{p_bucket:bucket,p_cap:cap,p_seconds:seconds});
 check(error);return data===true;
}
async function catalogue(lang:string):Promise<Session[]>{
 const res=await fetch(origin+"/campy/"+lang+".json",{signal:AbortSignal.timeout(8000)});
 if(!res.ok)throw Error("catalogue");
 const rows=await res.json();
 if(!Array.isArray(rows)||!rows.length||rows.some(r=>!/^\/(?:en\/|it\/|fr\/)?camp\/[a-zA-Z0-9%_.~-]+$/.test(r.url)))throw Error("catalogue");
 return rows;
}
async function sendfox(to:string,subject:string,text:string){
 const {data:key,error}=await db.rpc("sendfox_key");
 if(error||!key)throw Error("configuration");
 const body=JSON.stringify({from:"daycamp.ch · friLingue <"+sender+">",to:[to],subject,text});
 const fingerprint=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(body));
 const id=Array.from(new Uint8Array(fingerprint),n=>n.toString(16).padStart(2,"0")).join("");
 const res=await fetch("https://api.sendfox.com/transactional/emails",{
   method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"daycamp-"+id},
   body,signal:AbortSignal.timeout(8000)
 });
 if(!res.ok){
   const err=await res.json().catch(()=>({}));
   const code=err?.name??err?.error?.code??err?.code;
   if(code==="feature_not_available"){
     // Keep the provider's public setup instructions in the private job status, without account data.
     const help=String(err.fix||"").replace(/[^a-zA-Z .>]/g,"").slice(0,140);
     const link=String(err.link||"");
     const path=/^https:\/\/sendfox\.com\/[a-z/-]+$/.test(link)?link:"";
     throw Error("feature_not_available "+help+" "+path);
   }
   if(["account_paused","sandbox_recipient_not_allowed","account_restricted","recipient_suppressed","domain_not_verified","insufficient_scope","feature_not_available","monthly_quota_exceeded"].includes(code))throw Error(code);
   throw Error("mail-"+res.status);
 }
 const result=await res.json();
 if(!result.id&&!result.data?.id)throw Error("mail-response");
}
async function mail(row:{lang:string,email:string,token:string},hits?:Session[]){
 const i=languages.indexOf(row.lang),[confirm,intro,news,info,stop]=copy[i];
 const link=origin+paths[i]+"#alert-"+(hits?"stop":"confirm")+"="+row.token;
 const text=hits?[news,...hits.map(s=>s.title.replace(/[\r\n]/g," ")+" · "+s.dates+"\n"+origin+s.url),info,stop+"\n"+link]:[intro,confirm+"\n"+link];
 await sendfox(row.email,"daycamp.ch · "+(hits?news:confirm),text.join("\n\n")+"\n\nfrilingue GmbH · Stöckackerstrasse 93 · 3018 Bern\ninfo@frilingue.ch");
}
function validate(filters:Filters){
 if(!filters||typeof filters!=="object"||Array.isArray(filters))return false;
 return Object.entries(filters).every(([k,v])=>{
  if(k==="topic")return Array.isArray(v)&&v.length<=40&&v.every(t=>typeof t==="string"&&t.length<=80);
  if(typeof v!=="string"||v.length>80)return false;
  switch(k){
   case "q":return !/[\r\n@]/.test(v);
   case "age":return !v||/^\d{1,2}$/.test(v)&&Number(v)<=18;
   case "price":return !v||/^\d+(\.\d+)?$/.test(v);
   case "canton":return !v||/^[A-Z]{2}$/.test(v);
   case "lunch":case "half":return v==="on";
   case "from":case "until":return !v||/^\d{4}-\d{2}-\d{2}$/.test(v);
   default:return false;
  }
 })&&!(filters.from&&filters.until&&filters.from>filters.until);
}
async function digest(){
 const today=date();
 const {data,error}=await table().select("*").eq("active",true).gt("expires_at",now())
   .or("checked_at.is.null,checked_at.lt."+new Date(Date.now()-86400000).toISOString())
   .order("checked_at",{ascending:true,nullsFirst:true}).limit(12);
 check(error);
 const cache=new Map<string,Session[]>();
 for(const row of data??[]){
  if(!cache.has(row.lang))cache.set(row.lang,await catalogue(row.lang));
  const found=match(cache.get(row.lang)!,row.filters,today);
  const seen=new Set<string>(row.seen);
  const hits=found.filter(s=>!seen.has(identity(s))).slice(0,10);
  if(hits.length){
   if(!await reserve("digests",75))break;
   const still=await table().select("id").eq("id",row.id).eq("active",true).maybeSingle();
   check(still.error);if(!still.data)continue;
   await mail(row,hits);
   await new Promise(resolve=>setTimeout(resolve,250));
   hits.forEach(s=>seen.add(identity(s)));
  }
  check((await table().update({seen:[...seen],checked_at:now()}).eq("id",row.id)).error);
 }
}
async function run(worker:string){
 const claim=await control().update({running_until:new Date(Date.now()+150000).toISOString()}).eq("worker",worker)
   .or("running_until.is.null,running_until.lt."+now()).select("status,checked_at").maybeSingle();
 check(claim.error);
 if(!claim.data)return response(false,403);
 let status="ok";
 try{
  check((await table().delete().lte("expires_at",now())).error);
  check((await db.from("daycamp_alert_limits").delete().lt("expires_at",now())).error);
  // SendFox's reserved test recipient never delivers to a mailbox or consumes quota.
  if(claim.data.status!=="ok"){
    if(claim.data.status?.startsWith("feature_not_available") && Date.parse(claim.data.checked_at)>Date.now()-23*3600000){
      check((await control().update({running_until:null}).eq("worker",worker)).error);
      return response(false,503);
    }
    await sendfox("delivered@sendfoxmail.com","daycamp.ch · Integration test","Camp-Alarm · SendFox test");
    await catalogue("de");
  }
  await digest();
 }catch(e){status=e instanceof Error&&e.message.startsWith("feature_not_available ")?e.message:e instanceof Error&&/^(database|sender|catalogue|configuration|account_paused|account_restricted|sandbox_recipient_not_allowed|recipient_suppressed|domain_not_verified|insufficient_scope|feature_not_available|monthly_quota_exceeded|mail-response|mail-\d+)$/.test(e.message)?e.message:"retry"}
 check((await control().update({status,checked_at:now(),running_until:null}).eq("worker",worker)).error);
 return response(status==="ok",status==="ok"?200:503);
}
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return response(false,405);
 try{
  const worker=req.headers.get("x-daycamp-job");
  if(worker&&uuid.test(worker))return await run(worker);
  if(req.headers.get("origin")!==origin)return response(false,403);
  const raw=await req.text();
  if(raw.length>4500)return response(false,400);
  const {action,lang,email,filters,token,consent}=JSON.parse(raw);
  if(action==="available"){
    const state=await control().select("status,checked_at").eq("id",true).single();
    return response(state.data?.status==="ok"&&Date.parse(state.data.checked_at)>Date.now()-7200000);
  }
  if(action==="confirm"||action==="stop"){
    if(typeof token!=="string"||!uuid.test(token))return response(false,400);
    if(action==="stop"){check((await table().delete().eq("token",token)).error);return response(true)}
    const result=await db.rpc("daycamp_confirm",{p_token:token});
    check(result.error);return response(result.data===true);
  }
  if(action!=="subscribe"||consent!==true||!languages.includes(lang)||!validate(filters)||typeof email!=="string"||email.length>254||!/^[^\s@<>;,]+@[^\s@<>;,]+\.[a-zA-Z]{2,}$/.test(email))return response(false,400);
  const ready=await control().select("status,checked_at").eq("id",true).single();
  if(ready.data?.status!=="ok"||Date.parse(ready.data.checked_at)<Date.now()-7200000)return response(false,503);
  const address=email.toLowerCase();
  const ip=req.headers.get("x-forwarded-for")?.split(",").pop()?.trim()||"shared";
  const hash=async (s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))).join("-");
  if(!await reserve("ip:"+await hash(ip),6,3600))return response(false,429);
  if(!await reserve("mail:"+await hash(address),1,900))return response(true);
  if(!await reserve("confirmations",25))return response(false,429);
  const seen=match(await catalogue(lang),filters,date()).map(identity);
  const pending=await table().upsert({email:address,lang,filters,seen,active:false,token:crypto.randomUUID(),created_at:now(),expires_at:new Date(Date.now()+86400000).toISOString()},{onConflict:"email,active"}).select("email,lang,token").single();
  check(pending.error);
  await mail(pending.data!);
  return response(true);
 }catch{return response(false,503)}
});
