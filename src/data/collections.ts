import type { StockProfile } from "@/types";
import { ALL_STOCKS } from "./stocks";

/** Lists built from the (simulated) data in the app. For study, not recommendations. */

const isFx = (s: StockProfile) => s.sector === "ค่าเงิน";

export const POPULAR_50 = [
  "NVDA", "AAPL", "TSLA", "MSFT", "GOOGL", "AMZN", "META", "AVGO", "TSM", "NFLX",
  "AMD", "PLTR", "BRK.B", "JPM", "V", "KO", "COST", "LLY", "NVO", "BABA",
  "TM", "SONY", "PDD", "SE", "GRAB", "MELI", "VOO", "QQQ", "VT", "SCHD",
  "TLT", "BND", "GLD", "GOLD96", "XAU", "USDTHB", "PTT", "AOT", "DELTA", "CPALL",
  "ADVANC", "KBANK", "SCB", "GULF", "BDMS", "PTTEP", "CPN", "TDEX", "MINT", "KTC",
];

export function popular50(): StockProfile[] {
  return POPULAR_50.map((s) => ALL_STOCKS.find((x) => x.symbol === s)).filter((x): x is StockProfile => !!x);
}

/** highest 1-year return */
export function topGainers50(): StockProfile[] {
  return ALL_STOCKS.filter((s) => !isFx(s)).sort((a, b) => b.changes["1Y"] - a.changes["1Y"]).slice(0, 50);
}

/** smallest daily swings among things that still went up over the year */
export function steady20(): StockProfile[] {
  return ALL_STOCKS.filter((s) => !isFx(s) && s.changes["1Y"] > 0)
    .sort((a, b) => a.volatility - b.volatility)
    .slice(0, 20);
}
