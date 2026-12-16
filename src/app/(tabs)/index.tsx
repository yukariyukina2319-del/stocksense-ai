import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { DailyBriefStories } from "@/components/DailyBriefStories";
import { Screen } from "@/components/Screen";
import { StockRow } from "@/components/StockRow";
import { TodaySummary } from "@/components/TodaySummary";
import { EmptyState, SectionTitle } from "@/components/ui";
import { useAsync } from "@/context/useAsync";
import { useSettings } from "@/context/SettingsContext";
import { SENTIMENT_META } from "@/components/ui";

export default function HomeScreen() {
  const { repository, watchlist } = useSettings();
  const brief = useAsync(() => repository.getDailyBrief(), [repository]);
  const stocks = useAsync(() => repository.getStocks(watchlist), [repository, watchlist.join(",")]);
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
          <Text className="text-sm text-ink-soft dark:text-slate-400">{dateLabel}</Text>
          <Text className="text-[28px] font-bold text-ink dark:text-white">วันนี้</Text>
        </View>
        <Pressable onPress={() => router.push("/alerts")} hitSlop={10} accessibilityLabel="การแจ้งเตือน" className="ml-4">
          <Ionicons name="notifications-outline" size={24} color="#64748B" />
        </Pressable>
        <Pressable onPress={() => router.push("/settings")} hitSlop={10} accessibilityLabel="ตั้งค่า" className="ml-4">
          <Ionicons name="settings-outline" size={24} color="#64748B" />
        </Pressable>
      </View>

      {brief.data ? (
        <Text className="mt-1 text-[15px] leading-6" style={{ color: SENTIMENT_META[brief.data.overall].color }}>
          {brief.data.overallText.replace(/\s*🙂|\s*🙁/g, "")}
        </Text>
      ) : null}

      {stocks.data && news.data ? (
        <TodaySummary stocks={stocks.data} news={news.data} />
      ) : (
        <ActivityIndicator className="my-8" />
      )}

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

      <Text className="mt-8 text-xs leading-5 text-ink-soft dark:text-slate-500">
        ข้อมูลและการวิเคราะห์จัดทำขึ้นเพื่อการศึกษาและทำความเข้าใจกลไกตลาดเท่านั้น ไม่ใช่คำแนะนำในการซื้อขายหลักทรัพย์
        {repository.isLive ? "" : " · ตัวเลขในแอปเป็นข้อมูลจำลอง"}
      </Text>
    </Screen>
  );
}
