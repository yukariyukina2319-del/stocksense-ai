import { router } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import type { StockProfile } from "@/types";
import { formatPct, formatPrice } from "@/utils/format";
import { getMood } from "@/utils/mood";
import { DataTag } from "./ui";

/** Minimal list row: ticker + name + mood on the left, price + change on the right. */
export function StockRow({ stock, right, last }: { stock: StockProfile; right?: React.ReactNode; last?: boolean }) {
  const mood = getMood(stock);
  const d = stock.changes["1D"];
  const color = d > 0.005 ? "text-bull" : d < -0.005 ? "text-bear" : "text-ink-soft dark:text-zinc-400";
  return (
    <Pressable
      onPress={() => router.push(`/stock/${stock.symbol}`)}
      className={`flex-row items-center py-4 active:opacity-60 ${last ? "" : "border-b border-zinc-100 dark:border-night-line"}`}
      accessibilityRole="button"
      accessibilityLabel={`${stock.symbol} ${stock.nameTh} ราคา ${stock.price} ${formatPct(d)}`}
    >
      <View className="flex-1">
        <Text className="text-[17px] font-bold text-ink dark:text-white">{stock.symbol}</Text>
        <Text className="mt-0.5 text-sm text-ink-soft dark:text-zinc-400" numberOfLines={1}>
          {stock.nameTh} · {stock.simulated ? "API ไม่มีข้อมูลตัวนี้" : mood.label}
        </Text>
      </View>
      <View className="items-end">
        <View className="flex-row items-center">
          <Text className="text-[17px] font-semibold text-ink dark:text-white">{formatPrice(stock.price, stock.currency)}</Text>
          <DataTag real={stock.priceSource === "real"} />
        </View>
        <Text className={`mt-0.5 text-sm font-semibold ${color}`}>{formatPct(d)}</Text>
      </View>
      {right}
    </Pressable>
  );
}
