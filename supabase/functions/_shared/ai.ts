// Gemeinsamer Claude-Zugang für alle Kinderagenda-Funktionen.
//
// - Modell nach Aufgabe: "light" für Auswählen/Zuordnen, "write" für Texte und Fakten mit Zitat (zurzeit beide Haiku).
//   Das grosse Modell wird hier bewusst nicht angeboten.
// - Budget: Vor jedem Aufruf wird geprüft, ob das Monatsbudget (kinderagenda.ai_settings) noch reicht.
//   Ist es aufgebraucht, wirft der Aufruf BudgetExceeded und die Funktion hört sauber auf.
// - Protokoll: Jeder Aufruf schreibt Tokens und Kosten nach kinderagenda.ai_usage.
// - Schlüssel: ANTHROPIC_API_KEY_KINDERAGENDA (eigenes Budget in der Anthropic-Console), sonst ANTHROPIC_API_KEY.

import Anthropic from "npm:@anthropic-ai/sdk@1.14.0";

// 2.12.2026 (Philipp): überall Haiku – reicht vorerst, Zahlen prüft ohnehin der Code (wörtliches Zitat auf der Seite).
// Für ein besseres Modell später nur "write" wieder umstellen.
export const MODELS = { light: "claude-haiku-5-5", write: "claude-haiku-5-5" } as const;
export type Tier = keyof typeof MODELS;

// USD pro 1 Mio. Tokens [input, output]; Stand Preisliste 3.11.2026. Haiku über 100k Input-Tokens: [0.5, 2.5].
const PRICE: Record<string, [number, number]> = {
  "claude-haiku-5-5": [0.10, 0.50],
  "claude-sonnet-5-5": [2, 10],
  "claude-sonnet-5": [2, 10],
  "claude-opus-5-5": [4, 20],
  "claude-opus-4-8": [5, 25],
};

export class BudgetExceeded extends Error {
  constructor(left: number) { super(`KI-Monatsbudget aufgebraucht (Rest ${left.toFixed(2)} USD)`); this.name = "BudgetExceeded"; }
}

export class OutputTruncated extends Error {
  constructor() { super("KI-Antwort abgeschnitten (zu viele Termine auf einer Seite)"); this.name = "OutputTruncated"; }
}

function cost(model: string, u: any) {
  const [pin, pout] = PRICE[model] ?? PRICE["claude-opus-5-5"]; // unbekanntes Modell: vorsichtig teuer rechnen
  const input = (u?.input_tokens ?? 0) + (u?.cache_creation_input_tokens ?? 0) * 1.25 + (u?.cache_read_input_tokens ?? 0) * 0.1;
  const big = model === "claude-haiku-5-5" && (u?.input_tokens ?? 0) > 100_000;
  const [i, o] = big ? [0.5, 2.5] : [pin, pout];
  return (input * i + (u?.output_tokens ?? 0) * o) / 1_000_000;
}

export function makeAI(db: any, fn: string) {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY_KINDERAGENDA") ?? Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return null;
  const client = new Anthropic({ apiKey });

  async function json<T = any>(o: { tier: Tier; system: string; user: string; schema: object; maxTokens?: number }): Promise<T | null> {
    const { data: left, error } = await db.rpc("ai_budget_left");
    if (error) throw new Error(`Budget nicht lesbar: ${error.message}`); // ohne Budgetprüfung kein Aufruf
    if (left != null && Number(left) <= 0) throw new BudgetExceeded(Number(left));

    const model = MODELS[o.tier];
    const params: any = {
      model, max_tokens: o.maxTokens ?? 8000,
      output_config: { effort: "low", format: { type: "json_schema", schema: o.schema } },
      system: o.system, messages: [{ role: "user", content: o.user }],
    };
    // Haiku hat keinen serverseitigen Fallback; Sonnet bekommt ihn ("default" = Weiterleitung je nach Ablehnungsgrund)
    const res: any = model === MODELS.light
      ? await client.messages.create(params)
      : await client.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });

    const used = res.model ?? model;
    await db.from("ai_usage").insert({
      id: crypto.randomUUID(), fn, model: used,
      input_tokens: res.usage?.input_tokens ?? 0, output_tokens: res.usage?.output_tokens ?? 0,
      cache_read_tokens: res.usage?.cache_read_input_tokens ?? 0, cost_usd: cost(used, res.usage),
    });
    if (res.stop_reason === "refusal") return null;
    if (res.stop_reason === "max_tokens") throw new OutputTruncated();
    const text = res.content?.find((b: any) => b.type === "text")?.text;
    return text ? JSON.parse(text) as T : null;
  }
  return { json };
}
