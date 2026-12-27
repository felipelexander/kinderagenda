// Only fixed buckets leave the browser. Never send form answers, ids or referrer URLs.
const endpoint=import.meta.env.PUBLIC_SUPABASE_URL;
const key=import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
const host=document.referrer?new URL(document.referrer).hostname:"";
const via=new URLSearchParams(location.search).get("utm_source")||host;
const channel=host===location.hostname?"internal":!via?"direct":
 /chatgpt|openai|perplexity|claude|copilot|gemini/i.test(via)?"ai":
 /google|bing|duckduckgo|yahoo|ecosia/i.test(via)?"search":
 /facebook|instagram|linkedin|tiktok|youtube/i.test(via)?"social":"referral";
function send(brand:string,metric:string){
 if(!endpoint||!key||location.hostname!=="daycamp.ch"||navigator.doNotTrack==="1"||
  (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl||location.pathname==="/dashboard")return;
 fetch(endpoint+"/rest/v1/rpc/daycamp_count",{method:"POST",keepalive:true,credentials:"omit",referrerPolicy:"no-referrer",
 headers:{apikey:key,"Content-Type":"application/json"},
 body:JSON.stringify({p_brand:brand,p_metric:metric,p_channel:channel})}).catch(()=>{});
}
if(channel!=="internal")send("site","entry");
const brand=document.querySelector<HTMLElement>("[data-programme]")?.dataset.programme;
if(brand)send(brand,"view");
document.addEventListener("daycamp:advice",()=>send("site","advisor"));
document.addEventListener("click",e=>{
 const a=e.target instanceof Element?e.target.closest("a"):null;
 if(!a)return;
 if(a.dataset.pick)send(a.dataset.pick,"recommend");
 const target=a.hostname.replace(/^www\./,"");
 const partner=target==="frilingue.ch"&&a.pathname==="/anmeldung-sprachaufenthalt"?"frilingue":
 target==="futurekids.io"&&a.pathname.startsWith("/camps/")&&!a.hasAttribute("data-source")?"futurekids":
 /^(family-hostel|familyhostel)\.ch$/.test(target)&&a.pathname.endsWith("/daycamp")&&!a.hasAttribute("data-source")?"frilingue":"";
 if(!partner)return;
 const url=new URL(a.href);
 url.searchParams.set("utm_source","daycamp.ch");
 url.searchParams.set("utm_medium","referral");
 url.searchParams.set("utm_campaign",partner);
 if(!url.searchParams.has("utm_content"))url.searchParams.set("utm_content",a.closest("[data-programme]")?"details":"catalog");
 a.href=url.href;
 send(partner,"handoff");
});
