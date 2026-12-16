import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, Pressable, Switch, Text, View } from "react-native";
import { DailyBriefStories } from "@/components/DailyBriefStories";
import { Screen } from "@/components/Screen";
import { StockRow } from "@/components/StockRow";
import { Card, Disclaimer, EmptyState, IconButton, SectionTitle } from "@/components/ui";
import { useAsync } from "@/context/useAsync";
import { useSettings } from "@/context/SettingsContext";
import { MOCK_ALERTS } from "@/data/dailyBrief";

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "อรุณสวัสดิ์ ☀️";
  if (h < 16) return "สวัสดีตอนบ่าย 🌤️";
  return "สวัสดีตอนเย็น 🌙";
}

export default function HomeScreen() {
  const { repository, watchlist, beginnerMode, update } = useSettings();
  const brief = useAsync(() => repository.getDailyBrief(), [repository]);
  const stocks = useAsync(() => repository.getStocks(watchlist), [repository, watchlist.join(",")]);
  const latestAlert = MOCK_ALERTS[0];

  return (
    <Screen refreshing={stocks.loading && !!stocks.data} onRefresh={() => { brief.refresh(); stocks.refresh(); }}>
      <View className="flex-row items-center pb-2 pt-3">
        <View className="flex-1">
          <Text className="text-sm text-ink-soft dark:text-slate-400">{greeting()}</Text>
          <Text className="text-2xl font-extrabold text-ink dark:text-white">StockSense AI</Text>
        </View>
        <IconButton name="notifications-outline" label="ดูตัวอย่างการแจ้งเตือน" onPress={() => router.push("/alerts")} badge />
        <IconButton name="settings-outline" label="ตั้งค่า" onPress={() => router.push("/settings")} />
      </View>

      <Pressable
        onPress={() => update({ beginnerMode: !beginnerMode })}
        className="mb-3 mt-1 flex-row items-center rounded-2xl bg-brand-50 px-4 py-3 dark:bg-brand-700/30"
      >
        <Text className="mr-2 text-xl">🎓</Text>
        <View className="flex-1">
          <Text className="text-base font-bold text-ink dark:text-white">โหมดมือใหม่ {beginnerMode ? "เปิดอยู่" : "ปิดอยู่"}</Text>
          <Text className="text-xs text-ink-soft dark:text-slate-400">แตะคำที่มีเส้นประ เพื่อดูความหมายแบบเข้าใจง่าย</Text>
        </View>
        <Switch value={beginnerMode} onValueChange={(v) => update({ beginnerMode: v })} trackColor={{ true: "#3B6EF6" }} />
      </Pressable>

      <Disclaimer compact />

      <SectionTitle title="☕ สรุปข่าวเช้า" subtitle="3 เรื่องต้องรู้วันนี้ อ่านจบใน 1 นาที" />
      {brief.data ? <DailyBriefStories brief={brief.data} /> : <ActivityIndicator className="my-10" />}

      <SectionTitle
        title="⭐ หุ้นที่ติดตาม"
        subtitle="แตะหุ้นเพื่อดูกราฟและข่าวที่ทำให้ราคาขยับ"
        right={
          <Pressable onPress={() => router.push("/explore")} hitSlop={8}>
            <Text className="text-sm font-bold text-brand-500">+ เพิ่มหุ้น</Text>
          </Pressable>
        }
      />
      {stocks.loading && !stocks.data ? <ActivityIndicator className="my-6" /> : null}
      {stocks.error ? <Text className="mb-2 text-sm text-bear">โหลดข้อมูลไม่สำเร็จ: {stocks.error}</Text> : null}
      {stocks.data?.length === 0 ? (
        <EmptyState emoji="🔍" title="ยังไม่มีหุ้นที่ติดตาม" body="ไปที่แท็บ ค้นหา แล้วกดดาวเพื่อเพิ่มหุ้น" />
      ) : null}
      {stocks.data?.map((s) => <StockRow key={s.symbol} stock={s} />)}

      <SectionTitle title="🔔 แจ้งเตือนล่าสุด" subtitle="บอกทั้งตัวเลขและ ‘สาเหตุ’ ทันที" />
      <Pressable onPress={() => router.push("/alerts")}>
        <Card>
          <View className="mb-2 flex-row items-center">
            <View className="mr-2 h-7 w-7 items-center justify-center rounded-lg bg-brand-500">
              <Text className="text-xs font-bold text-white">SS</Text>
            </View>
            <Text className="flex-1 text-xs font-semibold text-ink-soft dark:text-slate-400">STOCKSENSE AI</Text>
            <Text className="text-xs text-ink-soft dark:text-slate-500">{latestAlert.minutesAgo} นาทีที่แล้ว</Text>
          </View>
          <Text className="text-[15px] leading-6 text-ink dark:text-slate-100">{latestAlert.message}</Text>
          <Text className="mt-2 text-sm font-bold text-brand-500">ดูตัวอย่างแจ้งเตือนทั้งหมด →</Text>
        </Card>
      </Pressable>

      {repository.isLive ? null : (
        <Text className="mt-6 text-center text-xs text-ink-soft dark:text-slate-500">
          กำลังใช้ข้อมูลจำลองเพื่อการเรียนรู้ · เชื่อม API จริงได้ที่หน้า ตั้งค่า
        </Text>
      )}
    </Screen>
  );
}
