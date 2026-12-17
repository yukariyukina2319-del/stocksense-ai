import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { CausalExplainerCard } from "@/components/CausalExplainerCard";
import { RichText } from "@/components/RichText";
import { Screen } from "@/components/Screen";
import { Card, Chip, EmptyState } from "@/components/ui";
import { useAsync } from "@/context/useAsync";
import { useSettings } from "@/context/SettingsContext";
import type { NewsItem, Region } from "@/types";
import { MARKETS, REGION_META, SECTORS, regionOf, regionSummary, type MarketIndex, type SectorTrend } from "@/data/markets";
import { formatPct, timeAgoTh } from "@/utils/format";

type Filter = "all" | "watch" | "bullish" | "bearish";
type RegionFilter = "all" | Region;
const REGIONS: Region[] = ["th", "asia", "europe", "us", "global"];

export default function NewsScreen() {
  const { repository, watchlist } = useSettings();
  const [filter, setFilter] = useState<Filter>("all");
  const [region, setRegion] = useState<RegionFilter>("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const feed = useAsync(async () => {
    if (!repository.isLive) return repository.getNews();
    // live: market news + news for each watched stock
    const lists = await Promise.all([repository.getNews(), ...watchlist.slice(0, 5).map((s) => repository.getNews(s))]);
    const seen = new Set<string>();
    return lists.flat().filter((n) => (seen.has(n.id) ? false : (seen.add(n.id), true))).sort((a, b) => b.publishedAt - a.publishedAt);
  }, [repository, watchlist.join(",")]);

  const items = useMemo(() => {
    const list = (feed.data ?? []).filter((n) => region === "all" || regionOf(n) === region);
    switch (filter) {
      case "watch":
        return list.filter((n) => n.symbols.some((s) => watchlist.includes(s)));
      case "bullish":
      case "bearish":
        return list.filter((n) => n.explanation.sentiment === filter);
      default:
        return list;
    }
  }, [feed.data, filter, watchlist, region]);

  return (
    <Screen refreshing={feed.loading && !!feed.data} onRefresh={feed.refresh}>
      <Text className="pb-1 pt-3 text-2xl font-extrabold text-ink dark:text-white">ข่าวและตลาดโลก</Text>
      <Text className="mb-4 text-sm text-ink-soft dark:text-zinc-400">ตลาดไหนขึ้น ตลาดไหนลง อุตสาหกรรมไหนกำลังมา และข่าวที่อยู่เบื้องหลัง</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
        <Chip label="ทั้งหมด" active={region === "all"} onPress={() => setRegion("all")} />
        {REGIONS.map((r) => (
          <Chip key={r} label={REGION_META[r].label} icon={REGION_META[r].flag} active={region === r} onPress={() => setRegion(r)} />
        ))}
      </ScrollView>

      {region !== "global" ? <MarketBoard region={region === "all" ? undefined : region} /> : null}
      {region === "all" || region === "global" ? <SectorBoard /> : null}

      <Text className="mb-2 mt-6 text-lg font-bold text-ink dark:text-white">
        ข่าว{region === "all" ? "ทุกภูมิภาค" : REGION_META[region].label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
        <Chip label="ทั้งหมด" active={filter === "all"} onPress={() => setFilter("all")} />
        <Chip label="หุ้นที่ติดตาม" icon="⭐" active={filter === "watch"} onPress={() => setFilter("watch")} />
        <Chip label="ข่าวดี" icon="🟢" active={filter === "bullish"} onPress={() => setFilter("bullish")} />
        <Chip label="ข่าวร้าย" icon="🔴" active={filter === "bearish"} onPress={() => setFilter("bearish")} />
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
          <View className="mb-1 mr-2 rounded-full bg-zinc-100 px-3 py-1 dark:bg-night">
            <Text className="text-xs font-bold text-ink-soft dark:text-zinc-300">
              {REGION_META[regionOf(news)].flag} ภาพรวมตลาด{REGION_META[regionOf(news)].label}
            </Text>
          </View>
        )}
        <Text className="mb-1 text-xs text-ink-soft dark:text-zinc-400">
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

      <Pressable onPress={onToggle} className="mt-1 items-center rounded-2xl bg-zinc-100 py-3 dark:bg-night" accessibilityRole="button">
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
  const color = e.sentiment === "bullish" ? "text-bull" : e.sentiment === "bearish" ? "text-bear" : "text-zinc-500";
  return (
    <View className="mb-3">
      <RichText text={e.whatHappened} className="mb-2 text-[15px] leading-6 text-ink dark:text-zinc-200" numberOfLines={3} />
      <Text className={`mb-1 text-sm font-bold ${color}`}>
        {e.sentiment === "bullish" ? "🟢 บวก (Bullish)" : e.sentiment === "bearish" ? "🔴 ลบ (Bearish)" : "⚪ กลาง (Neutral)"} · {"★".repeat(e.strength)}
        {"☆".repeat(5 - e.strength)}
      </Text>
      <Text className="text-sm leading-6 text-ink-soft dark:text-zinc-400" numberOfLines={2}>
        🔗 {e.whyChain.map((s) => s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, id: string, l?: string) => l ?? id)).join(" → ")}
      </Text>
    </View>
  );
}

function pctClass(v: number) {
  return v > 0.05 ? "text-bull" : v < -0.05 ? "text-bear" : "text-ink-soft dark:text-zinc-400";
}

function MarketBoard({ region }: { region?: Exclude<Region, "global"> }) {
  const { list, best, worst } = regionSummary(region);
  const [open, setOpen] = useState<string | null>(null);
  const ups = list.filter((m) => m.m1 > 0).length;
  return (
    <Card className="mb-4">
      <Text className="text-[15px] font-bold text-ink dark:text-white">ตลาดหุ้น{region ? REGION_META[region].label : "ทั่วโลก"} 1 เดือนนี้</Text>
      <Text className="mb-3 mt-1 text-sm leading-6 text-ink dark:text-zinc-200">
        ขึ้น {ups} จาก {list.length} ตลาด ·{" "}
        <Text className="text-bull">ดีสุด {best.country} {formatPct(best.m1)}</Text> ·{" "}
        <Text className="text-bear">อ่อนสุด {worst.country} {formatPct(worst.m1)}</Text>
      </Text>
      <View className="mb-1 flex-row">
        <Text className="flex-1 text-xs text-ink-soft dark:text-zinc-500">ดัชนี</Text>
        <Text className="w-16 text-right text-xs text-ink-soft dark:text-zinc-500">วันนี้</Text>
        <Text className="w-16 text-right text-xs text-ink-soft dark:text-zinc-500">1 เดือน</Text>
      </View>
      {list.map((m: MarketIndex) => (
        <Pressable key={m.id} onPress={() => setOpen(open === m.id ? null : m.id)} className="border-t border-zinc-200/70 py-2.5 dark:border-night-line">
          <View className="flex-row items-center">
            <Text className="flex-1 text-[15px] text-ink dark:text-zinc-100">
              {m.flag} {m.index}
            </Text>
            <Text className={`w-16 text-right text-sm font-semibold ${pctClass(m.d1)}`}>{formatPct(m.d1)}</Text>
            <Text className={`w-16 text-right text-sm font-semibold ${pctClass(m.m1)}`}>{formatPct(m.m1)}</Text>
          </View>
          {open === m.id ? (
            <View className="mt-1">
              <Text className="text-sm leading-6 text-ink-soft dark:text-zinc-400">
                {m.why} · ตั้งแต่ต้นปี {formatPct(m.ytd)}
              </Text>
              {m.fund ? (
                <Pressable onPress={() => router.push(`/stock/${m.fund}`)}>
                  <Text className="mt-1 text-sm font-semibold text-ink dark:text-white">ลงทุนทั้งตลาดผ่านกองทุน {m.fund} ›</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </Pressable>
      ))}
      <Text className="mt-2 text-xs text-ink-soft dark:text-zinc-500">แตะแต่ละตลาดเพื่อดูเหตุผล · ตัวเลขจำลองเพื่อการศึกษา</Text>
    </Card>
  );
}

function SectorBoard() {
  const up = SECTORS.filter((s) => s.trend === "up");
  const down = SECTORS.filter((s) => s.trend === "down");
  return (
    <Card className="mb-2">
      <Text className="text-[15px] font-bold text-ink dark:text-white">อุตสาหกรรมไหนกำลังมา อันไหนกำลังซบ</Text>
      <Text className="mb-2 mt-1 text-xs text-ink-soft dark:text-zinc-500">แตะเพื่อดูเหตุผลและจังหวะที่มือใหม่ควรทำ</Text>
      <Text className="mb-1 mt-2 text-sm font-bold text-bull">▲ กำลังมา</Text>
      {up.map((s) => (
        <SectorRow key={s.id} s={s} />
      ))}
      <Text className="mb-1 mt-4 text-sm font-bold text-bear">▼ กำลังซบ</Text>
      {down.map((s) => (
        <SectorRow key={s.id} s={s} />
      ))}
    </Card>
  );
}

function SectorRow({ s }: { s: SectorTrend }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable onPress={() => setOpen((v) => !v)} className="border-t border-zinc-200/70 py-2.5 dark:border-night-line">
      <View className="flex-row items-center">
        <Text className="flex-1 text-[15px] text-ink dark:text-zinc-100">{s.name}</Text>
        <Text className={`text-sm font-semibold ${s.trend === "up" ? "text-bull" : "text-bear"}`}>
          {(s.trend === "up" ? "▲" : "▼").repeat(s.strength)}
        </Text>
      </View>
      <Text className="mt-0.5 text-sm leading-6 text-ink-soft dark:text-zinc-400" numberOfLines={open ? undefined : 1}>
        {s.why}
      </Text>
      {open ? (
        <>
          <Text className="mt-1 text-sm leading-6 text-ink dark:text-zinc-200">จังหวะ: {s.howToAct}</Text>
          <View className="mt-2 flex-row flex-wrap">
            {s.examples.map((x) => (
              <Pressable key={x} onPress={() => router.push(`/stock/${x}`)} className="mb-1 mr-2 rounded-full bg-white px-3 py-1 dark:bg-night">
                <Text className="text-xs font-bold text-ink dark:text-zinc-200">{x}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </Pressable>
  );
}
