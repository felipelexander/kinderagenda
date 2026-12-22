import {tr} from "./translate";
import type {DcLang} from "./site";
export const mapPath=(l:DcLang)=>tr(l,"/karte","/fr/carte","/en/map","/it/mappa");
export const mapTitle=(l:DcLang)=>tr(l,"Camp-Karte","Carte des camps","Camp map","Mappa dei campi");
export const west=[
 ["geneve","Centres aérés à Genève","GE","Genève","Pour un camp en ville, vérifiez le lieu de rendez-vous du premier jour. Un accueil à Genève et une activité à l’extérieur peuvent avoir deux horaires différents."],
 ["lausanne","Camps de vacances à Lausanne","VD","Lausanne","Comparez le premier accueil du matin et la fin réelle de la garde. Pour les activités au bord du lac, demandez si un test de natation ou un équipement particulier est prévu."],
 ["fribourg","Accueil de vacances à Fribourg","FR","Fribourg","Demandez dans quelle langue les consignes sont données et si un accompagnement bilingue est prévu. Comparez les dates avec celles de votre école primaire."],
 ["vaud","Stages de vacances dans le canton de Vaud","VD","","Pour choisir entre la Côte, Lausanne et la Riviera, calculez le trajet aller-retour sur cinq jours. Vérifiez si le repas et les transports vers les activités sont compris."],
 ["suisse-romande","Camps de jour en Suisse romande","","","Explorez Genève, Vaud, Neuchâtel et le Jura ainsi que les cantons bilingues de Fribourg et du Valais et le Jura bernois. La langue de cette page ne garantit pas celle de l’activité."]
] as const;
export const westPath=(slug:string)=>"/fr/romandie/"+slug;
