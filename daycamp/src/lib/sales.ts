// Only public catalog slugs and fixed buckets. No visitor IDs, answers or URLs.
const endpoint=import.meta.env.PUBLIC_SUPABASE_URL;
const key=import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
const host=document.referrer?new URL(document.referrer).hostname:"";
const via=new URLSearchParams(location.search).get("utm_source")||host;
const channel=host===location.hostname?"internal":!via?"direct":
 /chatgpt|openai|perplexity|claude|copilot|gemini/i.test(via)?"ai":
 /google|bing|duckduckgo|yahoo|ecosia/i.test(via)?"search":
 /facebook|instagram|linkedin|tiktok|youtube/i.test(via)?"social":"referral";
const automated=navigator.webdriver||/bot\b|crawler|spider|headlesschrome|lighthouse|pagespeed|preview|facebookexternalhit/i.test(navigator.userAgent);
const page=document.querySelector<HTMLElement>("[data-programme]");
function send(brand:string,metric:string,node:Element|null=page){
 if(automated)return;
 if(!endpoint||!key||location.hostname!=="daycamp.ch"||navigator.doNotTrack==="1"||
  (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl||location.pathname==="/dashboard")return;
 const post=(rpc:string,extra={})=>fetch(endpoint+"/rest/v1/rpc/"+rpc,{method:"POST",keepalive:true,credentials:"omit",referrerPolicy:"no-referrer",
 headers:{apikey:key,"Content-Type":"application/json"},
 body:JSON.stringify({p_brand:brand,p_metric:metric,p_channel:channel,...extra})}).catch(()=>{});
 if(!["active","dates","source"].includes(metric))post("daycamp_count");
 if(brand!=="site"){
  const slug=node?.closest<HTMLElement>("[data-camp],[data-product]")?.dataset;
  const id=slug?.product||slug?.camp||"";
  post("daycamp_step",{p_camp:/^(futurekids-|fri-night-|daycamp-(braunwald|liddes)-)[a-z0-9-]+$/.test(id)&&id.length<=120?id:"general"});
 }
}
const brand=page?.dataset.programme;
let seen=false,active=false,timer=0;
function engage(event?:Event){
 if(active||!brand||!seen||document.hidden||(event&&!event.isTrusted))return;
 active=true;
 clearTimeout(timer);
 send(brand,"active");
}
function visible(){
 clearTimeout(timer);
 if(document.visibilityState!=="visible")return;
 if(!seen){
  seen=true;
  if(channel!=="internal")send("site","entry");
  if(brand)send(brand,"view");
 }
 if(brand&&!active)timer=window.setTimeout(engage,10000);
}
visible();
document.addEventListener("visibilitychange",visible);
for(const name of ["pointerdown","keydown","wheel","click"])document.addEventListener(name,engage,{passive:true});
document.addEventListener("click",e=>{
 if(!e.isTrusted||!(e.target instanceof Element))return;
 const el=e.target.closest("a[href*='#dates-'],a[href='#stay-dates'],details[id^='dates-']>summary,#stay-dates details>summary");
 const owner=el?.closest<HTMLElement>("[data-owner]")?.dataset.owner||brand;
 if(el&&owner&&!(el.tagName==="SUMMARY"&&el.parentElement?.hasAttribute("open")))send(owner,"dates",el);
});
document.addEventListener("daycamp:advice",()=>send("site","advisor"));
document.addEventListener("click",e=>{
 const a=e.target instanceof Element?e.target.closest("a"):null;
 if(!a||!e.isTrusted)return;
 if(a.hasAttribute("data-source")){
  const owner=a.closest<HTMLElement>("[data-owner]")?.dataset.owner||brand;
  if(owner)send(owner,"source",a);
  return;
 }
 if(a.dataset.pick)send(a.dataset.pick,"recommend",a);
 const target=a.hostname.replace(/^www\./,"");
 const partner=target==="frilingue.ch"&&a.pathname==="/anmeldung-sprachaufenthalt"?"frilingue":
 target==="futurekids.io"&&a.pathname.startsWith("/camps/")&&!a.hasAttribute("data-source")?"futurekids":
 /^(family-hostel|familyhostel)\.ch$/.test(target)&&/\/daycamp\/?$/.test(a.pathname)&&!a.hasAttribute("data-source")?"frilingue":"";
 if(!partner)return;
 const url=new URL(a.href);
 url.searchParams.set("utm_source","daycamp.ch");
 url.searchParams.set("utm_medium","referral");
 url.searchParams.set("utm_campaign",partner);
 if(!url.searchParams.has("utm_content"))url.searchParams.set("utm_content",a.closest("[data-programme]")?"details":"catalog");
 a.href=url.href;
 send(partner,"handoff",a);
});
