import type {DcLang} from "./site";
import {tr} from "./translate";
export const plannerPath=(l:DcLang)=>tr(l,"/ferienplaner","/fr/planificateur","/en/holiday-planner","/it/pianificatore");
export const plannerName=(l:DcLang)=>tr(l,"Ferienplaner","Planificateur","Holiday planner","Pianificatore");
