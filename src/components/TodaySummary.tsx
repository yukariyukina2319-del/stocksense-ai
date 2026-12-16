import { router } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import type { NewsItem, StockProfile } from "@/types";
import { formatPct, plainText } from "@/utils/format";

const DAY = 24 * 60 * 60 * 1000;

interface Row {
  stock: StockProfile;
  reason: string;
}

function reasonFor(stock: StockProfile, news: NewsItem[], now: number): string {
  const mine = news.filter((n) => n.symbols.includes(stock.symbol)).sort((a, b) => b.publishedAt - a.publishedAt);
  const today = mine.find((n) => now - n.publishedAt < DAY);
  if (today) return plainText(today.headline);
  const week = mine.find((n) => now - n.publishedAt < 7 * DAY);
  if (week) return `ยังได้แรงจากข่าว: ${plainText(week.headline)}`;
  return "ไม่มีข่าวใหญ่ ขยับตามภาพรวมตลาด";
}

/** "วันนี้" at a glance: who rose, who fell, why — and one stock worth studying. */
export function TodaySummary({ stocks, news }: { stocks: StockProfile[]; news: NewsItem[] }) {
  const now = Date.now();
  const rows = stocks.map((s) => ({ stock: s, reason: reasonFor(s, news, now) }));
  const up = rows.filter((r) => r.stock.changes["1D"] > 0.05).sort((a, b) => b.stock.changes["1D"] - a.stock.changes["1D"]);
  const down = rows.filter((r) => r.stock.changes["1D"] < -0.05).sort((a, b) => a.stock.changes["1D"] - b.stock.changes["1D"]);

  // "น่าจับตา": the strongest good news of the past week among these stocks
  const symbols = new Set(stocks.map((s) => s.symbol));
  const watch = news
    .filter((n) => n.explanation.sentiment === "bullish" && now - n.publishedAt < 7 * DAY && n.symbols.some((s) => symbols.has(s)))
    .sort((a, b) => b.explanation.strength - a.explanation.strength || b.publishedAt - a.publishedAt)[0];
  const watchSymbol = watch?.symbols.find((s) => symbols.has(s));

  return (
    <View>
      <Group title="ขึ้น" rows={up} tone="up" empty="วันนี้ยังไม่มีหุ้นที่ติดตามขึ้น" />
      <Group title="ลง" rows={down} tone="down" empty="วันนี้ยังไม่มีหุ้นที่ติดตามลง" />

      {watch && watchSymbol ? (
        <Pressable onPress={() => router.push(`/stock/${watchSymbol}`)} className="mt-5 active:opacity-70">
          <Text className="mb-2 text-sm font-semibold text-ink-soft dark:text-slate-400">ควรซื้อตัวไหน?</Text>
          <Text className="text-[15px] leading-6 text-ink dark:text-slate-200">
            แอปไม่บอกให้ซื้อหรือขาย แต่ตัวที่ข่าวสัปดาห์นี้หนุนแรงที่สุดคือ{" "}
            <Text className="font-bold text-brand-600 dark:text-brand-100">{watchSymbol}</Text> ({"★".repeat(watch.explanation.strength)}) จากข่าว “
            {plainText(watch.headline)}”
          </Text>
          <Text className="mt-1 text-sm leading-6 text-ink-soft dark:text-slate-400" numberOfLines={3}>
            ก่อนตัดสินใจ: {plainText(watch.explanation.beginnerWatchout)}
          </Text>
          <Text className="mt-1 text-sm font-semibold text-brand-600 dark:text-brand-100">ดูกราฟและเหตุผล →</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Group({ title, rows, tone, empty }: { title: string; rows: Row[]; tone: "up" | "down"; empty: string }) {
  const color = tone === "up" ? "text-bull" : "text-bear";
  return (
    <View className="mt-4">
      <Text className={`mb-1 text-sm font-semibold ${color}`}>
        {tone === "up" ? "▲" : "▼"} {title}
      </Text>
      {rows.length === 0 ? <Text className="py-2 text-sm text-ink-soft dark:text-slate-500">{empty}</Text> : null}
      {rows.map((r) => (
        <Pressable
          key={r.stock.symbol}
          onPress={() => router.push(`/stock/${r.stock.symbol}`)}
          className="flex-row py-2.5 active:opacity-70"
          accessibilityRole="button"
        >
          <View className="w-20">
            <Text className="text-[15px] font-bold text-ink dark:text-white">{r.stock.symbol}</Text>
            <Text className={`text-sm font-semibold ${color}`}>{formatPct(r.stock.changes["1D"])}</Text>
          </View>
          <Text className="flex-1 text-[15px] leading-6 text-ink-soft dark:text-slate-300" numberOfLines={2}>
            {r.reason}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
