import type { StockProfile } from "@/types";

/**
 * Mock mode only: nudges the simulated price a little every minute so the
 * "updates every minute" behaviour can be seen without a data provider.
 * Deterministic per symbol+minute, and it wanders at most ~0.6% from the base price.
 */
const START = Date.now();

function noise(symbol: string, minute: number): number {
  let h = 2166136261;
  const s = `${symbol}:${minute}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) / 4294967296) * 2 - 1;
}

export function tickStock(stock: StockProfile, now = Date.now()): StockProfile {
  const minutes = Math.floor((now - START) / 60000);
  if (minutes <= 0) return stock;
  let drift = 0;
  for (let m = 1; m <= Math.min(minutes, 240); m++) drift += noise(stock.symbol, Math.floor(START / 60000) + m);
  const pct = Math.max(-0.6, Math.min(0.6, drift * stock.volatility * 0.02));
  const price = Number((stock.price * (1 + pct / 100)).toFixed(2));
  const base1D = stock.price / (1 + stock.changes["1D"] / 100);
  return {
    ...stock,
    price,
    changes: { ...stock.changes, "1D": Number((((price - base1D) / base1D) * 100).toFixed(2)) },
  };
}
