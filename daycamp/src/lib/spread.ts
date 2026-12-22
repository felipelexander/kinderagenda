// Grosse Anbieter nicht vorne stapeln (Philipp, 21.12.2026: «nicht so viel MS-Sport»).
// MS Sports hat fast die Hälfte aller Daycamps; nach Datum sortiert füllen sie ganze Bildschirme.
// Regel: höchstens RUN Camps eines grossen Anbieters hintereinander. Was zurückgehalten wird, rückt
// nach dem nächsten anderen Camp nach; was am Ende übrig bleibt, steht unter «Weitere Sportcamps».
export const BIG_PROVIDERS = ["MS Sports"];
export const RUN = 2;
export const isBig = (organizer?: string | null) => !!organizer && BIG_PROVIDERS.includes(organizer.trim());

export function spread<T>(xs: T[], big: (x: T) => boolean, run = RUN): { main: T[]; rest: T[] } {
  // Nur grosse Anbieter (z. B. die Seite eines Anbieters): nichts umstellen.
  if (!xs.some((x) => !big(x))) return { main: xs.slice(), rest: [] };
  const main: T[] = [], queue: T[] = [];
  let streak = 0;
  for (const x of xs) {
    if (!big(x)) {
      main.push(x);
      streak = 0;
      while (queue.length && streak < run) { main.push(queue.shift()!); streak++; }
    } else if (!queue.length && streak < run) {
      main.push(x);
      streak++;
    } else queue.push(x);
  }
  return { main, rest: queue };
}

export const spreadOrder = <T>(xs: T[], big: (x: T) => boolean) => {
  const { main, rest } = spread(xs, big);
  return [...main, ...rest];
};
