const key = "daycamp.favorites.v1";
function read(): string[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(items) ? items.filter(x => typeof x === "string") : [];
  } catch { return []; }
}
export const saved = new Set(read());
const buttons = document.querySelectorAll<HTMLButtonElement>("[data-save]");
buttons.forEach(button => {
  const card=button.closest<HTMLElement>("[data-camp]")!;
  for (const alias of card.dataset.aliases?.split(" ") ?? []) {
    if (saved.delete(alias)) saved.add(card.dataset.camp!);
  }
});
function refresh() {
  buttons.forEach(button => {
    const active = saved.has(button.closest<HTMLElement>("[data-camp]")!.dataset.camp!);
    button.hidden = false;
    button.setAttribute("aria-pressed", String(active));
    button.textContent = active ? "♥" : "♡";
  });
  document.dispatchEvent(new Event("favoriteschange"));
}
buttons.forEach(button => button.onclick = () => {
  const id = button.closest<HTMLElement>("[data-camp]")!.dataset.camp!;
  toggleFavorite(id);
});
export function toggleFavorite(id:string){
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  try { localStorage.setItem(key, JSON.stringify([...saved])); }
  catch { /* Private browsing can restrict storage. Keep the in-memory list. */ }
  refresh();
}
function sync() {
  saved.clear();
  read().forEach(id => saved.add(id));
  refresh();
}
window.addEventListener("storage", sync);
window.addEventListener("pageshow", e => { if (e.persisted) sync(); });
refresh();
