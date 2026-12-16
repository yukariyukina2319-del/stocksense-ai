import type { PricePoint, RangeKey } from "@/types";
import { getJson, ymd } from "../http";
import { ProviderError, type NewsProvider, type Quote, type RawNews, type StockDataProvider, type SymbolSearchResult } from "../types";

/**
 * Finnhub (https://finnhub.io) — free tier covers quotes, company news, market news, symbol search.
 * Historical candles may need a paid plan; the repository falls back to simulated history if this fails.
 */
const BASE = "https://finnhub.io/api/v1";

const RESOLUTION: Record<RangeKey, { res: string; seconds: number }> = {
  "1D": { res: "5", seconds: 24 * 3600 },
  "1W": { res: "60", seconds: 7 * 24 * 3600 },
  "1M": { res: "D", seconds: 31 * 24 * 3600 },
  "1Y": { res: "W", seconds: 366 * 24 * 3600 },
};

interface FinnhubQuote { c: number; d: number | null; dp: number | null; pc: number }
interface FinnhubCandles { s: string; c?: number[]; t?: number[] }
interface FinnhubNews { id: number; headline: string; summary: string; source: string; datetime: number; url: string; related?: string }
interface FinnhubSearch { result: { symbol: string; description: string; type: string }[] }

export class FinnhubProvider implements StockDataProvider, NewsProvider {
  readonly id = "finnhub" as const;
  constructor(private readonly apiKey: string) {}

  private url(path: string, params: Record<string, string | number>) {
    const q = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), token: this.apiKey });
    return `${BASE}${path}?${q.toString()}`;
  }

  async getQuote(symbol: string): Promise<Quote> {
    const q = await getJson<FinnhubQuote>(this.url("/quote", { symbol }), "Finnhub");
    if (!q || !q.c) throw new ProviderError(`ไม่พบราคา ${symbol} บน Finnhub`, "Finnhub");
    const changePct = q.dp ?? (q.pc ? ((q.c - q.pc) / q.pc) * 100 : 0);
    return { symbol, price: q.c, changePct };
  }

  async getSeries(symbol: string, range: RangeKey): Promise<PricePoint[]> {
    const to = Math.floor(Date.now() / 1000);
    const { res, seconds } = RESOLUTION[range];
    const data = await getJson<FinnhubCandles>(
      this.url("/stock/candle", { symbol, resolution: res, from: to - seconds, to }),
      "Finnhub",
    );
    if (data.s !== "ok" || !data.c || !data.t) {
      throw new ProviderError(`Finnhub ไม่มีข้อมูลกราฟของ ${symbol} (อาจต้องใช้แพ็กเกจที่รองรับ)`, "Finnhub");
    }
    return data.t.map((t, i) => ({ t: t * 1000, p: data.c![i] }));
  }

  async search(query: string): Promise<SymbolSearchResult[]> {
    const data = await getJson<FinnhubSearch>(this.url("/search", { q: query }), "Finnhub");
    return (data.result ?? []).slice(0, 15).map((r) => ({
      symbol: r.symbol.replace(/\.BK$/, ""),
      name: r.description,
      market: r.symbol.endsWith(".BK") ? "TH" : r.symbol.includes(".") ? "OTHER" : "US",
    }));
  }

  async getCompanyNews(symbol: string): Promise<RawNews[]> {
    const to = new Date();
    const from = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const data = await getJson<FinnhubNews[]>(
      this.url("/company-news", { symbol, from: ymd(from), to: ymd(to) }),
      "Finnhub",
    );
    return (data ?? []).slice(0, 12).map((n) => mapNews(n, [symbol.replace(/\.BK$/, "")]));
  }

  async getMarketNews(): Promise<RawNews[]> {
    const data = await getJson<FinnhubNews[]>(this.url("/news", { category: "general" }), "Finnhub");
    return (data ?? []).slice(0, 12).map((n) => mapNews(n, []));
  }
}

function mapNews(n: FinnhubNews, symbols: string[]): RawNews {
  return {
    id: `fh-${n.id}`,
    symbols,
    headline: n.headline,
    summary: n.summary,
    source: n.source,
    publishedAt: n.datetime * 1000,
    url: n.url,
  };
}
