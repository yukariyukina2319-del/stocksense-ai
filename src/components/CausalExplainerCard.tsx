import React from "react";
import { Text, View } from "react-native";
import type { CausalExplanation } from "@/types";
import { RichText, Term } from "./RichText";
import { SENTIMENT_META, SentimentBadge, Stars } from "./ui";

function Block({ icon, title, children, tone = "default" }: { icon: string; title: React.ReactNode; children: React.ReactNode; tone?: "default" | "warn" }) {
  return (
    <View
      className={`mb-3 rounded-2xl p-4 ${
        tone === "warn" ? "border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20" : "bg-slate-50 dark:bg-night"
      }`}
    >
      <View className="mb-2 flex-row items-center">
        <Text className="mr-2 text-lg">{icon}</Text>
        <Text className="flex-1 text-base font-bold text-ink dark:text-white">{title}</Text>
      </View>
      {children}
    </View>
  );
}

/**
 * "ทำไมหุ้นถึงขยับ?" — the 4-block AI Causal Explainer.
 * Used in the chart Bottom Sheet and the News feed.
 */
export function CausalExplainerCard({ explanation, compact }: { explanation: CausalExplanation; compact?: boolean }) {
  const meta = SENTIMENT_META[explanation.sentiment];
  return (
    <View>
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-brand-600 dark:text-brand-100">🤖 ทำไมหุ้นถึงขยับ?</Text>
        <Text className="text-xs text-ink-soft dark:text-slate-400">⏱️ อ่านจบใน 30 วินาที</Text>
      </View>

      <Block icon="📰" title="เกิดอะไรขึ้น">
        <RichText text={explanation.whatHappened} className="text-base leading-7 text-ink dark:text-slate-200" />
      </Block>

      <Block icon="🧭" title="ทิศทางผลกระทบ">
        <View className="flex-row flex-wrap items-center justify-between">
          <SentimentBadge sentiment={explanation.sentiment} large />
          <View className="mt-1 flex-row items-center">
            <Text className="mr-2 text-sm text-ink-soft dark:text-slate-400">ความแรง</Text>
            <Stars value={explanation.strength} size={18} />
          </View>
        </View>
        {!compact ? (
          <Text className="mt-2 text-sm leading-6 text-ink-soft dark:text-slate-400">
            {explanation.sentiment === "bullish"
              ? "ข่าวนี้มีแนวโน้มทำให้คนอยากซื้อหุ้นมากขึ้น"
              : explanation.sentiment === "bearish"
                ? "ข่าวนี้มีแนวโน้มทำให้คนอยากขายหุ้นมากขึ้น"
                : "ข่าวนี้ยังไม่ชัดว่าจะทำให้คนอยากซื้อหรืออยากขาย"}
            {" · "}
            <Term id={explanation.sentiment === "bearish" ? "bearish" : "bullish"}>
              {explanation.sentiment === "neutral" ? "Bullish/Bearish คืออะไร?" : `${meta.en} คืออะไร?`}
            </Term>
          </Text>
        ) : null}
      </Block>

      <Block icon="🔗" title="ทำไมข่าวนี้ถึงทำให้หุ้นขึ้นหรือลง">
        {explanation.whyChain.map((step, i) => {
          const isLast = i === explanation.whyChain.length - 1;
          return (
            <View key={i}>
              <View
                className={`rounded-xl px-3 py-2.5 ${
                  isLast ? (explanation.sentiment === "bearish" ? "bg-bear-soft dark:bg-bear-dark/50" : explanation.sentiment === "bullish" ? "bg-bull-soft dark:bg-bull-dark/50" : "bg-slate-200 dark:bg-slate-700") : "bg-white dark:bg-night-card"
                }`}
              >
                <RichText text={step} className={`text-[15px] leading-6 text-ink dark:text-slate-100 ${isLast ? "font-bold" : ""}`} />
              </View>
              {!isLast ? (
                <Text className="py-0.5 text-center text-lg font-bold" style={{ color: meta.color }}>
                  ↓
                </Text>
              ) : null}
            </View>
          );
        })}
      </Block>

      <Block icon="⚠️" title="ข้อควรระวังสำหรับมือใหม่" tone="warn">
        <RichText text={explanation.beginnerWatchout} className="text-base leading-7 text-amber-900 dark:text-amber-100" />
      </Block>

      {explanation.generatedBy && explanation.generatedBy !== "editor" ? (
        <Text className="text-center text-xs text-ink-soft dark:text-slate-500">
          {explanation.generatedBy === "ai" ? "สรุปโดย AI (Claude) อาจคลาดเคลื่อนได้" : "สรุปอัตโนมัติแบบง่าย (ยังไม่ได้เชื่อม AI)"}
        </Text>
      ) : null}
    </View>
  );
}
