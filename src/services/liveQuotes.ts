import { useSyncExternalStore } from "react";
import type { StockProfile } from "@/types";
import { findMockStock } from "@/data/stocks";

/**
 * Real prices inside the claude.ai app: the page asks Claude to search the web for current quotes
 * (the app's own network access is blocked there). Delayed quotes, refreshed every 15 minutes.
 */
export interface Quote {
  price: number;
  changePct: number;
}
export interface Source {
  url: string;
  title: string;
}
type Status = "off" | "loading" | "ok" | "error" | "unavailable";

let state = {
  quotes: {} as Record<string, Quote>,
  updatedAt: 0,
  sources: [] as Source[],
  status: "off" as Status,
  error: "",
};
const listeners = new Set<() => void>();
const set = (patch: Partial<typeof state>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export function useLiveQuotes() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
    () => state,
  );
}

export const LIVE_REFRESH_MS = 15 * 60 * 1000;

const DESCRIBE: Record<string, string> = {
  GOLD96: "Thai 96.5% gold bar SELL price in THB per 1 baht-weight (Gold Traders Association of Thailand)",
  XAU: "spot gold price in USD per troy ounce",
  USDTHB: "THB per 1 USD exchange rate",
  JPYTHB: "THB per 100 JPY exchange rate",
};

function describe(symbol: string): string | null {
  if (DESCRIBE[symbol]) return `${symbol}: ${DESCRIBE[symbol]}`;
  const s = findMockStock(symbol);
  if (!s) return null;
  return s.market === "TH" ? `${symbol}: ${s.name}, Stock Exchange of Thailand, price in THB` : `${symbol}: ${s.name}, US-listed, price in USD`;
}

export type Sampler = ((input: string, opts?: Record<string, unknown>) => Promise<{ text: string; sources?: Source[] }>) & {
  limits?: () => Promise<{ webSearch?: boolean }>;
};

export async function getSampler(): Promise<Sampler | null> {
  const c = (globalThis as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
  if (!c?.use) return null;
  try {
    return ((await c.use("sample")) as Sampler | null) ?? null;
  } catch {
    return null;
  }
}

export async function liveQuotesAvailable(): Promise<boolean> {
  const s = await getSampler();
  if (!s) return false;
  try {
    return !!(await s.limits?.())?.webSearch;
  } catch {
    return false;
  }
}

export async function refreshQuotes(symbols: string[]): Promise<void> {
  if (state.status === "loading") return;
  const lines = symbols.map(describe).filter(Boolean).slice(0, 30) as string[];
  const sample = await getSampler();
  if (!sample) {
    set({ status: "unavailable", error: "เปิดได้เฉพาะในแอป Claude" });
    return;
  }
  set({ status: "loading", error: "" });
  const prompt = `Search the web for the latest available market prices of these instruments. Today is ${new Date().toDateString()}.
${lines.join("\n")}

Reply with ONLY a JSON object, no other text:
{"quotes":[{"symbol":"<symbol as given>","price":<latest price as a number>,"changePct":<percent change vs previous close as a number>}]}
Leave out any symbol you could not find a reliable current price for. Do not guess.`;
  try {
    const res = await sample(prompt, { webSearch: true, modelTier: "default" });
    const m = res.text.match(/\{[\s\S]*\}/);
    if (!m) throw new Error("ไม่ได้รับข้อมูลราคา");
    const parsed = JSON.parse(m[0]) as { quotes?: { symbol?: unknown; price?: unknown; changePct?: unknown }[] };
    const quotes: Record<string, Quote> = { ...state.quotes };
    let n = 0;
    for (const q of parsed.quotes ?? []) {
      const sym = String(q.symbol ?? "").toUpperCase();
      const price = Number(q.price);
      const changePct = Number(q.changePct) || 0;
      const base = findMockStock(sym);
      // sanity check: reject wrong units / wrong instrument
      if (!base || !isFinite(price) || price <= 0 || price > base.price * 4 || price < base.price / 4 || Math.abs(changePct) > 30) continue;
      quotes[sym] = { price, changePct: Number(changePct.toFixed(2)) };
      n++;
    }
    if (!n) throw new Error("ค้นหาราคาไม่สำเร็จ ลองใหม่อีกครั้ง");
    const sources = (res.sources ?? []).filter((s) => /^https:\/\//.test(s.url)).slice(0, 8);
    set({ quotes, sources, updatedAt: Date.now(), status: "ok" });
  } catch (e) {
    const err = e as { code?: string; message?: string };
    set({
      status: err.code === "not_granted" ? "unavailable" : "error",
      error: err.code === "rate_limited" ? "ใช้งานถี่เกินไป ลองใหม่ภายหลัง" : err.code === "not_granted" ? "ยังไม่ได้อนุญาต" : (err.message ?? "เกิดข้อผิดพลาด"),
    });
  }
}

/** Use the real price when we have one; keep support/resistance in proportion. */
export function withLiveQuote(stock: StockProfile): StockProfile | null {
  const q = state.quotes[stock.symbol];
  if (!q) return null;
  const base = findMockStock(stock.symbol) ?? stock;
  const ratio = q.price / base.price;
  return {
    ...stock,
    price: q.price,
    priceSource: "real",
    changes: { ...stock.changes, "1D": q.changePct },
    support: Number((base.support * ratio).toFixed(2)),
    resistance: Number((base.resistance * ratio).toFixed(2)),
  };
}

export function liveRatio(symbol: string): number {
  const q = state.quotes[symbol];
  const base = findMockStock(symbol);
  return q && base ? q.price / base.price : 1;
}
