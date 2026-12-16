import Anthropic from "@anthropic-ai/sdk";
import type { CausalExplanation, DailyBrief, Sentiment } from "@/types";
import type { RawNews } from "./types";

/**
 * LLM layer: turns raw news into the 4-block beginner explanation, and builds the Daily Brief.
 * Uses Claude through the official Anthropic SDK. Without a key, a rule-based explainer is used.
 *
 * ⚠️ Calling the API directly from a phone ships the key inside the app. That is fine for a personal
 * prototype, but for a public release move these calls behind your own server (see README).
 */
export const DEFAULT_LLM_MODEL = "claude-opus-5-5";

const SYSTEM_PROMPT = `คุณคือผู้ช่วยอธิบายข่าวหุ้นให้ "มือใหม่ที่ไม่มีความรู้เรื่องหุ้นเลย" เข้าใจ ตอบเป็นภาษาไทยที่คนทั่วไปอ่านแล้วเข้าใจทันที
หลักการ:
- เลี่ยงศัพท์เทคนิค ถ้าจำเป็นต้องใช้ ให้ห่อคำด้วยรูปแบบ [[id|คำ]] โดย id เลือกจาก: pe, eps, marketcap, earnings, support, resistance, sellonfact, dividend, interestrate, fed, inflation, volatility, guidance, margin, buyback, profittaking, foreignflow, baht
- อธิบายเหตุและผลให้ชัดเสมอว่า "เพราะมีข่าวแบบนี้ ราคาหุ้นจึงเปลี่ยนไปในทิศทางนี้"
- whatHappened ยาว 2–3 บรรทัด
- whyChain มี 3–4 ขั้น ขั้นแรกขึ้นต้นด้วย "ข่าว:" ขั้นที่สองขึ้นต้นด้วย "ผล:" ขั้นสุดท้ายบอกผลต่อราคาหุ้น
- beginnerWatchout เตือนจุดที่มือใหม่มักพลาด เช่น Sell on Fact, ข่าวลือ vs ข้อเท็จจริง, ความผันผวน
- ห้ามแนะนำให้ซื้อหรือขาย นี่คือเนื้อหาเพื่อการศึกษาเท่านั้น`;

const EXPLANATION_SCHEMA = {
  type: "object",
  properties: {
    whatHappened: { type: "string" },
    sentiment: { type: "string", enum: ["bullish", "bearish", "neutral"] },
    strength: { type: "integer", enum: [1, 2, 3, 4, 5] },
    whyChain: { type: "array", items: { type: "string" } },
    beginnerWatchout: { type: "string" },
  },
  required: ["whatHappened", "sentiment", "strength", "whyChain", "beginnerWatchout"],
  additionalProperties: false,
} as const;

const BRIEF_SCHEMA = {
  type: "object",
  properties: {
    overall: { type: "string", enum: ["bullish", "bearish", "neutral"] },
    overallText: { type: "string" },
    cards: {
      type: "array",
      items: {
        type: "object",
        properties: {
          emoji: { type: "string" },
          title: { type: "string" },
          summary: { type: "string" },
          effect: { type: "string", enum: ["bullish", "bearish", "neutral"] },
          effectText: { type: "string" },
          relatedSymbols: { type: "array", items: { type: "string" } },
        },
        required: ["emoji", "title", "summary", "effect", "effectText", "relatedSymbols"],
        additionalProperties: false,
      },
    },
  },
  required: ["overall", "overallText", "cards"],
  additionalProperties: false,
} as const;

function client(apiKey: string) {
  // React Native has no Node runtime; the SDK talks to the API with fetch.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });
}

async function askJson<T>(apiKey: string, model: string, user: string, schema: Record<string, unknown>): Promise<T> {
  const response = await client(apiKey).beta.messages.create({
    model,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: user }],
  });
  if (response.stop_reason === "refusal") {
    throw new Error("AI ปฏิเสธการวิเคราะห์ข่าวนี้");
  }
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("AI ไม่ได้ส่งคำตอบกลับมา");
  return JSON.parse(text.text) as T;
}

export async function explainWithClaude(apiKey: string, model: string, news: RawNews, symbol?: string): Promise<CausalExplanation> {
  const result = await askJson<CausalExplanation>(
    apiKey,
    model,
    `อธิบายข่าวนี้${symbol ? `ว่าส่งผลต่อหุ้น ${symbol} อย่างไร` : "ว่าส่งผลต่อตลาดหุ้นอย่างไร"}\n\nหัวข้อ: ${news.headline}\nรายละเอียด: ${news.summary}\nแหล่งข่าว: ${news.source}`,
    EXPLANATION_SCHEMA,
  );
  return { ...result, strength: clampStrength(result.strength), generatedBy: "ai" };
}

export async function briefWithClaude(apiKey: string, model: string, news: RawNews[], dateLabel: string): Promise<DailyBrief> {
  const list = news
    .slice(0, 12)
    .map((n, i) => `${i + 1}. [${n.symbols.join(",") || "ตลาด"}] ${n.headline} — ${n.summary.slice(0, 280)}`)
    .join("\n");
  const result = await askJson<Omit<DailyBrief, "dateLabel" | "cards"> & { cards: Omit<DailyBrief["cards"][number], "id">[] }>(
    apiKey,
    model,
    `จากข่าวต่อไปนี้ เลือก "3 เรื่องต้องรู้วันนี้" สำหรับมือใหม่ แต่ละเรื่องสรุปไม่เกิน 2 บรรทัด อ่านจบใน 20 วินาที และบอกว่าดีหรือเสียต่อตลาด/หุ้นตัวไหน ใส่ emoji 1 ตัวต่อการ์ด ห้ามใช้รูปแบบ [[...]] ในการ์ด\n\n${list}`,
    BRIEF_SCHEMA,
  );
  return {
    dateLabel,
    overall: result.overall,
    overallText: result.overallText,
    cards: result.cards.slice(0, 3).map((c, i) => ({ ...c, id: `ai-brief-${i}` })),
  };
}

/** Quick connectivity check for the Settings screen. */
export async function testClaudeKey(apiKey: string, model: string): Promise<void> {
  const response = await client(apiKey).messages.create({
    model,
    max_tokens: 64,
    output_config: { effort: "low" },
    messages: [{ role: "user", content: "ตอบคำว่า OK" }],
  });
  if (!response.content.length) throw new Error("ไม่มีคำตอบจาก Claude");
}

function clampStrength(n: number): number {
  return Math.min(5, Math.max(1, Math.round(n || 1)));
}

// ───────────────────────── Rule-based fallback (no API key) ─────────────────────────

const BULL_WORDS = ["beat", "surge", "record", "upgrade", "growth", "raise", "soar", "jump", "rally", "strong", "approval", "ขึ้น", "โต", "สูงกว่าคาด", "สถิติ"];
const BEAR_WORDS = ["miss", "cut", "fall", "drop", "downgrade", "probe", "lawsuit", "plunge", "weak", "ban", "recall", "decline", "ลง", "ร่วง", "ต่ำกว่าคาด", "ลดราคา"];

export function explainWithRules(news: RawNews, symbol?: string): CausalExplanation {
  const text = `${news.headline} ${news.summary}`.toLowerCase();
  let score = news.sentimentScore ?? 0;
  if (news.sentimentScore === undefined) {
    score += BULL_WORDS.filter((w) => text.includes(w)).length * 0.15;
    score -= BEAR_WORDS.filter((w) => text.includes(w)).length * 0.15;
  }
  const sentiment: Sentiment = score > 0.15 ? "bullish" : score < -0.15 ? "bearish" : "neutral";
  const strength = clampStrength(1 + Math.abs(score) * 8);
  const target = symbol ? `หุ้น ${symbol}` : "ตลาดหุ้น";

  const chain: Record<Sentiment, string[]> = {
    bullish: [
      `ข่าว: ${news.headline}`,
      `ผล: นักลงทุนมองว่าเป็นเรื่องดีต่อรายได้หรือกำไรของ${symbol ? "บริษัท" : "บริษัทโดยรวม"}`,
      "คนอยากซื้อมากกว่าคนอยากขาย",
      `ราคา${target}จึงมีแนวโน้มปรับตัวขึ้น`,
    ],
    bearish: [
      `ข่าว: ${news.headline}`,
      "ผล: นักลงทุนกังวลว่ารายได้หรือกำไรในอนาคตจะลดลง",
      "คนอยากขายมากกว่าคนอยากซื้อ",
      `ราคา${target}จึงมีแนวโน้มปรับตัวลง`,
    ],
    neutral: [
      `ข่าว: ${news.headline}`,
      "ผล: ข่าวนี้ยังไม่ชัดว่าส่งผลดีหรือร้ายต่อกำไร",
      "นักลงทุนรอดูข้อมูลเพิ่ม",
      `ราคา${target}อาจแกว่งตัวโดยไม่มีทิศทางชัด`,
    ],
  };

  return {
    whatHappened: (news.summary || news.headline).slice(0, 260),
    sentiment,
    strength,
    whyChain: chain[sentiment],
    beginnerWatchout:
      "คำอธิบายนี้สร้างจากกฎอย่างง่าย (ยังไม่ได้ใส่ Claude API Key) จึงอาจไม่แม่นยำ ลองอ่านข่าวต้นฉบับประกอบ และจำไว้ว่าราคาหุ้นมักตอบสนองต่อข่าวล่วงหน้าแล้วบางส่วน",
    generatedBy: "rule",
  };
}
