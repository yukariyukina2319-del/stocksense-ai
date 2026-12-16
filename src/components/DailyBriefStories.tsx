import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, FlatList, Pressable, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import type { DailyBrief, DailyBriefCard } from "@/types";
import { SENTIMENT_META } from "./ui";

const STORY_MS = 7000;

const CARD_BG: Record<DailyBriefCard["effect"], string> = {
  bullish: "#15803D",
  bearish: "#B91C1C",
  neutral: "#475569",
};

/** IG-style swipeable "3 เรื่องต้องรู้วันนี้" — auto-advances, tap left/right or swipe. */
export function DailyBriefStories({ brief }: { brief: DailyBrief }) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const listRef = useRef<FlatList<DailyBriefCard>>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const total = brief.cards.length;

  const goTo = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(total - 1, i));
      setIndex(next);
      if (width) listRef.current?.scrollToOffset({ offset: next * width, animated: true });
    },
    [total, width],
  );

  useEffect(() => {
    progress.setValue(0);
    if (paused || !width) return;
    const anim = Animated.timing(progress, { toValue: 1, duration: STORY_MS, useNativeDriver: false });
    anim.start(({ finished }) => {
      if (finished && index < total - 1) goTo(index + 1);
    });
    return () => anim.stop();
  }, [index, paused, width, total, goTo, progress]);

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(i);
  };

  const overall = SENTIMENT_META[brief.overall];

  return (
    <View>
      <View className="mb-3 flex-row items-center rounded-2xl bg-white px-4 py-3 dark:bg-night-card">
        <Text className="mr-2 text-2xl">{brief.overall === "bullish" ? "🌤️" : brief.overall === "bearish" ? "🌧️" : "⛅"}</Text>
        <View className="flex-1">
          <Text className="text-xs text-ink-soft dark:text-slate-400">ภาพรวมข่าววันนี้ต่อตลาดหุ้น</Text>
          <Text className="text-[15px] font-bold leading-6" style={{ color: overall.color }}>
            {brief.overallText}
          </Text>
        </View>
      </View>

      <View
        className="overflow-hidden rounded-3xl"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height: 300 }}
      >
        {width > 0 ? (
          <FlatList
            ref={listRef}
            data={brief.cards}
            keyExtractor={(c) => c.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScrollEnd}
            onScrollBeginDrag={() => setPaused(true)}
            onScrollEndDrag={() => setPaused(false)}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            renderItem={({ item, index: i }) => (
              <Pressable
                style={{ width, height: 300, backgroundColor: CARD_BG[item.effect] }}
                className="px-5 pb-5 pt-9"
                onPressIn={() => setPaused(true)}
                onPressOut={() => setPaused(false)}
                onPress={(e) => {
                  const x = e.nativeEvent.locationX;
                  if (x < width / 3) goTo(i - 1);
                  else goTo(i + 1);
                }}
                accessibilityLabel={`เรื่องที่ ${i + 1}: ${item.title}`}
              >
                <Text className="mb-1 text-xs font-semibold text-white/80">
                  เรื่องต้องรู้วันนี้ {i + 1}/{total} · {brief.dateLabel}
                </Text>
                <Text className="mb-2 text-2xl font-extrabold leading-9 text-white">
                  {item.emoji} {item.title}
                </Text>
                <Text className="mb-3 text-base leading-7 text-white/95" numberOfLines={3}>
                  {item.summary}
                </Text>
                <View className="mt-auto">
                  <View className="flex-row items-center self-start rounded-full bg-white/20 px-3 py-1.5">
                    <Text className="text-sm font-bold text-white">
                      {item.effect === "bullish" ? "👍 ส่งผลดี: " : item.effect === "bearish" ? "👎 ส่งผลเสีย: " : "🤔 ผลกลาง ๆ: "}
                      {item.effectText}
                    </Text>
                  </View>
                  {item.relatedSymbols.length ? (
                    <View className="mt-2 flex-row">
                      {item.relatedSymbols.slice(0, 3).map((sym) => (
                        <Pressable
                          key={sym}
                          onPress={() => router.push(`/stock/${sym}`)}
                          className="mr-2 rounded-full bg-white px-3 py-1.5"
                          hitSlop={6}
                        >
                          <Text className="text-sm font-bold" style={{ color: CARD_BG[item.effect] }}>
                            ดู {sym} →
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              </Pressable>
            )}
          />
        ) : null}

        {/* progress bars */}
        <View className="absolute left-4 right-4 top-3 flex-row" pointerEvents="none">
          {brief.cards.map((c, i) => (
            <View key={c.id} className="mx-0.5 h-1 flex-1 overflow-hidden rounded-full bg-white/35">
              {i < index ? <View className="h-1 w-full bg-white" /> : null}
              {i === index ? (
                <Animated.View
                  style={{ height: 4, backgroundColor: "#FFFFFF", width: progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }}
                />
              ) : null}
            </View>
          ))}
        </View>
      </View>
      <Text className="mt-2 text-center text-xs text-ink-soft dark:text-slate-500">ปัดซ้าย-ขวา หรือแตะขอบการ์ดเพื่อเปลี่ยนเรื่อง</Text>
    </View>
  );
}
