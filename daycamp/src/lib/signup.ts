import type {DcLang} from "./site";
import {tr} from "./translate";
export type Action={url:string;label:string};
export function signupUrl(raw:string,brand:string,place:string){
 try{
  const u=new URL(raw),host=u.hostname.replace(/^www\./,"");
  if(u.protocol!=="https:"||u.username||u.password||u.port)return "";
  if(brand==="futurekids" ? host!=="futurekids.io"||!/^\/camps\/[^/]+\/?$/.test(u.pathname):
    !(host==="frilingue.ch"&&u.pathname==="/anmeldung-sprachaufenthalt"||
      /^(familyhostel|family-hostel)\.ch$/.test(host)&&/^\/(?:fr\/|en\/|it\/)?daycamp\/?$/.test(u.pathname)))return "";
  u.searchParams.set("utm_source","daycamp.ch");
  u.searchParams.set("utm_medium","referral");
  u.searchParams.set("utm_campaign",brand);
  u.searchParams.set("utm_content",place);
  return u.href;
 }catch{return ""}
}
export const signupText=(l:DcLang)=>tr(l,"Zur Anmeldung","Inscription","Register","Iscrizione");
export const chooseText=(l:DcLang)=>tr(l,"Kurssprache wählen","Choisir la langue","Choose course language","Scegli la lingua");
export const dateText=(l:DcLang)=>tr(l,"Startdatum im Formular bestätigen.","Confirmez la date dans le formulaire.","Confirm the date on the form.","Conferma la data nel modulo.");
