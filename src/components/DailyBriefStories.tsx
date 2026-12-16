import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, FlatList, Pressable, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useSettings } from "@/context/SettingsContext";
import type { DailyBrief, DailyBriefCard } from "@/types";

const STORY_MS = 7000;
const HEIGHT = 230;

const EFFECT: Record<DailyBriefCard["effect"], { color: string }> = {
  bullish: { color: "#16A34A" },
  bearish: { color: "#DC2626" },
  neutral: { color: "#64748B" },
};

/** Swipeable "3 เรื่องต้องรู้วันนี้" — auto-advances like stories; tap left/right edge or swipe. */
export function DailyBriefStories({ brief }: { brief: DailyBrief }) {
  const { isDark } = useSettings();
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

  const track = isDark ? "#1F2A40" : "#E2E8F0";
  const fill = isDark ? "#E2E8F0" : "#0F172A";

  return (
    <View>
      <View className="mb-3 flex-row">
        {brief.cards.map((c, i) => (
          <View key={c.id} style={{ backgroundColor: track }} className="mx-0.5 h-[3px] flex-1 overflow-hidden rounded-full">
            {i < index ? <View style={{ backgroundColor: fill, height: 3 }} /> : null}
            {i === index ? (
              <Animated.View
                style={{ height: 3, backgroundColor: fill, width: progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }}
              />
            ) : null}
          </View>
        ))}
      </View>

      <View className="overflow-hidden rounded-2xl bg-slate-50 dark:bg-night-card" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: HEIGHT }}>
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
            renderItem={({ item, index: i }) => {
              const effect = EFFECT[item.effect];
              return (
                <Pressable
                  style={{ width, height: HEIGHT }}
                  className="p-5"
                  onPressIn={() => setPaused(true)}
                  onPressOut={() => setPaused(false)}
                  onPress={(e) => (e.nativeEvent.locationX < width / 3 ? goTo(i - 1) : goTo(i + 1))}
                  accessibilityLabel={`เรื่องที่ ${i + 1}: ${item.title}`}
                >
                  <Text className="mb-2 text-xs text-ink-soft dark:text-slate-500">
                    {i + 1}/{total}
                  </Text>
                  <Text className="mb-2 text-xl font-bold leading-8 text-ink dark:text-white">{item.title}</Text>
                  <Text className="text-[15px] leading-6 text-ink-soft dark:text-slate-300" numberOfLines={3}>
                    {item.summary}
                  </Text>
                  <View className="mt-auto flex-row items-center">
                    <View style={{ backgroundColor: effect.color }} className="mr-2 h-2 w-2 rounded-full" />
                    <Text className="flex-1 text-sm font-semibold" style={{ color: effect.color }} numberOfLines={1}>
                      {item.effectText}
                    </Text>
                    {item.relatedSymbols[0] ? (
                      <Pressable onPress={() => router.push(`/stock/${item.relatedSymbols[0]}`)} hitSlop={8} className="ml-2">
                        <Text className="text-sm font-semibold text-brand-600 dark:text-brand-100">{item.relatedSymbols[0]} →</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </Pressable>
              );
            }}
          />
        ) : null}
      </View>
    </View>
  );
}
