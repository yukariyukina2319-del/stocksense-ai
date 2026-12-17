import type { StockProfile } from "@/types";
import type { Pick } from "./recommend";

/**
 * Spread one month's money over the month and buy at better prices, using statistics:
 * prices are treated as a random walk with this asset's own volatility (plus a little of its 1-month trend).
 * For a limit price d% below today, the chance the price touches it within T trading days is
 *   P(touch) ≈ 2 · (1 − Φ((d − μT) / σ√T))
 * We place cheaper orders where that chance is still reasonable, and buy whatever is left at the end of the month.
 * Unspent money carries over to next month (up to one extra month). This is probability, not a forecast.
 */

export interface Tranche {
  label: string;
  /** when: "วันนี้", "ตั้งราคารอ", "สิ้นเดือน" */
  when: string;
  price?: number;
  /** % below today's price */
  dropPct: number;
  /** chance the price reaches this level this month */
  prob: number;
  amountTHB: number;
}

export interface MonthPick {
  key: string;
  label: string;
  symbol?: string;
  currency?: "USD" | "THB";
  amountTHB: number;
  tranches: Tranche[];
  /** expected saving vs buying everything today, % */
  expSavingPct: number;
  /** range the price may move in this month (about 2 in 3 chance) */
  low?: number;
  high?: number;
  note: string;
}

// standard normal CDF
function phi(x: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}

const round100 = (n: number) => Math.round(n / 100) * 100;

export function tradingDaysLeft(now = new Date()): number {
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  let n = 0;
  for (let d = new Date(now); d <= end; d.setDate(d.getDate() + 1)) if (d.getDay() !== 0 && d.getDay() !== 6) n++;
  return Math.max(1, n);
}

export function planPick(pick: Pick & { amountTHB: number }, stock: StockProfile | undefined, days: number): MonthPick {
  const base = { key: pick.key, label: pick.label, symbol: pick.symbol, amountTHB: pick.amountTHB };
  if (!stock || stock.volatility < 0.15) {
    return {
      ...base,
      tranches: [{ label: "ซื้อทั้งหมด", when: "วันนี้", dropPct: 0, prob: 1, amountTHB: pick.amountTHB }],
      expSavingPct: 0,
      note: "ราคาแทบไม่ขยับ รอไปก็ไม่ได้ราคาถูกลง ซื้อได้เลยเพื่อรับดอกเบี้ยเร็วขึ้น",
    };
  }
  const sigmaT = stock.volatility * Math.sqrt(days); // % over the rest of the month
  const muT = Math.max(-1, Math.min(1, stock.changes["1M"] / 21)) * days * 0.5; // half of recent trend, capped
  const touch = (d: number) => Math.min(1, 2 * (1 - phi((d + muT) / Math.max(sigmaT, 0.01))));
  // uptrend → buy more now (waiting may cost more); downtrend → wait more
  const nowShare = muT > 0.5 ? 0.4 : muT < -0.5 ? 0.15 : 0.25;
  const waitShare = 1 - nowShare - 0.2; // 20% always kept for the last trading day
  const levels = [
    { k: 0.5, share: waitShare * 0.55 },
    { k: 1.0, share: waitShare * 0.45 },
  ];
  const endShare = 1 - nowShare - levels.reduce((s, l) => s + l.share, 0);
  const tranches: Tranche[] = [{ label: "งวด 1", when: "วันนี้", dropPct: 0, prob: 1, amountTHB: round100(pick.amountTHB * nowShare) }];
  let saving = 0;
  levels.forEach((l, i) => {
    const d = Number((l.k * sigmaT).toFixed(1));
    const p = touch(d);
    saving += l.share * p * d;
    tranches.push({
      label: `งวด ${i + 2}`,
      when: "ตั้งราคารอ",
      dropPct: d,
      price: Number((stock.price * (1 - d / 100)).toFixed(2)),
      prob: p,
      amountTHB: round100(pick.amountTHB * l.share),
    });
  });
  tranches.push({
    label: "งวดสุดท้าย",
    when: "สิ้นเดือน",
    dropPct: 0,
    prob: 1,
    amountTHB: Math.max(0, pick.amountTHB - tranches.reduce((s, t) => s + t.amountTHB, 0)),
  });
  void endShare;
  return {
    ...base,
    currency: stock.currency,
    tranches,
    expSavingPct: Number(saving.toFixed(2)),
    low: Number((stock.price * (1 + (muT - sigmaT) / 100)).toFixed(2)),
    high: Number((stock.price * (1 + (muT + sigmaT) / 100)).toFixed(2)),
    note:
      muT > 0.5
        ? "แนวโน้มเดือนนี้เป็นขาขึ้น จึงซื้อตอนนี้มากขึ้น เพราะรอนานอาจได้ราคาแพงกว่า"
        : muT < -0.5
          ? "แนวโน้มเดือนนี้เป็นขาลง จึงเก็บเงินไว้รอซื้อราคาต่ำกว่ามากขึ้น"
          : "ไม่มีแนวโน้มชัด จึงแบ่งเท่า ๆ กันระหว่างซื้อเลยกับรอราคา",
  };
}

// ── flexible budget with carry-over ──
export interface BuyLogEntry {
  month: string; // YYYY-MM
  key: string;
  amountTHB: number;
  at: number;
}

export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export const prevMonthKey = (d = new Date()) => monthKey(new Date(d.getFullYear(), d.getMonth() - 1, 1));

/** Budget this month = normal monthly money + what was left (or overspent) last month, capped at ±1 month. */
export function monthBudget(monthly: number, log: BuyLogEntry[], lastMonthBudget: number | undefined) {
  const spentLast = log.filter((l) => l.month === prevMonthKey()).reduce((s, l) => s + l.amountTHB, 0);
  const carry = lastMonthBudget === undefined ? 0 : Math.max(-monthly, Math.min(monthly, lastMonthBudget - spentLast));
  const spent = log.filter((l) => l.month === monthKey()).reduce((s, l) => s + l.amountTHB, 0);
  const budget = Math.max(0, monthly + carry);
  return { budget, carry, spent, left: budget - spent };
}

