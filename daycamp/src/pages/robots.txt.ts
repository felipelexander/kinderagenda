import type { APIRoute } from "astro";
import { IS_DEMO } from "../lib/data";
export const GET: APIRoute = ({ site }) =>
  new Response(IS_DEMO ? "User-agent: *\nDisallow: /\n" : `User-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap.xml", site).href}\n`, { headers: { "Content-Type": "text/plain" } });
