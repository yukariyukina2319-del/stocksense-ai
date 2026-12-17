export type Market = "US" | "TH";
export type RangeKey = "1D" | "1W" | "1M" | "1Y";
export type Sentiment = "bullish" | "bearish" | "neutral";

export interface PricePoint {
  /** epoch milliseconds */
  t: number;
  /** price */
  p: number;
}

export interface StockProfile {
  symbol: string;
  name: string;
  nameTh: string;
  market: Market;
  currency: "USD" | "THB";
  sector: string;
  /** country of the company when it is not obvious from the market (e.g. Japanese ADR) */
  country?: string;
  /** true when a live provider could not price it and the app shows simulated data */
  simulated?: boolean;
  /** where the price shown comes from */
  priceSource?: "real" | "sim";
  logoEmoji: string;
  /** one-line explanation of what the company does, in plain Thai */
  about: string;
  price: number;
  /** percent change for each range, e.g. -4.2 */
  changes: Record<RangeKey, number>;
  /** fundamentals shown with glossary terms */
  marketCap: string;
  pe: number | null;
  eps: number | null;
  dividendYield: number | null;
  support: number;
  resistance: number;
  /** daily volatility (stdev of returns %) used for mood + chart noise */
  volatility: number;
}

/** The 4-block "why did the stock move?" explanation */
export interface CausalExplanation {
  whatHappened: string;
  sentiment: Sentiment;
  /** 1–5 */
  strength: number;
  /** cause → effect chain; first item is the news, last is the price reaction */
  whyChain: string[];
  beginnerWatchout: string;
  /** who produced this explanation */
  generatedBy?: "editor" | "ai" | "rule";
}

export interface NewsItem {
  id: string;
  /** stock symbols this news is attached to; empty = market-wide */
  symbols: string[];
  headline: string;
  source: string;
  /** epoch ms */
  publishedAt: number;
  /** how much this news moved the price on the chart (percent) */
  priceImpactPct: number;
  explanation: CausalExplanation;
  url?: string;
  /** where the news is from; derived from the stocks when missing */
  region?: Region;
}

export type Region = "th" | "asia" | "europe" | "us" | "global";

export interface DailyBriefCard {
  id: string;
  emoji: string;
  title: string;
  summary: string;
  effect: Sentiment;
  effectText: string;
  relatedSymbols: string[];
}

export interface DailyBrief {
  dateLabel: string;
  overall: Sentiment;
  overallText: string;
  cards: DailyBriefCard[];
}

export interface SmartAlert {
  id: string;
  symbol: string;
  changePct: number;
  /** the full sentence shown in the notification */
  message: string;
  minutesAgo: number;
  newsId?: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  aliases?: string[];
  short: string;
  analogy: string;
  example?: string;
}

export type MoodKey = "surging" | "rising" | "volatile" | "sluggish" | "falling" | "plunging";

export interface StockMood {
  key: MoodKey;
  label: string;
  emoji: string;
  hint: string;
}
