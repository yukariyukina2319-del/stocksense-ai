import { createLiveRepository } from "./liveRepository";
import { mockRepository } from "./mockRepository";
import type { Repository, ServiceConfig } from "./types";

export * from "./types";
export { DEFAULT_LLM_MODEL, testClaudeKey } from "./llm";

/** Pick the data source based on Settings. Live mode needs a key for the chosen stock provider. */
export function createRepository(config: ServiceConfig): Repository {
  if (config.mode !== "live") return mockRepository;
  const key = config.stockProvider === "alphavantage" ? config.keys.alphaVantage : config.keys.finnhub;
  if (!key.trim()) return mockRepository;
  return createLiveRepository(config);
}

export function hasLiveKey(config: ServiceConfig): boolean {
  const key = config.stockProvider === "alphavantage" ? config.keys.alphaVantage : config.keys.finnhub;
  return key.trim().length > 0;
}

export async function testStockKey(config: ServiceConfig): Promise<string> {
  const { FinnhubProvider } = await import("./providers/finnhub");
  const { AlphaVantageProvider } = await import("./providers/alphaVantage");
  const provider =
    config.stockProvider === "alphavantage"
      ? new AlphaVantageProvider(config.keys.alphaVantage)
      : new FinnhubProvider(config.keys.finnhub);
  const quote = await provider.getQuote("AAPL");
  return `AAPL = $${quote.price.toFixed(2)}`;
}
