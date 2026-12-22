// Daycamp-only corrections to published source records. Never revive a removed row.
// Sources checked 2026-12-22 against filmkids.ch/sportferien/ and the individual
// course pages, plus https://www.mssports.ch/en/football-camps/informations.
const reviewed="2026-12-22T23:19:00Z";
const film=new Map([
 ["zuerich-animationsfilm-morgen-sportferien-2027-woche-1",["09:00","12:00","31942"]],
 ["zuerich-animationsfilm-nachmittag-sportferien-2027-woche-1",["13:30","16:30","31943"]],
 ["zuerich-design-ein-videospiel-mit-candli-nachmittag-sportferien-2027-woche-1",["13:00","16:00","31949"]]
]);
const secondWeek="zuerich-animationsfilm-morgen-sportferien-2027-woche-2";
const duplicate=secondWeek+"-2027-02-22-d227e9";
const filmSource=(row,slug)=>row.source_url==="https://filmkids.ch/event/"+slug+"/";
function correct(row){
 const times=film.get(row.slug);
 if(times&&filmSource(row,row.slug)&&row.locality==="Zürich"&&row.camp_kind!=="overnight"&&
    row.starts_at.slice(0,10)==="2027-02-15"&&row.ends_at?.slice(0,10)==="2027-02-19"){
  const [start,end,code]=times;
  const animation=code!=="31949";
  return {...row,camp_kind:"day",half_day:true,day_start:start,day_end:end,
   address:"Vulkanstrasse 120",venue_name:null,organizer_name:"filmkids",zip:"8048",
   age_min:animation?8:9,age_max:13,price_chf:animation?220:250,
   price_note:animation?"Stadttarif Zürich. Auswärtige zahlen mehr.":row.price_note,
   registration_url:"https://www.stadt-zuerich.ch/sport-portal/angebot/"+code,
   summary_en:(animation?"Create a short animated film. Higher price outside Zurich.":"Design a video game with Candli.")+" Booking through Zurich’s sports office from 5 January 2027. Consent to image and usage rights is required.",
   summary_it:(animation?"Realizza un cortometraggio di animazione. Tariffa superiore per i non residenti.":"Crea un videogioco con Candli.")+" Iscrizioni presso il servizio sportivo di Zurigo dal 5 gennaio 2027. È necessario il consenso per i diritti di immagine e utilizzo."};
 }
 // The source points to the day registration, while the imported registration
 // points at a different product (4823, overnight). Only use the verified form.
 if(row.slug==="toplehrstellen-ch-football-camp-kreuzlingen-tg-2027-04-05-4f3578"&&
    row.source_url.startsWith("https://www.mssports.ch/en/allgemeines/formular/4430/F27-009/toplehrstellen.ch+Football+Camp/kreuzlingen-tg?")&&
    new Date(row.starts_at).toLocaleDateString("sv-SE",{timeZone:"Europe/Zurich"})==="2027-04-05"&&
    row.ends_at?.slice(0,10)==="2027-04-09"){
  return {...row,camp_kind:"day",registration_url:row.source_url,price_chf:315,price_note:null,
   title:"toplehrstellen.ch Football Camp Kreuzlingen",venue_name:"Bodenseearena (Hafenareal)",
   all_day:false,starts_at:"2027-04-05T07:30:00Z",ends_at:"2027-04-09T14:00:00Z",
   half_day:false,lunch_included:true,day_start:"09:30",day_end:"16:00",
   summary_de:"Fussball-Tagescamp von MS Sports für die Jahrgänge 2012 bis 2021. Die Kinder trainieren vormittags und nachmittags. Fünf Mittagessen sind inklusive. Die Anmeldung gilt für die Variante ohne Übernachtung.",
   summary_fr:"Stage de football MS Sports à la journée pour les enfants nés de 2012 à 2021. Entraînements matin et après-midi, cinq repas de midi inclus. Inscription sans hébergement.",
   summary_en:"MS Sports football day camp for children born in 2012–2021. Morning and afternoon training with five lunches included. Registration is for the non-residential programme.",
   summary_it:"Campo di calcio diurno MS Sports per bambini nati dal 2012 al 2021. Allenamenti al mattino e al pomeriggio, cinque pranzi inclusi. Iscrizione senza pernottamento."};
 }
 return row;
}
export function reviewedRows(rows){
 const original=rows.find(r=>r.slug===secondWeek&&r.camp_kind==="day"&&filmSource(r,secondWeek));
 const extra=original&&rows.find(r=>r.slug===duplicate&&filmSource(r,secondWeek)&&
   Date.parse(r.starts_at)===Date.parse(original.starts_at)&&Date.parse(r.ends_at)===Date.parse(original.ends_at));
 return rows.filter(r=>r!==extra).map(r=>{
  const d=correct(r);
  if(d===original&&extra)return {...d,aliases:[...new Set([...(d.aliases||[]),extra.slug])]};
  if(d===r)return r;
  return {...d,updated_at:Date.parse(r.updated_at)>Date.parse(reviewed)?r.updated_at:reviewed};
 });
}
