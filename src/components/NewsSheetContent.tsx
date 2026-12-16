import { router } from "expo-router";
import React from "react";
import { Linking, Pressable, Text, View } from "react-native";
import type { NewsItem } from "@/types";
import { formatPct, timeAgoTh } from "@/utils/format";
import { CausalExplainerCard } from "./CausalExplainerCard";
import { RichText } from "./RichText";
import { Disclaimer } from "./ui";

export function NewsSheetContent({ news, onClose, showStockLink }: { news: NewsItem; onClose: () => void; showStockLink?: boolean }) {
  return (
    <View>
      <Text className="mb-1 text-xs text-ink-soft dark:text-slate-400">
        {news.source} · {timeAgoTh(news.publishedAt)}
        {news.priceImpactPct ? ` · ราคาขยับ ${formatPct(news.priceImpactPct)} หลังข่าวออก` : ""}
      </Text>
      <RichText text={news.headline} className="mb-4 text-xl font-bold leading-8 text-ink dark:text-white" />
      <CausalExplainerCard explanation={news.explanation} />
      <View className="mt-2 flex-row">
        {showStockLink && news.symbols[0] ? (
          <Pressable
            className="mr-2 flex-1 items-center rounded-2xl bg-brand-500 py-4"
            onPress={() => {
              onClose();
              router.push(`/stock/${news.symbols[0]}`);
            }}
          >
            <Text className="text-base font-bold text-white">ดูกราฟ {news.symbols[0]}</Text>
          </Pressable>
        ) : null}
        {news.url ? (
          <Pressable className="mr-2 flex-1 items-center rounded-2xl bg-slate-100 py-4 dark:bg-night" onPress={() => Linking.openURL(news.url!)}>
            <Text className="text-base font-bold text-ink dark:text-white">อ่านข่าวต้นฉบับ</Text>
          </Pressable>
        ) : null}
        <Pressable className="flex-1 items-center rounded-2xl bg-slate-100 py-4 dark:bg-night" onPress={onClose}>
          <Text className="text-base font-bold text-ink dark:text-white">ปิด</Text>
        </Pressable>
      </View>
      <View className="mt-4">
        <Disclaimer compact />
      </View>
    </View>
  );
}
