import type { PricePoint, RangeKey } from "@/types";
import { getJson } from "../http";
import { ProviderError, type NewsProvider, type Quote, type RawNews, type StockDataProvider, type SymbolSearchResult } from "../types";

/**
 * Alpha Vantage (https://www.alphavantage.co) — free tier is rate-limited (≈25 calls/day),
 * so the app caches results in memory. NEWS_SENTIMENT provides a sentiment score we pass to the explainer.
 */
const BASE = "https://www.alphavantage.co/query";

type Row = Record<string, string>;

export class AlphaVantageProvider implements StockDataProvider, NewsProvider {
  readonly id = "alphavantage" as const;
  constructor(private readonly apiKey: string) {}

  private async call<T>(params: Record<string, string>): Promise<T> {
    const q = new URLSearchParams({ ...params, apikey: this.apiKey });
    const data = await getJson<T & { Note?: string; Information?: string; "Error Message"?: string }>(`${BASE}?${q}`, "Alpha Vantage");
    const msg = data.Note ?? data.Information ?? data["Error Message"];
    if (msg) throw new ProviderError(`Alpha Vantage: ${msg}`, "Alpha Vantage");
    return data;
  }

  async getQuote(symbol: string): Promise<Quote> {
    const data = await this.call<{ "Global Quote"?: Row }>({ function: "GLOBAL_QUOTE", symbol });
    const g = data["Global Quote"];
    if (!g || !g["05. price"]) throw new ProviderError(`ไม่พบราคา ${symbol} บน Alpha Vantage`, "Alpha Vantage");
    return {
      symbol,
      price: Number(g["05. price"]),
      changePct: Number((g["10. change percent"] ?? "0").replace("%", "")),
    };
  }

  async getSeries(symbol: string, range: RangeKey): Promise<PricePoint[]> {
    const spec: Record<RangeKey, { fn: string; key: string; extra?: Record<string, string>; take: number }> = {
      "1D": { fn: "TIME_SERIES_INTRADAY", key: "Time Series (5min)", extra: { interval: "5min" }, take: 78 },
      "1W": { fn: "TIME_SERIES_INTRADAY", key: "Time Series (60min)", extra: { interval: "60min" }, take: 40 },
      "1M": { fn: "TIME_SERIES_DAILY", key: "Time Series (Daily)", take: 22 },
      "1Y": { fn: "TIME_SERIES_WEEKLY", key: "Weekly Time Series", take: 52 },
    };
    const s = spec[range];
    const data = await this.call<Record<string, Record<string, Row>>>({ function: s.fn, symbol, ...(s.extra ?? {}) });
    const series = data[s.key];
    if (!series) throw new ProviderError(`Alpha Vantage ไม่มีข้อมูลกราฟของ ${symbol}`, "Alpha Vantage");
    return Object.entries(series)
      .slice(0, s.take)
      .map(([time, row]) => ({ t: new Date(time.replace(" ", "T")).getTime(), p: Number(row["4. close"]) }))
      .sort((a, b) => a.t - b.t);
  }

  async search(query: string): Promise<SymbolSearchResult[]> {
    const data = await this.call<{ bestMatches?: Row[] }>({ function: "SYMBOL_SEARCH", keywords: query });
    return (data.bestMatches ?? []).slice(0, 15).map((m) => ({
      symbol: m["1. symbol"].replace(/\.BK$/, ""),
      name: m["2. name"],
      market: m["4. region"] === "United States" ? "US" : m["4. region"] === "Thailand" ? "TH" : "OTHER",
    }));
  }

  private async news(params: Record<string, string>, symbols: string[]): Promise<RawNews[]> {
    const data = await this.call<{ feed?: AvFeedItem[] }>({ function: "NEWS_SENTIMENT", limit: "20", ...params });
    return (data.feed ?? []).slice(0, 12).map((f, i) => ({
      id: `av-${f.time_published}-${i}`,
      symbols,
      headline: f.title,
      summary: f.summary,
      source: f.source,
      publishedAt: parseAvTime(f.time_published),
      url: f.url,
      sentimentScore: symbols[0]
        ? Number(f.ticker_sentiment?.find((t) => t.ticker === symbols[0])?.ticker_sentiment_score ?? f.overall_sentiment_score)
        : Number(f.overall_sentiment_score),
    }));
  }

  getCompanyNews(symbol: string): Promise<RawNews[]> {
    return this.news({ tickers: symbol }, [symbol.replace(/\.BK$/, "")]);
  }

  getMarketNews(): Promise<RawNews[]> {
    return this.news({ topics: "financial_markets" }, []);
  }
}

interface AvFeedItem {
  title: string;
  url: string;
  time_published: string;
  summary: string;
  source: string;
  overall_sentiment_score: number | string;
  ticker_sentiment?: { ticker: string; ticker_sentiment_score: string }[];
}

function parseAvTime(s: string): number {
  // 20241016T123000
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?$/.exec(s);
  if (!m) return Date.now();
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
}
