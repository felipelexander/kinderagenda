import cities from "./cities.json";
import {slugify} from "../../../src/lib/i18n";
import {tr} from "./translate";
import type {DcLang} from "./site";
export {cities};
export type City=typeof cities[number];
export const cityPath=(l:DcLang,c:City)=>tr(l,"/umkreis/","/fr/autour/","/en/near/","/it/vicino/")+slugify(c.name)+"-"+c.code.toLowerCase();
export const monthlyPath=(l:DcLang)=>tr(l,"/blog/camp-radar","/fr/blog/radar","/en/blog/camp-radar","/it/blog/radar");
