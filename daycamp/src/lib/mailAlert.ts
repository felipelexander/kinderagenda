import {record} from "./metrics";
import {tr} from "./translate";
import type {DcLang} from "./site";
const actionBox=document.querySelector<HTMLElement>("#mail-action")!;
const lang=actionBox.dataset.lang as DcLang;
const t=(...args:[string,string,string,string])=>tr(lang,...args);
const failed=t("Der Versand ist momentan nicht erreichbar. Bitte später erneut versuchen oder info@frilingue.ch kontaktieren.","Service indisponible. Réessayez plus tard ou contactez info@frilingue.ch.","Service unavailable. Try later or contact info@frilingue.ch.","Servizio non disponibile. Riprova più tardi o contatta info@frilingue.ch.");
async function send(payload:object){
 const key=import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
 const res=await fetch(import.meta.env.PUBLIC_SUPABASE_URL+"/functions/v1/daycamp-alerts",{
  method:"POST",headers:{"Content-Type":"application/json",apikey:key,Authorization:"Bearer "+key},
  body:JSON.stringify(payload),signal:AbortSignal.timeout(25000)
 });
 if(!res.ok)throw Error();
 return (await res.json()).ok===true;
}
const signup=document.querySelector<HTMLFormElement>("#email-alert form");
if(signup){
 const section=document.getElementById("email-alert")!;
 const picks=document.getElementById("picks")!;
 const observer=new MutationObserver(async()=>{
   if(picks.hidden)return;
   try{
    section.hidden=!await send({action:"available"});
    if(!section.hidden)observer.disconnect();
   }catch{section.hidden=true}
 });
 observer.observe(picks,{attributes:true,attributeFilter:["hidden"]});
 const button=signup.querySelector("button")!;
 const status=document.querySelector<HTMLElement>("#email-alert [role=status]")!;
 signup.onsubmit=async e=>{
  e.preventDefault();
  const source=document.querySelector<HTMLFormElement>("#match > form")!;
  const data=new FormData(source);
  data.delete("stay");
  const filters={...Object.fromEntries(data),topic:data.getAll("topic")};
  const email=signup.querySelector<HTMLInputElement>("[type=email]")!.value.trim();
  button.disabled=true;status.textContent="…";
  try{
   if(!await send({action:"subscribe",lang,email,filters,consent:true}))throw Error();
   signup.reset();
   status.textContent=t("Prüfe dein Postfach und den Spamordner. Der Link gilt 24 Stunden. Mehrfachanfragen werden begrenzt.","Consultez votre boîte et vos spams. Lien valable 24 h. Les demandes répétées sont limitées.","Check your inbox and spam folder. Links expire after 24 hours. Repeat requests are limited.","Controlla la posta e lo spam. Link valido 24 ore. Le richieste ripetute sono limitate.");
  }catch{status.textContent=failed}
  finally{button.disabled=false}
 };
}
function handleLink(){
 const parts=location.hash.match(/^#alert-(confirm|stop)=([a-f0-9-]{36})$/);
 if(!parts)return;
 const [,action,token]=parts;
 history.replaceState(null,"",location.pathname+location.search);
 const confirm=action==="confirm";
 const button=actionBox.querySelector("button")!;
 const status=actionBox.querySelector<HTMLElement>("[role=status]")!;
 actionBox.hidden=false;
 button.hidden=false;
 status.textContent="";
 button.textContent=confirm?t("Camp-Alarm bestätigen","Confirmer l’alerte","Confirm alert","Conferma avviso"):t("E-Mail-Alarm abbestellen","Se désabonner","Unsubscribe","Annulla avviso");
 button.focus();
 button.onclick=async()=>{
  button.disabled=true;
  try{
   const ok=await send({action,token});
   if(ok&&confirm)record("alert","confirmed");
   status.textContent=!ok?t("Link abgelaufen oder bereits verwendet.","Lien expiré ou déjà utilisé.","Link expired or already used.","Link scaduto o già usato."):confirm?t("Dein E-Mail-Alarm ist aktiv.","Alerte activée.","Email alert active.","Avviso attivato."):t("Der E-Mail-Alarm wurde abbestellt.","Alerte supprimée.","Unsubscribed.","Avviso annullato.");
   button.hidden=true;status.focus();
  }catch{status.textContent=failed}
  finally{button.disabled=false}
 };
}
handleLink();
window.addEventListener("hashchange",handleLink);
