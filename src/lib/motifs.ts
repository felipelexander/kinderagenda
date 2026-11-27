// Eigene Illustrationen pro Thema (keine fremden Fotos). Strichzeichnungen in currentColor auf einem Farbfleck.
export const MOTIF_ORDER = ["natur", "technik", "kochen", "sport", "musik", "theater", "museum", "ausflug", "markt", "sprachcamp", "workshop"];

export const MOTIFS: Record<string, { tint: string; svg: string }> = {
  natur: { tint: "#cdeccf", svg: `<path d="M12 40c0-14 10-26 28-28-1 18-12 28-26 28"/><path d="M12 40l16-16"/><circle cx="36" cy="38" r="2.5"/><circle cx="41" cy="34" r="2"/><circle cx="31" cy="42" r="2"/>` },
  technik: { tint: "#cfe0fb", svg: `<circle cx="22" cy="24" r="8"/><path d="M22 10v4M22 34v4M8 24h4M32 24h4M12 14l3 3M29 31l3 3M12 34l3-3M29 17l3-3"/><path d="M34 30l6 12h-12l6-12z"/>` },
  kochen: { tint: "#ffe0c7", svg: `<path d="M14 22a8 8 0 0 1 10-8 8 8 0 0 1 14 4 6 6 0 0 1-2 12H16a6 6 0 0 1-2-8z"/><path d="M18 30v10h18V30"/>` },
  sport: { tint: "#d6f0ff", svg: `<circle cx="24" cy="24" r="14"/><path d="M24 10c-5 5-5 23 0 28M24 10c5 5 5 23 0 28M10 24h28"/>` },
  musik: { tint: "#ead9ff", svg: `<path d="M20 34V12l18-4v22"/><circle cx="16" cy="34" r="4"/><circle cx="34" cy="30" r="4"/>` },
  theater: { tint: "#ffd6dc", svg: `<path d="M10 12h18v10a9 9 0 0 1-18 0z"/><path d="M15 18h2M22 18h2M15 26c2 2 6 2 8 0"/><path d="M28 18h10v8a8 8 0 0 1-13 6"/><path d="M31 23h1M35 23h1"/>` },
  museum: { tint: "#e8e3d6", svg: `<path d="M8 18l16-8 16 8z"/><path d="M12 20v14M20 20v14M28 20v14M36 20v14M8 38h32"/>` },
  ausflug: { tint: "#d4f2ea", svg: `<path d="M24 40s12-11 12-20a12 12 0 0 0-24 0c0 9 12 20 12 20z"/><circle cx="24" cy="20" r="4"/>` },
  markt: { tint: "#fff0b8", svg: `<path d="M8 18l4-8h24l4 8z"/><path d="M8 18c0 3 3 4 5 4s4-1 4-4c0 3 3 4 4 4s4-1 4-4c0 3 3 4 4 4s5-1 5-4"/><path d="M12 22v16h24V22"/>` },
  sprachcamp: { tint: "#ffe3f1", svg: `<path d="M8 12h22v14H16l-6 5v-5H8z"/><path d="M24 30h6l6 5v-5h4V18h-8"/>` },
  workshop: { tint: "#ffe6cc", svg: `<path d="M14 34l18-18 4 4-18 18-6 2z"/><path d="M28 20l4 4"/><circle cx="14" cy="14" r="4"/><circle cx="34" cy="36" r="3"/>` },
};

export function motifFor(categories: string[]) {
  const key = MOTIF_ORDER.find((k) => categories.includes(k));
  return key ? { key, ...MOTIFS[key] } : null;
}
