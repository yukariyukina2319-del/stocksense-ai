import type { DailyBrief, NewsItem, PricePoint, RangeKey, StockProfile } from "@/types";

export type DataSourceMode = "mock" | "live";
export type StockProviderId = "finnhub" | "alphavantage";

export interface ApiKeys {
  finnhub: string;
  alphaVantage: string;
  anthropic: string;
}

export interface ServiceConfig {
  mode: DataSourceMode;
  stockProvider: StockProviderId;
  llmModel: string;
  keys: ApiKeys;
}

export interface Quote {
  symbol: string;
  price: number;
  changePct: number;
}

export interface SymbolSearchResult {
  symbol: string;
  name: string;
  market: "US" | "TH" | "OTHER";
}

/** Raw news before it is explained for beginners */
export interface RawNews {
  id: string;
  symbols: string[];
  headline: string;
  summary: string;
  source: string;
  publishedAt: number;
  url?: string;
  /** -1..1 when the provider supplies a sentiment score (Alpha Vantage does) */
  sentimentScore?: number;
}

export interface StockDataProvider {
  readonly id: StockProviderId | "mock";
  getQuote(symbol: string): Promise<Quote>;
  getSeries(symbol: string, range: RangeKey): Promise<PricePoint[]>;
  search(query: string): Promise<SymbolSearchResult[]>;
}

export interface NewsProvider {
  getCompanyNews(symbol: string): Promise<RawNews[]>;
  getMarketNews(): Promise<RawNews[]>;
}

export interface Repository {
  readonly isLive: boolean;
  getStocks(symbols: string[]): Promise<StockProfile[]>;
  getStock(symbol: string): Promise<StockProfile | undefined>;
  getSeries(symbol: string, range: RangeKey): Promise<PricePoint[]>;
  getNews(symbol?: string): Promise<NewsItem[]>;
  getDailyBrief(): Promise<DailyBrief>;
  search(query: string): Promise<SymbolSearchResult[]>;
}

export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly provider: string,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}
