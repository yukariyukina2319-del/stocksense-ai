import type { Region } from "@/types";
import { getSampler, type Source } from "./liveQuotes";

export interface LiveNews {
  headline: string;
  summary: string;
  sentiment: "bullish" | "bearish" | "neutral";
  url: string;
  source: string;
}

const WHERE: Record<Region | "all", string> = {
  all: "world financial markets (Thailand, Asia, Europe, US)",
  th: "the Thai stock market (SET) and Thai economy",
  asia: "Asian stock markets (Japan, China, Hong Kong, Korea, India, ASEAN)",
  europe: "European stock markets and economy",
  us: "US stock market, Fed and big US companies",
  global: "global markets: gold, oil, currencies, world economy",
};

/** Latest real headlines with links, found by Claude's web search inside the claude.ai app. */
export async function fetchLiveNews(region: Region | "all"): Promise<{ items: LiveNews[]; sources: Source[] }> {
  const sample = await getSampler();
  if (!sample) throw new Error("ใช้ได้เฉพาะเมื่อเปิดในแอป Claude");
  const prompt = `Search the web for the 6 most important news stories from the last 48 hours about ${WHERE[region]}. Today is ${new Date().toDateString()}.
For each, write a short Thai headline and a one-sentence Thai summary for a beginner investor explaining how it may move prices.
Reply with ONLY JSON, no other text:
{"items":[{"headline":"...","summary":"...","sentiment":"bullish|bearish|neutral","url":"<exact article URL you found>","source":"<publisher name>"}]}
Only include stories with a real article URL.`;
  const res = await sample(prompt, { webSearch: true, modelTier: "default" });
  const m = res.text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("ไม่ได้รับข่าว ลองใหม่อีกครั้ง");
  const parsed = JSON.parse(m[0]) as { items?: Partial<LiveNews>[] };
  const items = (parsed.items ?? [])
    .filter((x) => typeof x.url === "string" && /^https:\/\//.test(x.url) && x.headline)
    .map((x) => ({
      headline: String(x.headline),
      summary: String(x.summary ?? ""),
      sentiment: (["bullish", "bearish", "neutral"].includes(String(x.sentiment)) ? x.sentiment : "neutral") as LiveNews["sentiment"],
      url: String(x.url),
      source: String(x.source ?? ""),
    }));
  return { items, sources: (res.sources ?? []).filter((s) => /^https:\/\//.test(s.url)) };
}

export function searchNewsUrl(headline: string): string {
  const q = headline.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, id: string, l?: string) => l ?? id).replace(/\(จำลอง\)/g, "");
  return `https://news.google.com/search?q=${encodeURIComponent(q)}&hl=th&gl=TH&ceid=TH:th`;
}
