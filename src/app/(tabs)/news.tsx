import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { CausalExplainerCard } from "@/components/CausalExplainerCard";
import { RichText } from "@/components/RichText";
import { Screen } from "@/components/Screen";
import { Card, Chip, EmptyState } from "@/components/ui";
import { useAsync } from "@/context/useAsync";
import { useSettings } from "@/context/SettingsContext";
import type { NewsItem } from "@/types";
import { formatPct, timeAgoTh } from "@/utils/format";

type Filter = "all" | "watch" | "bullish" | "bearish" | "market";

export default function NewsScreen() {
  const { repository, watchlist } = useSettings();
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const feed = useAsync(async () => {
    if (!repository.isLive) return repository.getNews();
    // live: market news + news for each watched stock
    const lists = await Promise.all([repository.getNews(), ...watchlist.slice(0, 5).map((s) => repository.getNews(s))]);
    const seen = new Set<string>();
    return lists.flat().filter((n) => (seen.has(n.id) ? false : (seen.add(n.id), true))).sort((a, b) => b.publishedAt - a.publishedAt);
  }, [repository, watchlist.join(",")]);

  const items = useMemo(() => {
    const list = feed.data ?? [];
    switch (filter) {
      case "watch":
        return list.filter((n) => n.symbols.some((s) => watchlist.includes(s)));
      case "bullish":
      case "bearish":
        return list.filter((n) => n.explanation.sentiment === filter);
      case "market":
        return list.filter((n) => n.symbols.length === 0);
      default:
        return list;
    }
  }, [feed.data, filter, watchlist]);

  return (
    <Screen refreshing={feed.loading && !!feed.data} onRefresh={feed.refresh}>
      <Text className="pb-1 pt-3 text-2xl font-extrabold text-ink dark:text-white">ฟีดข่าว</Text>
      <Text className="mb-4 text-sm text-ink-soft dark:text-slate-400">ทุกข่าวมีคำอธิบายว่า “เพราะอะไร หุ้นถึงขยับ” ใน 4 บล็อก</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
        <Chip label="ทั้งหมด" active={filter === "all"} onPress={() => setFilter("all")} />
        <Chip label="หุ้นที่ติดตาม" icon="⭐" active={filter === "watch"} onPress={() => setFilter("watch")} />
        <Chip label="ข่าวดี" icon="🟢" active={filter === "bullish"} onPress={() => setFilter("bullish")} />
        <Chip label="ข่าวร้าย" icon="🔴" active={filter === "bearish"} onPress={() => setFilter("bearish")} />
        <Chip label="ภาพรวมตลาด" icon="🌏" active={filter === "market"} onPress={() => setFilter("market")} />
      </ScrollView>

      {feed.loading && !feed.data ? <ActivityIndicator className="my-10" /> : null}
      {feed.error ? <Text className="mb-3 text-sm text-bear">โหลดข่าวไม่สำเร็จ: {feed.error}</Text> : null}
      {!feed.loading && items.length === 0 ? <EmptyState emoji="📭" title="ยังไม่มีข่าวในหมวดนี้" /> : null}

      {items.map((n) => (
        <NewsCard
          key={n.id}
          news={n}
          expanded={!!expanded[n.id]}
          onToggle={() => setExpanded((e) => ({ ...e, [n.id]: !e[n.id] }))}
        />
      ))}
    </Screen>
  );
}

function NewsCard({ news, expanded, onToggle }: { news: NewsItem; expanded: boolean; onToggle: () => void }) {
  return (
    <Card className="mb-4">
      <View className="mb-2 flex-row flex-wrap items-center">
        {news.symbols.length ? (
          news.symbols.map((s) => (
            <Pressable key={s} onPress={() => router.push(`/stock/${s}`)} className="mb-1 mr-2 rounded-full bg-brand-50 px-3 py-1 dark:bg-brand-700/40">
              <Text className="text-xs font-bold text-brand-600 dark:text-brand-100">{s}</Text>
            </Pressable>
          ))
        ) : (
          <View className="mb-1 mr-2 rounded-full bg-slate-100 px-3 py-1 dark:bg-night">
            <Text className="text-xs font-bold text-ink-soft dark:text-slate-300">🌏 ภาพรวมตลาด</Text>
          </View>
        )}
        <Text className="mb-1 text-xs text-ink-soft dark:text-slate-400">
          {news.source} · {timeAgoTh(news.publishedAt)}
          {news.priceImpactPct ? ` · ${formatPct(news.priceImpactPct)}` : ""}
        </Text>
      </View>
      <RichText text={news.headline} className="mb-3 text-lg font-bold leading-7 text-ink dark:text-white" />

      {expanded ? (
        <CausalExplainerCard explanation={news.explanation} compact />
      ) : (
        <CollapsedSummary news={news} />
      )}

      <Pressable onPress={onToggle} className="mt-1 items-center rounded-2xl bg-slate-100 py-3 dark:bg-night" accessibilityRole="button">
        <Text className="text-sm font-bold text-brand-600 dark:text-brand-100">
          {expanded ? "ย่อลง ▲" : "ดูเหตุผลและข้อควรระวัง ▼"}
        </Text>
      </Pressable>
    </Card>
  );
}

/** Collapsed: still shows all 4 blocks in one glance (what / impact / why / watchout). */
function CollapsedSummary({ news }: { news: NewsItem }) {
  const e = news.explanation;
  const color = e.sentiment === "bullish" ? "text-bull" : e.sentiment === "bearish" ? "text-bear" : "text-slate-500";
  return (
    <View className="mb-3">
      <RichText text={e.whatHappened} className="mb-2 text-[15px] leading-6 text-ink dark:text-slate-200" numberOfLines={3} />
      <Text className={`mb-1 text-sm font-bold ${color}`}>
        {e.sentiment === "bullish" ? "🟢 บวก (Bullish)" : e.sentiment === "bearish" ? "🔴 ลบ (Bearish)" : "⚪ กลาง (Neutral)"} · {"★".repeat(e.strength)}
        {"☆".repeat(5 - e.strength)}
      </Text>
      <Text className="text-sm leading-6 text-ink-soft dark:text-slate-400" numberOfLines={2}>
        🔗 {e.whyChain.map((s) => s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, id: string, l?: string) => l ?? id)).join(" → ")}
      </Text>
    </View>
  );
}
