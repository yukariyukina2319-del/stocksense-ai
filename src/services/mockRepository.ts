import { MOCK_DAILY_BRIEF } from "@/data/dailyBrief";
import { MOCK_NEWS, newsForSymbol } from "@/data/news";
import { ALL_STOCKS, findMockStock } from "@/data/stocks";
import type { RangeKey } from "@/types";
import { tickStock } from "@/utils/liveTick";
import { liveRatio, withLiveQuote } from "./liveQuotes";
import { generateSeries } from "@/utils/series";
import type { Repository, SymbolSearchResult } from "./types";

/** Works fully offline. Every screen can be explored with this repository. */
export const mockRepository: Repository = {
  isLive: false,

  async getStocks(symbols) {
    return symbols
      .map((s) => findMockStock(s))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((s) => withLiveQuote(s) ?? { ...tickStock(s), priceSource: "sim" as const });
  },

  async getStock(symbol) {
    const s = findMockStock(symbol);
    return s ? (withLiveQuote(s) ?? { ...tickStock(s), priceSource: "sim" as const }) : undefined;
  },

  async getSeries(symbol: string, range: RangeKey) {
    const stock = findMockStock(symbol);
    if (!stock) return [];
    const real = withLiveQuote(stock);
    const live = real ?? tickStock(stock);
    const k = liveRatio(symbol);
    const series = generateSeries(stock, range, newsForSymbol(symbol)).map((p) => ({ ...p, p: Number((p.p * k).toFixed(2)) }));
    // keep the chart's last point in step with the per-minute price
    const ratio = real ? 1 : live.price / stock.price;
    return series.map((p, i) => (i === series.length - 1 ? { ...p, p: live.price, t: Date.now() } : { ...p, p: Number((p.p * (i > series.length - 6 ? ratio : 1)).toFixed(2)) }));
  },

  async getNews(symbol) {
    const list = symbol ? newsForSymbol(symbol) : MOCK_NEWS;
    return [...list].sort((a, b) => b.publishedAt - a.publishedAt);
  },

  async getDailyBrief() {
    return MOCK_DAILY_BRIEF;
  },

  async search(query) {
    const q = query.trim().toLowerCase();
    const results: SymbolSearchResult[] = ALL_STOCKS.filter(
      (s) =>
        !q ||
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.nameTh.includes(query.trim()) ||
        s.sector.includes(query.trim()),
    ).map((s) => ({ symbol: s.symbol, name: `${s.nameTh} · ${s.name}`, market: s.market }));
    return results;
  },
};
