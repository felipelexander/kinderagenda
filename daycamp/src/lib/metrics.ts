// Anonymous event interface for an existing, consent-managed analytics adapter.
// Never send names, coordinates, search text, URLs, query strings or alert tokens.
declare global { interface Window {dataLayer?:unknown[]} }
export function record(event:string,category:string){
 const detail={event:"daycamp_"+event,category};
 window.dispatchEvent(new CustomEvent("daycamp:metric",{detail}));
 if(Array.isArray(window.dataLayer))window.dataLayer.push(detail);
}
const source=new URLSearchParams(location.search).get("utm_source")||document.referrer;
const ai=source.match(/(?:^|[./])(chatgpt|perplexity|claude|copilot|gemini)(?:\.|$)/i);
if(ai)record("ai",ai[1].toLowerCase());
if(/^\/(?:(?:fr|en|it)\/)?camp\//.test(location.pathname))record("camp",location.pathname.split("/camp/")[1].split("/")[0]);
document.addEventListener("click",e=>{
 const a=e.target instanceof Element?e.target.closest("a"):null;
 if(!a)return;
 const host=a.hostname.replace(/^www\./,"");
 const domains=["futurekids.io","frilingue.ch","family-hostel.ch","familyhostel.ch","familymap.ch"];
 if(domains.includes(host))record("outbound",host);
});
