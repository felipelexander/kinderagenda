import type { APIRoute } from "astro";

export function getStaticPaths() {
  return [0, 1, 2, 3].map(id => ({ params: { id: String(id) } }));
}

export const GET: APIRoute = ({ params }) => {
  const n = Number(params.id) * 53;
const [sky, sun, peaks, hill, pine] = [
  ["#bce6ff","#ffbf44","#668ac9","#5cb3a2","#135858"],
  ["#ffdfc0","#ff7950","#b68095","#7384aa","#313f68"],
  ["#cfeee3","#ffad38","#58a2a2","#92bd60","#175e48"],
  ["#dddafa","#ff9565","#837ac0","#5998b0","#263964"],
][n%4];
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 136" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
  <path fill="${sky}" d="M0 0H400V136H0Z"/>
  <circle fill="${sun}" cx="${80 + n%200}" cy="44" r="30"/>
  <g transform="${n%3 ? "" : "translate(400 0) scale(-1 1)"}">
    <path fill="white" opacity=".8" d="M24 38q1-11 14-9a15 15 0 0 1 29 1q14-2 15 8zM278 22q2-8 11-7a11 11 0 0 1 21 0q11-1 12 7z"/>
    <path fill="${peaks}" d="M0 118 102 44 139 78 203 16 294 103 337 52 400 103V136H0Z"/>
    <path fill="#fffaf4" d="m169 49 34-33 36 34-24-9-10 10-12-11zM80 60l22-16 19 18-18-6-6 6-5-6Z"/>
    <path fill="${hill}" d="M0 73Q85 66 220 109T400 82V136H0Z"/>
    <path fill="${pine}" d="M0 110Q141 145 280 94T400 78V136H0Z"/>
    ${[14,38,64,292,310,361,384].map((x,i)=>`<path transform="translate(${x} ${x<100?120:103}) scale(${0.55+(n+i*7)%10/14})" fill="${pine}" d="M0-65 -13-31H-7L-19-9H-3V6H3V-9H19L7-31H13Z"/>`).join("")}
    <path fill="#ff9841" d="M93 126l25-36 47 5 25 32z"/>
    <path fill="#ffe6a6" d="M93 126l25-36 24 37z"/>
    <path fill="${pine}" d="M106 126l12-23 12 23z"/>
  </g>
</svg>
`, { headers: { "Content-Type": "image/svg+xml" } });
};
