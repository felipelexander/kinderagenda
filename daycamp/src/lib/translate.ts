import type { DcLang } from "./site";
export const tr=(lang:DcLang,de:string,fr:string,en:string,it:string)=>({de,fr,en,it})[lang];
