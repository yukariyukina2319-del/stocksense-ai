import type { NewsItem, StockProfile } from "@/types";
import { plainText } from "./format";

/** Mock FX used only to put US and Thai stocks in one portfolio total. */
export const USD_THB = 34;

export type Action = "buy" | "wait" | "skip";

export interface Holding {
  symbol: string;
  shares: number;
  avgCost: number; // in the stock's own currency
}

export interface Advice {
  stock: StockProfile;
  action: Action;
  /** one line a beginner reads first */
  headline: string;
  /** every rule that fired, in plain Thai */
  reasons: string[];
  /** suggested amount for this round, THB (only for "buy") */
  suggestTHB?: number;
  /** portfolio weight in % after current holdings */
  weightPct: number;
}

export const ACTION_LABEL: Record<Action, string> = {
  buy: "ทยอยซื้อได้",
  wait: "รอจังหวะ",
  skip: "ยังไม่ต้องซื้อ",
};

const DAY = 24 * 60 * 60 * 1000;

export const toTHB = (value: number, stock: Pick<StockProfile, "currency">) => (stock.currency === "USD" ? value * USD_THB : value);

export function portfolioValue(holdings: Holding[], stocks: StockProfile[]) {
  let value = 0;
  let cost = 0;
  const bySymbol: Record<string, number> = {};
  for (const h of holdings) {
    const s = stocks.find((x) => x.symbol === h.symbol);
    if (!s || h.shares <= 0) continue;
    const v = toTHB(s.price * h.shares, s);
    bySymbol[h.symbol] = v;
    value += v;
    cost += toTHB(h.avgCost * h.shares, s);
  }
  return { value, cost, gain: value - cost, gainPct: cost ? ((value - cost) / cost) * 100 : 0, bySymbol };
}

/**
 * Transparent, rule-based "what to do today" for one stock. Every rule shows up in `reasons`
 * so the user can see exactly why. It is a learning aid, not investment advice.
 */
export function adviseStock(stock: StockProfile, news: NewsItem[], weightPct: number): Omit<Advice, "suggestTHB"> & { score: number } {
  const now = Date.now();
  const reasons: string[] = [];
  let score = 0;

  // 1) news of the past 7 days
  const recent = news.filter((n) => n.symbols.includes(stock.symbol) && now - n.publishedAt < 7 * DAY);
  const newsScore = recent.reduce((s, n) => s + (n.explanation.sentiment === "bullish" ? 1 : n.explanation.sentiment === "bearish" ? -1 : 0) * n.explanation.strength, 0);
  const top = [...recent].sort((a, b) => b.explanation.strength - a.explanation.strength)[0];
  if (newsScore >= 3) {
    score += 2;
    reasons.push(`ข่าว 7 วันล่าสุดเป็นบวก เช่น “${plainText(top!.headline)}”`);
  } else if (newsScore <= -3) {
    score -= 2;
    reasons.push(`ข่าว 7 วันล่าสุดเป็นลบ เช่น “${plainText(top!.headline)}” รอให้ข่าวร้ายจางก่อน`);
  } else {
    reasons.push(recent.length ? "ข่าวสัปดาห์นี้มีทั้งดีและร้าย ยังไม่มีทิศทางชัด" : "สัปดาห์นี้ไม่มีข่าวสำคัญ");
  }

  // 2) where the price sits between support and resistance
  const span = stock.resistance - stock.support;
  const pos = span > 0 ? (stock.price - stock.support) / span : 0.5;
  if (pos <= 0.3) {
    score += 1;
    reasons.push("ราคาอยู่ใกล้แนวรับ ไม่ได้ซื้อที่จุดแพง");
  } else if (pos >= 0.85) {
    score -= 1;
    reasons.push("ราคาใกล้หรือเกินแนวต้านแล้ว ซื้อตอนนี้เสี่ยงได้ราคาแพง");
  }

  // 3) don't chase big moves
  const d = stock.changes["1D"];
  if (d >= 3) {
    score -= 1;
    reasons.push(`วันนี้ขึ้นแรง ${d.toFixed(1)}% แล้ว ไม่ควรไล่ราคา รอให้ย่อตัวก่อน`);
  } else if (d <= -3 && newsScore < 0) {
    score -= 1;
    reasons.push(`วันนี้ร่วง ${d.toFixed(1)}% จากข่าวร้าย รอให้ราคานิ่งก่อน`);
  } else if (d <= -2 && newsScore > 0) {
    score += 1;
    reasons.push("ราคาย่อลงทั้งที่ข่าวยังดี เป็นจังหวะที่คนมักทยอยสะสม");
  }

  // 4) valuation and risk
  if (stock.pe && stock.pe > 80) {
    score -= 1;
    reasons.push(`P/E ${stock.pe.toFixed(0)} เท่า แพงมากเมื่อเทียบกับกำไร`);
  }
  if (stock.volatility >= 3) reasons.push("หุ้นแกว่งแรง ถ้าจะซื้อให้ซื้อน้อยกว่าปกติ");

  // 5) concentration
  if (weightPct >= 35) {
    score = Math.min(score, -1);
    reasons.push(`พอร์ตถือตัวนี้ ${weightPct.toFixed(0)}% แล้ว ไม่ควรเกิน 35% ต่อหุ้นหนึ่งตัว`);
  }

  const action: Action = score >= 2 ? "buy" : score >= 0 ? "wait" : "skip";
  const headline =
    action === "buy"
      ? "ข่าวหนุนและราคายังไม่แพง แบ่งซื้อทีละน้อยได้"
      : action === "wait"
        ? "ยังไม่มีจังหวะชัด ถือไว้หรือรอดูก่อน"
        : "มีเหตุผลให้รอ ยังไม่ต้องซื้อเพิ่มวันนี้";
  return { stock, action, headline, reasons, weightPct, score };
}

export function buildPlan(stocks: StockProfile[], news: NewsItem[], holdings: Holding[], monthlyBudgetTHB: number): Advice[] {
  const pv = portfolioValue(holdings, stocks);
  const raw = stocks.map((s) => adviseStock(s, news, pv.value ? ((pv.bySymbol[s.symbol] ?? 0) / pv.value) * 100 : 0));
  const buys = raw.filter((r) => r.action === "buy");
  // spread a weekly slice of the monthly budget over today's "buy" list; half size for jumpy stocks
  const weekly = monthlyBudgetTHB / 4;
  return raw
    .map((r) => {
      let suggestTHB: number | undefined;
      if (r.action === "buy" && weekly > 0) {
        const share = weekly / buys.length;
        suggestTHB = Math.round((r.stock.volatility >= 3 ? share / 2 : share) / 100) * 100;
      }
      return { stock: r.stock, action: r.action, headline: r.headline, reasons: r.reasons, weightPct: r.weightPct, suggestTHB };
    })
    .sort((a, b) => ["buy", "wait", "skip"].indexOf(a.action) - ["buy", "wait", "skip"].indexOf(b.action));
}
