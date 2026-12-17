import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Linking, Pressable, Text, View } from "react-native";
import { DailyBriefStories } from "@/components/DailyBriefStories";
import { Screen } from "@/components/Screen";
import { StockRow } from "@/components/StockRow";
import { TodaySummary } from "@/components/TodaySummary";
import { EmptyState, SectionTitle } from "@/components/ui";
import { REFRESH_MS, useAsync } from "@/context/useAsync";
import { ACTION_LABEL, buildPlan } from "@/utils/advisor";
import { CLASS_META, PICK_SYMBOLS, wholePlan } from "@/utils/allocation";
import { recommend, topPicks } from "@/utils/recommend";
import { refreshQuotes, useLiveQuotes } from "@/services/liveQuotes";
import type { NewsItem, StockProfile } from "@/types";

const thb = (n: number) => `฿${Math.round(n).toLocaleString("en-US")}`;
import { useSettings } from "@/context/SettingsContext";
import { SENTIMENT_META } from "@/components/ui";

export default function HomeScreen() {
  const { repository, watchlist, holdings, monthlyBudget, profile, profileSet, otherAssets } = useSettings();
  const brief = useAsync(() => repository.getDailyBrief(), [repository]);
  const live = useLiveQuotes();
  const stocks = useAsync(() => repository.getStocks(watchlist), [repository, watchlist.join(","), live.updatedAt], REFRESH_MS);
  const pickStocks = useAsync(
    () => repository.getStocks(Array.from(new Set([...watchlist, ...holdings.map((h) => h.symbol), ...PICK_SYMBOLS]))),
    [repository, watchlist.join(","), holdings.length, live.updatedAt],
    REFRESH_MS,
  );
  const news = useAsync(async () => {
    if (!repository.isLive) return repository.getNews();
    const lists = await Promise.all(watchlist.slice(0, 6).map((s) => repository.getNews(s)));
    return lists.flat();
  }, [repository, watchlist.join(",")]);

  const dateLabel = new Intl.DateTimeFormat("th-TH", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const refresh = () => {
    brief.refresh();
    stocks.refresh();
    news.refresh();
  };

  return (
    <Screen refreshing={stocks.loading && !!stocks.data} onRefresh={refresh}>
      <View className="flex-row items-center pb-1 pt-4">
        <View className="flex-1">
          <Text className="text-sm text-ink-soft dark:text-zinc-400">{dateLabel}</Text>
          <Text className="text-[28px] font-bold text-ink dark:text-white">วันนี้</Text>
        </View>
        <Pressable onPress={() => router.push("/alerts")} hitSlop={10} accessibilityLabel="การแจ้งเตือน" className="ml-4">
          <Ionicons name="notifications-outline" size={24} color="#71717A" />
        </Pressable>
        <Pressable onPress={() => router.push("/settings")} hitSlop={10} accessibilityLabel="ตั้งค่า" className="ml-4">
          <Ionicons name="settings-outline" size={24} color="#71717A" />
        </Pressable>
      </View>

      {brief.data ? (
        <Text className="mt-1 text-[15px] leading-6" style={{ color: SENTIMENT_META[brief.data.overall].color }}>
          {brief.data.overallText.replace(/\s*🙂|\s*🙁/g, "")}
        </Text>
      ) : null}

      {stocks.data && news.data ? (
        <>
          <TodaySummary stocks={stocks.data} news={news.data} />
          {pickStocks.data ? (
            <AssistantCard
              stocks={pickStocks.data}
              news={news.data}
              plan={(() => {
                const w = wholePlan(profile, profileSet, holdings, pickStocks.data, otherAssets, monthlyBudget);
                return buildPlan(pickStocks.data.filter((s) => watchlist.includes(s.symbol) || holdings.some((h) => h.symbol === s.symbol)), news.data, holdings, w.equityBudget, w.snap.total);
              })()}
              profileSet={profileSet}
            />
          ) : null}
        </>
      ) : (
        <ActivityIndicator className="my-8" />
      )}
      <LivePriceBar />

      <SectionTitle title="3 เรื่องต้องรู้วันนี้" subtitle="อ่านจบใน 1 นาที" />
      {brief.data ? <DailyBriefStories brief={brief.data} /> : null}

      <SectionTitle
        title="หุ้นที่ติดตาม"
        right={
          <Pressable onPress={() => router.push("/explore")} hitSlop={8}>
            <Text className="text-sm font-semibold text-brand-600 dark:text-brand-100">เพิ่ม</Text>
          </Pressable>
        }
      />
      {stocks.error ? <Text className="mb-2 text-sm text-bear">โหลดข้อมูลไม่สำเร็จ: {stocks.error}</Text> : null}
      {stocks.data?.length === 0 ? <EmptyState emoji="🔍" title="ยังไม่มีหุ้นที่ติดตาม" body="ไปที่แท็บ ค้นหา แล้วกดดาวเพื่อเพิ่มหุ้น" /> : null}
      {stocks.data?.map((s, i) => <StockRow key={s.symbol} stock={s} last={i === stocks.data!.length - 1} />)}

      <Text className="mt-8 text-xs leading-5 text-ink-soft dark:text-zinc-500">
        ข้อมูลและการวิเคราะห์จัดทำขึ้นเพื่อการศึกษาและทำความเข้าใจกลไกตลาดเท่านั้น ไม่ใช่คำแนะนำในการซื้อขายหลักทรัพย์
        {repository.isLive ? "" : " · ตัวเลขในแอปเป็นข้อมูลจำลอง"}
      </Text>
    </Screen>
  );
}

function AssistantCard({
  plan,
  profileSet,
  stocks,
  news,
}: {
  plan: ReturnType<typeof buildPlan>;
  profileSet: boolean;
  stocks: StockProfile[];
  news: NewsItem[];
}) {
  const { profile, holdings, otherAssets, monthlyBudget } = useSettings();
  const whole = wholePlan(profile, profileSet, holdings, stocks, otherAssets, monthlyBudget);
  const recs = recommend(profile, whole.money, stocks, news, holdings);
  const picks = topPicks(recs).slice(0, 5);
  const monthTotal = recs.reduce((s, r) => s + r.amountTHB, 0);
  const trims = plan.filter((p) => p.action === "trim");
  const half = recs.filter((r) => r.verdict === "half");
  return (
    <Pressable onPress={() => router.push("/portfolio")} className="mt-6 rounded-2xl bg-zinc-50 p-4 active:opacity-70 dark:bg-night-card">
      <View className="mb-1 flex-row items-center">
        <Text className="flex-1 text-[15px] font-bold text-ink dark:text-white">ผู้ช่วยพอร์ต: วันนี้ควรซื้อไหม?</Text>
        <Ionicons name="chevron-forward" size={16} color="#71717A" />
      </View>
      <Text className="mb-3 text-[15px] leading-6 text-ink dark:text-zinc-200">
        {monthTotal > 0
          ? `ซื้อได้ ใช้เงินเดือนนี้ ${thb(monthTotal)} แบ่งตามนี้${half.length ? " (บางตัวขึ้นแรงวันนี้ ให้ซื้อครึ่งก่อน)" : ""}`
          : "เดือนนี้ยังไม่ต้องซื้อเพิ่ม สัดส่วนพอร์ตถึงเป้าแล้ว"}
      </Text>
      {picks.map((p) => (
        <View key={`${p.cls}-${p.key}`} className="mb-3">
          <View className="flex-row items-center">
            <Text className="w-12 text-[17px] font-bold text-ink dark:text-white">{Math.round(p.ofMonth)}%</Text>
            <Text className="flex-1 text-[15px] font-semibold text-ink dark:text-zinc-100" numberOfLines={1}>
              {p.label}
            </Text>
            <Text className="text-sm text-ink-soft dark:text-zinc-400">{thb(p.amountTHB)}</Text>
          </View>
          <Text className="ml-12 mt-0.5 text-[13px] leading-5 text-ink-soft dark:text-zinc-400">
            {CLASS_META[p.cls].label} · {p.why}
          </Text>
        </View>
      ))}
      {trims.length ? (
        <Text className="mb-1 text-[15px] leading-6 text-ink dark:text-zinc-200">
          <Text className="font-semibold">ขายบางส่วน:</Text> {trims.map((t) => t.stock.symbol).join(", ")} ({trims[0].headline})
        </Text>
      ) : null}
      {profileSet ? null : (
        <Text className="mt-1 text-sm leading-6 text-ink dark:text-zinc-200">ตอนนี้ใช้ค่าตั้งต้น แตะเพื่อใส่เงินเย็นและเป้าหมายของคุณ ตัวเลขจะพอดีกับกำลังทรัพย์ขึ้น</Text>
      )}
      <Text className="mt-1 text-xs leading-5 text-ink-soft dark:text-zinc-500">
        % = สัดส่วนของเงินลงทุนเดือนนี้ คิดจากสถิติ 1 ปี (ผลตอบแทน ความผันผวน คุ้มเสี่ยง ปันผล) และเป้าหมายของคุณ · สถิติ 1 ปีเป็นข้อมูลจำลอง · ไม่ใช่คำแนะนำการลงทุน
      </Text>
    </Pressable>
  );
}

function LivePriceBar() {
  const { liveQuotes, update, watchlist, holdings } = useSettings();
  const live = useLiveQuotes();
  const [showSrc, setShowSrc] = useState(false);
  const t = (ms: number) => new Date(ms).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
  const { repository } = useSettings();
  const inClaude = !!(globalThis as unknown as { claude?: unknown }).claude;
  if (repository.isLive) {
    return (
      <Text className="mt-3 text-xs leading-5 text-ink-soft dark:text-zinc-500">
        ราคาจริงจาก API · อัปเดตอัตโนมัติทุก 1 นาที (ตัวที่ API ไม่มีข้อมูลจะบอกว่าเป็นราคาจำลอง)
      </Text>
    );
  }
  if (!inClaude) {
    return (
      <Pressable onPress={() => router.push("/settings")} className="mt-3 flex-row items-center rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-night-line">
        <Ionicons name="pulse" size={16} color="#71717A" />
        <Text className="ml-2 flex-1 text-[13px] leading-5 text-ink dark:text-zinc-200">ตอนนี้เป็นราคาจำลอง · แตะเพื่อใส่ Finnhub API Key แล้วเปลี่ยนเป็นข้อมูลจริง</Text>
      </Pressable>
    );
  }
  if (!liveQuotes) {
    return (
      <Pressable
        onPress={() => {
          update({ liveQuotes: true });
          refreshQuotes(Array.from(new Set([...holdings.map((h) => h.symbol), ...watchlist, ...PICK_SYMBOLS, "XAU", "USDTHB", "JPYTHB"])));
        }}
        className="mt-3 flex-row items-center rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-night-line"
      >
        <Ionicons name="pulse" size={16} color="#71717A" />
        <Text className="ml-2 flex-1 text-[13px] leading-5 text-ink dark:text-zinc-200">ตอนนี้เป็นราคาจำลอง · แตะเพื่อเปิดราคาจริง (Claude ค้นเว็บให้ทุก 15 นาที)</Text>
      </Pressable>
    );
  }
  return (
    <View className="mt-3">
      <Text className="text-xs leading-5 text-ink-soft dark:text-zinc-500">
        {live.status === "loading"
          ? "กำลังค้นราคาจริงจากเว็บ…"
          : live.status === "ok"
            ? `ราคาจริงจากเว็บ ${Object.keys(live.quotes).length} ตัว · ล่าสุด ${t(live.updatedAt)} น. · อัปเดตทุก 15 นาที (อาจล่าช้าจากตลาด)`
            : live.status === "unavailable"
              ? `ราคาจริงใช้ไม่ได้ตอนนี้ (${live.error}) · แสดงราคาจำลอง`
              : live.status === "error"
                ? `ดึงราคาจริงไม่สำเร็จ: ${live.error} · แสดงราคาจำลอง`
                : "กำลังเตรียมราคาจริง…"}
        {live.sources.length ? (
          <Text onPress={() => setShowSrc((v) => !v)} className="font-semibold text-ink dark:text-zinc-300">
            {" "}
            · แหล่งข้อมูล
          </Text>
        ) : null}
        <Text onPress={() => update({ liveQuotes: false })} className="text-ink-soft">
          {" "}
          · ปิด
        </Text>
      </Text>
      {showSrc
        ? live.sources.map((s) => (
            <Text key={s.url} onPress={() => Linking.openURL(s.url)} className="text-xs leading-5 text-ink underline dark:text-zinc-300" numberOfLines={1}>
              {s.title || s.url}
            </Text>
          ))
        : null}
    </View>
  );
}
