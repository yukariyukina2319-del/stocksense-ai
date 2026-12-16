import type { NewsItem, PricePoint, RangeKey, StockProfile } from "@/types";

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const RANGE_CONFIG: Record<RangeKey, { span: number; points: number; label: string; stepTradingDays: number }> = {
  "1D": { span: 6.5 * HOUR, points: 79, label: "วันนี้", stepTradingDays: 1 / 78 },
  "1W": { span: 7 * DAY, points: 85, label: "1 สัปดาห์", stepTradingDays: 5 / 84 },
  "1M": { span: 30 * DAY, points: 61, label: "1 เดือน", stepTradingDays: 21 / 60 },
  "1Y": { span: 365 * DAY, points: 105, label: "1 ปี", stepTradingDays: 252 / 104 },
};

export const RANGES: RangeKey[] = ["1D", "1W", "1M", "1Y"];

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-9);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Build a deterministic, realistic-looking price series for a mock stock.
 * - Random walk scaled by the stock's volatility
 * - A jump at the moment each attached news item was published (so pins sit on real moves)
 * - Drift-corrected so the series ends at `stock.price` and starts at the range's % change
 */
export function generateSeries(stock: StockProfile, range: RangeKey, news: NewsItem[], now = Date.now()): PricePoint[] {
  const cfg = RANGE_CONFIG[range];
  const n = cfg.points - 1;
  const start = now - cfg.span;
  const stepMs = cfg.span / n;
  const rand = mulberry32(hashString(`${stock.symbol}-${range}`));
  const sigma = (stock.volatility / 100) * Math.sqrt(cfg.stepTradingDays) * 0.85;

  const times: number[] = [];
  for (let i = 0; i <= n; i++) times.push(Math.round(start + i * stepMs));

  const cum: number[] = [0];
  for (let i = 1; i <= n; i++) {
    let shock = 0;
    for (const item of news) {
      if (item.publishedAt > times[i - 1] && item.publishedAt <= times[i]) {
        shock += Math.log(1 + item.priceImpactPct / 100);
      }
    }
    cum.push(cum[i - 1] + sigma * gaussian(rand) + shock);
  }

  const target = Math.log(1 + stock.changes[range] / 100);
  const correction = target - (cum[n] - cum[0]);
  const adjusted = cum.map((c, i) => c + correction * (i / n));
  const last = adjusted[n];

  const decimals = stock.price < 100 ? 2 : 2;
  return adjusted.map((c, i) => ({
    t: times[i],
    p: Number((stock.price * Math.exp(c - last)).toFixed(decimals)),
  }));
}

/** Index of the first chart point at/after the news time; -1 when outside the range. */
export function indexForTime(series: PricePoint[], t: number): number {
  if (series.length === 0) return -1;
  if (t < series[0].t || t > series[series.length - 1].t) return -1;
  for (let i = 0; i < series.length; i++) {
    if (series[i].t >= t) return i;
  }
  return series.length - 1;
}
