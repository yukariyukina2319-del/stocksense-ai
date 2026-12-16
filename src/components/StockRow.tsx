import { router } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import type { StockProfile } from "@/types";
import { formatPrice } from "@/utils/format";
import { getMood } from "@/utils/mood";
import { ChangePill, MoodBadge } from "./ui";

export function StockRow({ stock, right }: { stock: StockProfile; right?: React.ReactNode }) {
  const mood = getMood(stock);
  return (
    <Pressable
      onPress={() => router.push(`/stock/${stock.symbol}`)}
      className="mb-3 flex-row items-center rounded-3xl bg-white p-4 active:opacity-80 dark:bg-night-card"
      accessibilityRole="button"
      accessibilityLabel={`${stock.symbol} ${stock.nameTh} ราคา ${stock.price}`}
    >
      <View className="mr-3 h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-night">
        <Text className="text-2xl">{stock.logoEmoji}</Text>
      </View>
      <View className="flex-1">
        <View className="flex-row items-center">
          <Text className="text-lg font-bold text-ink dark:text-white">{stock.symbol}</Text>
          <Text className="ml-2 text-xs text-ink-soft dark:text-slate-400">{stock.market === "US" ? "🇺🇸" : "🇹🇭"}</Text>
        </View>
        <Text className="mb-1.5 text-sm text-ink-soft dark:text-slate-400" numberOfLines={1}>
          {stock.nameTh}
        </Text>
        <MoodBadge mood={mood} />
      </View>
      <View className="items-end">
        <Text className="mb-1.5 text-lg font-bold text-ink dark:text-white">{formatPrice(stock.price, stock.currency)}</Text>
        <ChangePill value={stock.changes["1D"]} />
      </View>
      {right}
    </Pressable>
  );
}
