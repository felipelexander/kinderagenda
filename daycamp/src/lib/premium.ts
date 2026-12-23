import type {DcLang} from "./site";
import type {Session} from "./family";
import {tr} from "./translate";
import registrations from "./registration.json";
export const detail=(group:string,l:DcLang)=>(l==="de"?"":"/"+l)+"/frilingue/"+group.replace(/^fri-night-/,"");
export function photos(key:string){
 return [0,1,2].map(i=>"/brands/"+key+i+".webp");
}
export function gallery(s:Session){
 const key=s.canton==="GB"?"uk":s.tags.includes("family")?"family":s.tags.includes("winter")?"ski":
 s.tags.includes("adventure")?"adventure":s.tags.includes("creative")?"art":s.name.includes("Tennis")?"tennis":
 s.canton==="GL"?"braunwald":s.canton==="VS"?"liddes":s.town==="Schwarzsee"?"schwarzsee":"beach";
 return photos(key);
}
export function booking(s:Session){
 const slug=new URL(s.url).pathname.split("/").pop()! as keyof typeof registrations;
 const month=+s.start.slice(5,7);
 const season=month<3||month===12?"Winter":month<6?"Frühling":month<9?"Sommer":"Herbst";
 return (registrations[slug]||[]).filter(r=>r.season===season&&r.price===s.price&&s.languages.includes(r.lang));
}
export function programme(s:Session,l:DcLang){
 const t=(...v:[string,string,string,string])=>tr(l,...v);
 if(s.canton==="GB")return t("15 Stunden Englisch, Aktivitäten und lokale Ausflüge. Am Samstag steht ein Tagesausflug auf dem Programm.","15 heures d’anglais, activités et sorties locales. Excursion le samedi.","15 hours of English, local visits and activities, plus a full-day Saturday trip.","15 ore di inglese, attività ed escursioni locali. Sabato gita di un giorno.");
 if(s.tags.includes("winter"))return t("15 Stunden Ski oder Snowboard und 12 Stunden Sprachunterricht pro Woche.","15 heures de ski ou snowboard et 12 heures de langue par semaine.","15 hours of skiing or snowboarding and 12 hours of language classes per week.","15 ore di sci o snowboard e 12 ore di lingua a settimana.");
 if(s.tags.includes("creative"))return t("Morgens Sprachunterricht, an drei Nachmittagen eigene Kunstprojekte.","Langues le matin et trois après-midi de création artistique.","Morning language lessons and three afternoons of art projects.","Lingue al mattino e tre pomeriggi di progetti artistici.");
 if(s.tags.includes("adventure"))return t("Outdooraktivitäten und eine Hüttenübernachtung. Für längere Wanderungen braucht es feste Schuhe und Ausdauer.","Activités en plein air et nuit en refuge. Prévoir chaussures de randonnée et endurance.","Outdoor activities and a mountain hut night. Bring hiking boots and be ready for long walks.","Attività all’aperto e una notte in rifugio. Servono scarponi e resistenza.");
 if(s.name.includes("Tennis"))return t("Sechs Tennislektionen und 15 Stunden Sprachkurs pro Woche.","Six leçons de tennis et 15 heures de langue par semaine.","Six tennis lessons and 15 hours of language classes per week.","Sei lezioni di tennis e 15 ore di lingua a settimana.");
 if(s.tags.includes("family"))return t("Eltern reisen mit und können vor Ort arbeiten. Kinder besuchen das Camp. Zimmer und Kinderprogramm zusammen anfragen.","Les parents accompagnent les enfants et peuvent travailler sur place. Demandez un devis global.","Parents stay and can work on site while children join camp. Request a combined quote.","I genitori accompagnano i figli e possono lavorare sul posto. Richiedi un preventivo completo.");
 if(s.town==="Schwarzsee")return t("Standardwoche mit 20 Lektionen, zwei Workshops und drei Ausflügen am Schwarzsee.","20 leçons, deux ateliers et trois excursions au Lac Noir.","20 lessons, two workshops and three excursions at Schwarzsee.","20 lezioni, due laboratori e tre escursioni a Schwarzsee.");
 return t("Sprachunterricht in kleinen Gruppen, zwei Workshops, drei Ausflüge und gemeinsames Abendprogramm.","Langues en petits groupes, deux ateliers, trois excursions et animations le soir.","Small-group language classes, two workshops, three outings and evening activities.","Lingue in piccoli gruppi, due laboratori, tre escursioni e attività serali.");
}
