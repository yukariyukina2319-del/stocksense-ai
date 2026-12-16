import { MOCK_DAILY_BRIEF } from "@/data/dailyBrief";
import { MOCK_NEWS, newsForSymbol } from "@/data/news";
import { MOCK_STOCKS, findMockStock } from "@/data/stocks";
import type { RangeKey } from "@/types";
import { generateSeries } from "@/utils/series";
import type { Repository, SymbolSearchResult } from "./types";

/** Works fully offline. Every screen can be explored with this repository. */
export const mockRepository: Repository = {
  isLive: false,

  async getStocks(symbols) {
    return symbols.map((s) => findMockStock(s)).filter((s): s is NonNullable<typeof s> => Boolean(s));
  },

  async getStock(symbol) {
    return findMockStock(symbol);
  },

  async getSeries(symbol: string, range: RangeKey) {
    const stock = findMockStock(symbol);
    if (!stock) return [];
    return generateSeries(stock, range, newsForSymbol(symbol));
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
    const results: SymbolSearchResult[] = MOCK_STOCKS.filter(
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
