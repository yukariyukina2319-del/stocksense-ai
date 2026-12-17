import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, Switch, Text, View } from "react-native";
import { BottomSheet } from "@/components/BottomSheet";
import { NewsSheetContent } from "@/components/NewsSheetContent";
import { PriceChart } from "@/components/PriceChart";
import { RichText, Term } from "@/components/RichText";
import { DataTag } from "@/components/ui";
import { Screen } from "@/components/Screen";
import { Card, ChangePill, Disclaimer, EmptyState, MoodBadge, SectionTitle, Segmented, SENTIMENT_META } from "@/components/ui";
import { REFRESH_MS, useAsync } from "@/context/useAsync";
import { useSettings } from "@/context/SettingsContext";
import type { NewsItem, PricePoint, RangeKey } from "@/types";
import { formatPrice, plainText, timeAgoTh } from "@/utils/format";
import { getMood } from "@/utils/mood";
import { RANGE_CONFIG, RANGES } from "@/utils/series";

export default function StockDetailScreen() {
  const { symbol: raw } = useLocalSearchParams<{ symbol: string }>();
  const symbol = String(raw ?? "").toUpperCase();
  const { repository, isDark, watchlist, toggleWatch, alertSymbols, toggleAlert } = useSettings();
  const [range, setRange] = useState<RangeKey>("1D");
  const [scrub, setScrub] = useState<{ point: PricePoint; change: number } | null>(null);
  const [openNews, setOpenNews] = useState<NewsItem | null>(null);
  const [moodHint, setMoodHint] = useState(false);

  const stock = useAsync(() => repository.getStock(symbol), [repository, symbol], REFRESH_MS);
  const series = useAsync(() => repository.getSeries(symbol, range), [repository, symbol, range], REFRESH_MS);
  const news = useAsync(() => repository.getNews(symbol), [repository, symbol]);

  const s = stock.data;
  const pts = series.data ?? [];
  const rangeChange = pts.length > 1 ? ((pts[pts.length - 1].p - pts[0].p) / pts[0].p) * 100 : s?.changes[range] ?? 0;
  const watched = watchlist.includes(symbol);
  const rangeStart = pts[0]?.t ?? 0;
  const newsInRange = (news.data ?? []).filter((n) => n.publishedAt >= rangeStart);

  if (stock.loading && !s) {
    return (
      <Screen scroll={false}>
        <ActivityIndicator className="mt-20" />
      </Screen>
    );
  }
  if (!s) {
    return (
      <Screen>
        <BackBar title={symbol} />
        <EmptyState emoji="🔎" title={`ไม่พบข้อมูลหุ้น ${symbol}`} body="ในโหมดข้อมูลจำลองมีหุ้น NVDA, AAPL, TSLA, AOT, PTT และ DELTA" />
      </Screen>
    );
  }

  const mood = getMood(s);

  return (
    <Screen>
      <BackBar
        title={s.symbol}
        right={
          <Pressable onPress={() => toggleWatch(s.symbol)} hitSlop={10} accessibilityLabel={watched ? "เลิกติดตาม" : "ติดตาม"}>
            <Ionicons name={watched ? "star" : "star-outline"} size={26} color={watched ? "#71717A" : "#A1A1AA"} />
          </Pressable>
        }
      />

      <View className="mb-1 flex-row items-center">
        <Text className="mr-2 text-3xl">{s.logoEmoji}</Text>
        <View className="flex-1">
          <Text className="text-base font-semibold text-ink dark:text-white">{s.nameTh}</Text>
          <Text className="text-xs text-ink-soft dark:text-zinc-400">
            {s.name} · {s.market === "US" ? "🇺🇸 ตลาดอเมริกา" : "🇹🇭 ตลาดหุ้นไทย"} · {s.sector}
          </Text>
        </View>
      </View>

      <View className="mt-2 flex-row items-center">
        <Text className="text-4xl font-extrabold text-ink dark:text-white">{formatPrice(scrub?.point.p ?? s.price, s.currency)}</Text>
        <DataTag real={s.priceSource === "real"} label={s.priceSource === "real" ? "ราคาจริง" : "ราคาจำลอง"} />
      </View>
      <Text className="mt-1 text-xs text-ink-soft dark:text-zinc-500">
        {s.priceSource === "real" ? "ราคาจริง · " : ""}กราฟย้อนหลัง แนวรับ-แนวต้าน และข้อมูลพื้นฐาน (P/E ปันผล) เป็นข้อมูลจำลอง
      </Text>
      <View className="mt-2 flex-row items-center">
        <ChangePill value={scrub ? scrub.change : rangeChange} size="lg" />
        <Text className="ml-2 text-sm text-ink-soft dark:text-zinc-400">{scrub ? "เทียบกับต้นช่วง" : RANGE_CONFIG[range].label}</Text>
        <View className="flex-1" />
        <Text className="mr-1 text-xs text-ink-soft dark:text-zinc-400">วันนี้</Text>
        <MoodBadge mood={mood} onPress={() => setMoodHint((v) => !v)} />
      </View>
      {moodHint ? (
        <View className="mt-2 rounded-2xl bg-zinc-100 p-3 dark:bg-night-card">
          <Text className="text-sm leading-6 text-ink dark:text-zinc-200">
            {mood.emoji} <Text className="font-bold">{mood.label}:</Text> {mood.hint}
          </Text>
        </View>
      ) : null}

      <Card className="mt-4">
        {series.loading && !series.data ? (
          <View style={{ height: 320 }} className="items-center justify-center">
            <ActivityIndicator />
          </View>
        ) : (
          <PriceChart
            series={pts}
            news={news.data ?? []}
            range={range}
            stock={s}
            isDark={isDark}
            onScrub={(p, c) => setScrub(p && c !== null ? { point: p, change: c } : null)}
            onPinPress={setOpenNews}
          />
        )}
        <View className="mt-4">
          <Segmented options={RANGES.map((r) => ({ value: r, label: r }))} value={range} onChange={setRange} />
        </View>
      </Card>

      <SectionTitle title="ทำไมหุ้นถึงขยับ?" subtitle={`ข่าวที่ปักหมุดบนกราฟช่วง ${RANGE_CONFIG[range].label}`} />
      {newsInRange.length === 0 ? (
        <Card>
          <Text className="text-base text-ink-soft dark:text-zinc-400">ช่วงนี้ยังไม่มีข่าวสำคัญ ลองเปลี่ยนเป็น 1W, 1M หรือ 1Y</Text>
        </Card>
      ) : null}
      {newsInRange.map((n) => {
        const meta = SENTIMENT_META[n.explanation.sentiment];
        return (
          <Pressable key={n.id} onPress={() => setOpenNews(n)} className="mb-3 flex-row rounded-2xl bg-zinc-50 p-4 active:opacity-80 dark:bg-night-card">
            <View style={{ backgroundColor: meta.color }} className="mr-3 mt-1 h-9 w-9 items-center justify-center rounded-full">
              <Ionicons name="newspaper" size={16} color="#fff" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold leading-6 text-ink dark:text-white">{plainText(n.headline)}</Text>
              <Text className="mt-1 text-xs text-ink-soft dark:text-zinc-400">
                {meta.emoji} {meta.label} · {timeAgoTh(n.publishedAt)} · แตะเพื่ออ่านเหตุผล
              </Text>
            </View>
          </Pressable>
        );
      })}

      <SectionTitle title="รู้จักบริษัทนี้" />
      <Card>
        <Text className="mb-4 text-base leading-7 text-ink dark:text-zinc-200">{s.about}</Text>
        <Metric label={<Term id="marketcap">Market Cap</Term>} value={s.marketCap} />
        <Metric label={<Term id="pe">P/E</Term>} value={s.pe ? `${s.pe.toFixed(1)} เท่า` : "-"} hint={s.pe && s.pe > 40 ? "สูง: คนคาดหวังการเติบโตมาก" : s.pe && s.pe < 15 ? "ต่ำ: ราคาไม่แพงเมื่อเทียบกับกำไร" : undefined} />
        <Metric label={<Term id="eps">EPS</Term>} value={s.eps ? formatPrice(s.eps, s.currency) : "-"} />
        <Metric label={<Term id="dividendyield">อัตราปันผล</Term>} value={s.dividendYield ? `${s.dividendYield.toFixed(2)}% ต่อปี` : "ไม่จ่าย"} />
        <Metric label={<Term id="support">แนวรับ</Term>} value={formatPrice(s.support, s.currency)} />
        <Metric label={<Term id="resistance">แนวต้าน</Term>} value={formatPrice(s.resistance, s.currency)} last />
      </Card>

      <Card className="mt-4">
        <View className="flex-row items-center">
          <Text className="mr-3 text-2xl">🔔</Text>
          <View className="flex-1">
            <Text className="text-base font-bold text-ink dark:text-white">แจ้งเตือนพร้อมสาเหตุ</Text>
            <RichText
              text="เมื่อราคาขยับแรง จะบอกทันทีว่าเป็นเพราะข่าวอะไร"
              className="text-sm text-ink-soft dark:text-zinc-400"
            />
          </View>
          <Switch value={alertSymbols.includes(s.symbol)} onValueChange={() => toggleAlert(s.symbol)} trackColor={{ true: "#52525B", false: "#D4D4D8" }} thumbColor="#FFFFFF" />
        </View>
      </Card>

      <View className="mt-4">
        <Disclaimer compact />
      </View>

      <BottomSheet visible={openNews !== null} onClose={() => setOpenNews(null)}>
        {openNews ? <NewsSheetContent news={openNews} onClose={() => setOpenNews(null)} /> : null}
      </BottomSheet>
    </Screen>
  );
}

function BackBar({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View className="mb-2 flex-row items-center pt-2">
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        className="mr-2 h-11 w-11 items-center justify-center rounded-full bg-zinc-50 dark:bg-night-card"
        accessibilityLabel="ย้อนกลับ"
      >
        <Ionicons name="chevron-back" size={24} color="#52525B" />
      </Pressable>
      <Text className="flex-1 text-xl font-extrabold text-ink dark:text-white">{title}</Text>
      {right}
    </View>
  );
}

function Metric({ label, value, hint, last }: { label: React.ReactNode; value: string; hint?: string; last?: boolean }) {
  return (
    <View className={`flex-row items-center py-3 ${last ? "" : "border-b border-zinc-100 dark:border-night-line"}`}>
      <View className="flex-1">
        <Text className="text-base text-ink dark:text-zinc-200">{label}</Text>
        {hint ? <Text className="text-xs text-ink-soft dark:text-zinc-500">{hint}</Text> : null}
      </View>
      <Text className="text-base font-bold text-ink dark:text-white">{value}</Text>
    </View>
  );
}
