import type {DayCamp} from "./data";
import snapshot from "./weekly.json";
const origin="https://www.ecolint-camps.ch";
const subjects=[
 ["5532","Biology HL","biology-hl",16],
 ["5533","Physics HL/SL","physics-hl-sl",18],
 ["5534","Mathematics AI SL","mathematics-ai-sl",18],
 ["5535","Mathematics AA SL","mathematics-aa-sl",18],
 ["5536","Chemistry HL/SL","chemistry-hl-sl",16],
 ["5537","Economics HL/SL","economics-hl-sl",16],
] as const;
export function variation(url:string){
 try{const u=new URL(url);return u.origin===origin?u.searchParams.get("v"):null}catch{return null}
}
const swiss=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Zurich"});
const date=(iso:string)=>swiss.format(new Date(iso));
export function catalogueRows(input:DayCamp[],now:string):DayCamp[]{
 const known=new Set(input.map(d=>variation(d.source_url)));
 const prices=new Map(snapshot.rows.map(r=>[r.id,r]));
 const out=input.map(d=>{
  if(d.organizer_name!=="Ecolint")return d;
  const offer=prices.get(variation(d.source_url)||"");
  if(!offer?.price||offer.price===d.price_chf||offer.start!==date(d.starts_at)||offer.end!==date(d.ends_at||d.starts_at)||d.price_note||Date.parse(d.updated_at||"")>Date.parse(snapshot.asOf))return d;
  return {...d,price_chf:offer.price,updated_at:snapshot.asOf};
 });
 for(const [id,name,slug,start] of subjects){
  const offer=prices.get(id);
  if(known.has(id)||!offer||offer.start!=="2027-02-"+start||offer.end!=="2027-02-"+(start+1)||date(now)>="2027-02-"+start)continue;
  const url=origin+offer.path;
  const deadline=String(start-1);
  out.push({
   id:"ecolint-ib-"+id,slug:"ecolint-ib-"+slug+"-2027",title:"IB "+name+" · Year 13 only",organizer_name:"Ecolint",
   created_at:"2026-12-23T07:30:00Z",updated_at:"2026-12-23T07:30:00Z",
   starts_at:offer.start+"T08:00:00Z",ends_at:offer.end+"T15:00:00Z",all_day:false,
   day_start:"09:00",day_end:"16:00",half_day:false,lunch_included:null,price_chf:offer.price,price_note:null,
   age_min:17,age_max:19,locality:"Genève",canton:"GE",venue_name:"Campus des Nations",address:null,zip:null,
   lat:null,lon:null,lang:"en",camp_kind:"day",categories:[],own_offer:false,attraction_id:null,place_id:null,
   source_url:url,registration_url:url,source_label:"Ecolint Camps",
   summary_de:"Zweitägige IB-Prüfungsvorbereitung auf Englisch, ausschliesslich für Year 13. Anmeldung bis "+deadline+". Februar 2027 um 15 Uhr. Ecolint-Schüler erhalten eine Ermässigung.",
   summary_fr:"Deux jours de révision du BI en anglais, réservés aux élèves de Year 13. Inscription avant le "+deadline+" février 2027 à 15 h. Réduction pour les élèves Ecolint.",
   summary_en:"Two days of IB exam revision in English for Year 13 students only. Registration closes on "+deadline+" February 2027 at 15:00. Ecolint students receive a discount.",
   summary_it:"Due giorni di ripasso per gli esami IB in inglese, solo per studenti di Year 13. Iscrizione entro le 15 del "+deadline+" febbraio 2027. Sconto per studenti Ecolint."
  } as DayCamp);
 }
 return out;
}
