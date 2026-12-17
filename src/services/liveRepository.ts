import { MOCK_DAILY_BRIEF } from "@/data/dailyBrief";
import { findMockStock } from "@/data/stocks";
import type { DailyBrief, NewsItem, PricePoint, RangeKey, StockProfile } from "@/types";
import { generateSeries } from "@/utils/series";
import { toProviderSymbol } from "./http";
import { briefWithClaude, explainWithClaude, explainWithRules } from "./llm";
import { AlphaVantageProvider } from "./providers/alphaVantage";
import { FinnhubProvider } from "./providers/finnhub";
import type { NewsProvider, RawNews, Repository, ServiceConfig, StockDataProvider } from "./types";

const TTL = 5 * 60 * 1000;

/** Finnhub free tier allows 60 calls a minute: keep under 50 in any rolling minute. */
const calls: number[] = [];
async function limited<T>(fn: () => Promise<T>): Promise<T> {
  for (;;) {
    const now = Date.now();
    while (calls.length && now - calls[0] > 60_000) calls.shift();
    if (calls.length < 50) break;
    await new Promise((r) => setTimeout(r, 60_000 - (now - calls[0]) + 50));
  }
  calls.push(Date.now());
  return fn();
}
// gold and currencies are not on the free stock quote endpoint
const NOT_ON_PROVIDER = new Set(["GOLD96", "XAU", "USDTHB", "JPYTHB"]);

class Cache {
  private store = new Map<string, { at: number; value: unknown }>();
  async get<T>(key: string, load: () => Promise<T>, ttl = TTL): Promise<T> {
    const hit = this.store.get(key);
    if (hit && Date.now() - hit.at < ttl) return hit.value as T;
    const value = await load();
    this.store.set(key, { at: Date.now(), value });
    return value;
  }
}

/** Explanations are expensive (LLM) — keep them for the whole app session. */
const explanationCache = new Map<string, NewsItem["explanation"]>();

/**
 * Live repository: real quotes/news from Finnhub or Alpha Vantage, explained by Claude.
 * Anything that fails falls back to simulated data so the app keeps working.
 */
export function createLiveRepository(config: ServiceConfig): Repository {
  const cache = new Cache();
  const provider: StockDataProvider & NewsProvider =
    config.stockProvider === "alphavantage"
      ? new AlphaVantageProvider(config.keys.alphaVantage)
      : new FinnhubProvider(config.keys.finnhub);
  const llmKey = config.keys.anthropic.trim();

  const providerSymbol = (symbol: string) => toProviderSymbol(symbol, findMockStock(symbol)?.market);

  async function explain(raw: RawNews, symbol?: string): Promise<NewsItem> {
    let explanation = explanationCache.get(raw.id);
    if (!explanation) {
      try {
        explanation = llmKey ? await explainWithClaude(llmKey, config.llmModel, raw, symbol) : explainWithRules(raw, symbol);
      } catch {
        explanation = explainWithRules(raw, symbol);
      }
      explanationCache.set(raw.id, explanation);
    }
    return {
      id: raw.id,
      symbols: raw.symbols,
      headline: raw.headline,
      source: raw.source,
      publishedAt: raw.publishedAt,
      priceImpactPct: 0,
      explanation,
      url: raw.url,
    };
  }

  async function getStock(symbol: string): Promise<StockProfile | undefined> {
    const base = findMockStock(symbol);
    try {
      if (NOT_ON_PROVIDER.has(symbol)) throw new Error("not on provider");
      const quote = await cache.get(`q:${symbol}`, () => limited(() => provider.getQuote(providerSymbol(symbol))), 60 * 1000);
      const ratio = base ? quote.price / base.price : 1;
      const profile: StockProfile = base
        ? {
            ...base,
            priceSource: "real",
            price: quote.price,
            changes: { ...base.changes, "1D": quote.changePct },
            support: Number((base.support * ratio).toFixed(2)),
            resistance: Number((base.resistance * ratio).toFixed(2)),
          }
        : {
            symbol,
            name: symbol,
            nameTh: symbol,
            market: "US",
            currency: "USD",
            sector: "-",
            logoEmoji: "📊",
            about: "ข้อมูลบริษัทจาก API จริง (ยังไม่มีคำอธิบายภาษาไทย)",
            price: quote.price,
            priceSource: "real",
            changes: { "1D": quote.changePct, "1W": 0, "1M": 0, "1Y": 0 },
            marketCap: "-",
            pe: null,
            eps: null,
            dividendYield: null,
            support: quote.price * 0.95,
            resistance: quote.price * 1.05,
            volatility: 2,
          };
      return profile;
    } catch {
      return base ? { ...base, simulated: true, priceSource: "sim" } : undefined;
    }
  }

  return {
    isLive: true,

    async getStocks(symbols) {
      const list = await Promise.all(symbols.map((s) => getStock(s)));
      return list.filter((s): s is StockProfile => Boolean(s));
    },

    getStock,

    async getSeries(symbol: string, range: RangeKey): Promise<PricePoint[]> {
      try {
        const series = await cache.get(`s:${symbol}:${range}`, () => provider.getSeries(providerSymbol(symbol), range));
        if (series.length > 1) return series;
        throw new Error("empty");
      } catch {
        const stock = await getStock(symbol);
        return stock ? generateSeries(stock, range, []) : [];
      }
    },

    async getNews(symbol) {
      const raws = await cache.get(`n:${symbol ?? "market"}`, () =>
        symbol ? provider.getCompanyNews(providerSymbol(symbol)) : provider.getMarketNews(),
      );
      // Explain the newest items first; limit LLM calls per screen.
      const items = await Promise.all(raws.slice(0, 8).map((r) => explain(r, symbol)));
      return items.sort((a, b) => b.publishedAt - a.publishedAt);
    },

    async getDailyBrief(): Promise<DailyBrief> {
      try {
        const raws = await cache.get("n:market", () => provider.getMarketNews());
        if (!raws.length) return MOCK_DAILY_BRIEF;
        if (llmKey) {
          return await cache.get("brief", () => briefWithClaude(llmKey, config.llmModel, raws, MOCK_DAILY_BRIEF.dateLabel), 60 * 60 * 1000);
        }
        const cards = raws.slice(0, 3).map((r, i) => {
          const e = explainWithRules(r);
          return {
            id: `rule-brief-${i}`,
            emoji: e.sentiment === "bullish" ? "📈" : e.sentiment === "bearish" ? "📉" : "📰",
            title: r.headline,
            summary: e.whatHappened,
            effect: e.sentiment,
            effectText: e.sentiment === "bullish" ? "น่าจะเป็นผลบวกต่อตลาด" : e.sentiment === "bearish" ? "น่าจะเป็นผลลบต่อตลาด" : "ผลยังไม่ชัดเจน",
            relatedSymbols: r.symbols,
          };
        });
        const score = cards.reduce((s, c) => s + (c.effect === "bullish" ? 1 : c.effect === "bearish" ? -1 : 0), 0);
        const overall = score > 0 ? "bullish" : score < 0 ? "bearish" : "neutral";
        return {
          dateLabel: MOCK_DAILY_BRIEF.dateLabel,
          overall,
          overallText: overall === "bullish" ? "ภาพรวมวันนี้ค่อนข้างบวก" : overall === "bearish" ? "ภาพรวมวันนี้ค่อนข้างลบ" : "ภาพรวมวันนี้ยังไม่มีทิศทางชัด",
          cards,
        };
      } catch {
        return MOCK_DAILY_BRIEF;
      }
    },

    async search(query) {
      return cache.get(`search:${query}`, () => provider.search(query));
    },
  };
}
