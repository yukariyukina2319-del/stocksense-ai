import { ProviderError } from "./types";

export async function getJson<T>(url: string, provider: string, timeoutMs = 12000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new ProviderError(`${provider} ตอบกลับ HTTP ${res.status}`, provider);
    }
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ProviderError) throw e;
    const msg = e instanceof Error ? e.message : String(e);
    throw new ProviderError(`เชื่อมต่อ ${provider} ไม่สำเร็จ: ${msg}`, provider);
  } finally {
    clearTimeout(timer);
  }
}

/** Thai SET stocks use a `.BK` suffix on most global data providers. */
export function toProviderSymbol(symbol: string, market?: "US" | "TH"): string {
  if (market === "TH" && !symbol.includes(".")) return `${symbol}.BK`;
  return symbol;
}

export function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}
