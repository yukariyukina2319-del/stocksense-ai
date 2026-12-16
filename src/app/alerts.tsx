import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import { Animated, Pressable, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet } from "@/components/BottomSheet";
import { NewsSheetContent } from "@/components/NewsSheetContent";
import { Screen } from "@/components/Screen";
import { Card, ChangePill, SectionTitle } from "@/components/ui";
import { useSettings } from "@/context/SettingsContext";
import { MOCK_ALERTS } from "@/data/dailyBrief";
import { findNews } from "@/data/news";
import type { NewsItem, SmartAlert } from "@/types";

export default function AlertsScreen() {
  const insets = useSafeAreaInsets();
  const { alertSymbols, toggleAlert, watchlist } = useSettings();
  const [banner, setBanner] = useState<SmartAlert | null>(null);
  const [openNews, setOpenNews] = useState<NewsItem | null>(null);
  const slide = useRef(new Animated.Value(-200)).current;
  const nextIdx = useRef(0);

  const alerts = MOCK_ALERTS.filter((a) => alertSymbols.includes(a.symbol) || !watchlist.includes(a.symbol));

  const simulate = () => {
    const pool = alerts.length ? alerts : MOCK_ALERTS;
    const a = pool[nextIdx.current % pool.length];
    nextIdx.current += 1;
    setBanner(a);
    slide.setValue(-200);
    Animated.sequence([
      Animated.spring(slide, { toValue: 0, useNativeDriver: true, damping: 16 }),
      Animated.delay(4000),
      Animated.timing(slide, { toValue: -200, duration: 250, useNativeDriver: true }),
    ]).start(() => setBanner(null));
  };

  const openAlert = (a: SmartAlert) => {
    const n = a.newsId ? findNews(a.newsId) : undefined;
    if (n) setOpenNews(n);
    else router.push(`/stock/${a.symbol}`);
  };

  return (
    <View className="flex-1">
      <Screen>
        <View className="mb-2 flex-row items-center pt-2">
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
            className="mr-2 h-11 w-11 items-center justify-center rounded-full bg-zinc-50 dark:bg-night-card"
            accessibilityLabel="ย้อนกลับ"
          >
            <Ionicons name="chevron-back" size={24} color="#52525B" />
          </Pressable>
          <Text className="flex-1 text-xl font-extrabold text-ink dark:text-white">แจ้งเตือนอัจฉริยะ</Text>
        </View>
        <Text className="mb-4 text-sm leading-6 text-ink-soft dark:text-zinc-400">
          ตัวอย่างการแจ้งเตือนที่ไม่ได้บอกแค่ตัวเลข แต่บอก “สาเหตุ” ที่ทำให้ราคาขยับทันที แตะการแจ้งเตือนเพื่ออ่านคำอธิบายเต็ม
        </Text>

        <Pressable onPress={simulate} className="mb-2 flex-row items-center justify-center rounded-2xl bg-brand-500 py-4 active:opacity-80">
          <Ionicons name="notifications" size={20} color="#fff" />
          <Text className="ml-2 text-base font-bold text-white">ทดลองส่งแจ้งเตือน</Text>
        </Pressable>

        <SectionTitle title="หน้าจอล็อก (ตัวอย่าง)" />
        <View className="rounded-[32px] bg-zinc-800 p-3 dark:bg-black">
          <Text className="mb-1 mt-2 text-center text-4xl font-light text-white">
            {new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}
          </Text>
          <Text className="mb-4 text-center text-sm text-white/70">
            {new Date().toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long" })}
          </Text>
          {alerts.map((a) => (
            <NotificationCard key={a.id} alert={a} onPress={() => openAlert(a)} />
          ))}
        </View>

        <SectionTitle title="เลือกหุ้นที่ต้องการให้แจ้งเตือน" />
        <Card>
          {watchlist.map((s, i) => (
            <View key={s} className={`flex-row items-center py-3 ${i < watchlist.length - 1 ? "border-b border-zinc-100 dark:border-night-line" : ""}`}>
              <Text className="flex-1 text-base font-bold text-ink dark:text-white">{s}</Text>
              <Switch value={alertSymbols.includes(s)} onValueChange={() => toggleAlert(s)} trackColor={{ true: "#52525B", false: "#D4D4D8" }} thumbColor="#FFFFFF" />
            </View>
          ))}
          <Text className="mt-2 text-xs leading-5 text-ink-soft dark:text-zinc-500">
            เวอร์ชันนี้เป็นหน้าจำลอง (Preview) การส่ง Push จริงต้องเชื่อมเซิร์ฟเวอร์ที่ติดตามราคาและ expo-notifications (ดู README)
          </Text>
        </Card>
      </Screen>

      {banner ? (
        <Animated.View
          style={{ transform: [{ translateY: slide }], position: "absolute", top: insets.top + 8, left: 12, right: 12 }}
        >
          <NotificationCard alert={banner} onPress={() => openAlert(banner)} elevated />
        </Animated.View>
      ) : null}

      <BottomSheet visible={openNews !== null} onClose={() => setOpenNews(null)}>
        {openNews ? <NewsSheetContent news={openNews} onClose={() => setOpenNews(null)} showStockLink /> : null}
      </BottomSheet>
    </View>
  );
}

function NotificationCard({ alert, onPress, elevated }: { alert: SmartAlert; onPress: () => void; elevated?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      className={`mb-2 rounded-3xl bg-white/95 p-4 active:opacity-90 dark:bg-zinc-700/95 ${elevated ? "shadow-lg" : ""}`}
      accessibilityRole="button"
    >
      <View className="mb-1.5 flex-row items-center">
        <View className="mr-2 h-6 w-6 items-center justify-center rounded-md bg-brand-500">
          <Text className="text-[10px] font-bold text-white">SS</Text>
        </View>
        <Text className="flex-1 text-xs font-semibold text-ink-soft dark:text-zinc-300">STOCKSENSE AI</Text>
        <Text className="text-xs text-ink-soft dark:text-zinc-400">{alert.minutesAgo} นาทีที่แล้ว</Text>
      </View>
      <View className="mb-1 flex-row items-center">
        <Text className="mr-2 text-base font-bold text-ink dark:text-white">{alert.symbol}</Text>
        <ChangePill value={alert.changePct} size="sm" />
      </View>
      <Text className="text-[15px] leading-6 text-ink dark:text-zinc-100">{alert.message}</Text>
    </Pressable>
  );
}
