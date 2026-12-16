import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Screen } from "@/components/Screen";
import { StockRow } from "@/components/StockRow";
import { Chip, EmptyState, SectionTitle } from "@/components/ui";
import { useAsync } from "@/context/useAsync";
import { useSettings } from "@/context/SettingsContext";
import { MOCK_STOCKS } from "@/data/stocks";
import type { StockProfile } from "@/types";

type MarketFilter = "all" | "US" | "TH";

const QUICK = ["NVDA", "AAPL", "TSLA", "PTT", "AOT", "DELTA"];

export default function ExploreScreen() {
  const { repository, watchlist, toggleWatch } = useSettings();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [market, setMarket] = useState<MarketFilter>("all");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const results = useAsync(async () => {
    const found = await repository.search(debounced);
    const profiles = await repository.getStocks(found.map((f) => f.symbol));
    const known = new Set(profiles.map((p) => p.symbol));
    // symbols the live API found but we have no profile for
    const extra = found.filter((f) => !known.has(f.symbol));
    return { profiles, extra };
  }, [repository, debounced]);

  const filtered = (results.data?.profiles ?? []).filter((s: StockProfile) => market === "all" || s.market === market);
  const movers = [...MOCK_STOCKS].sort((a, b) => Math.abs(b.changes["1D"]) - Math.abs(a.changes["1D"])).slice(0, 3);

  return (
    <Screen>
      <Text className="pb-1 pt-3 text-2xl font-extrabold text-ink dark:text-white">ค้นหาหุ้น</Text>
      <Text className="mb-4 text-sm text-ink-soft dark:text-slate-400">พิมพ์ชื่อย่อ ชื่อบริษัท หรือหมวด เช่น “น้ำมัน” “AI” “ท่องเที่ยว”</Text>

      <View className="mb-3 flex-row items-center rounded-2xl bg-slate-50 px-4 dark:bg-night-card">
        <Ionicons name="search" size={20} color="#94A3B8" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="เช่น AAPL, ปตท., สนามบิน"
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
          autoCorrect={false}
          className="flex-1 px-3 py-4 text-base text-ink dark:text-white"
          returnKeyType="search"
          accessibilityLabel="ค้นหาหุ้น"
        />
        {query ? (
          <Pressable onPress={() => setQuery("")} hitSlop={10} accessibilityLabel="ล้างคำค้น">
            <Ionicons name="close-circle" size={20} color="#94A3B8" />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-1">
        <Chip label="ทั้งหมด" active={market === "all"} onPress={() => setMarket("all")} />
        <Chip label="หุ้นอเมริกา" icon="🇺🇸" active={market === "US"} onPress={() => setMarket("US")} />
        <Chip label="หุ้นไทย" icon="🇹🇭" active={market === "TH"} onPress={() => setMarket("TH")} />
      </ScrollView>

      {!debounced ? (
        <>
          <SectionTitle title="ค้นหาด่วน" />
          <View className="flex-row flex-wrap">
            {QUICK.map((s) => (
              <Pressable
                key={s}
                onPress={() => router.push(`/stock/${s}`)}
                className="mb-2 mr-2 rounded-2xl bg-slate-50 px-4 py-3 dark:bg-night-card"
              >
                <Text className="text-base font-bold text-ink dark:text-white">{s}</Text>
              </Pressable>
            ))}
          </View>
          <SectionTitle title="ขยับแรงวันนี้" subtitle="หุ้นที่ราคาเปลี่ยนมากที่สุด ลองกดดูว่าเพราะข่าวอะไร" />
          {movers.map((s) => (
            <StockRow key={`m-${s.symbol}`} stock={s} />
          ))}
        </>
      ) : null}

      <SectionTitle title={debounced ? `ผลการค้นหา “${debounced}”` : "หุ้นทั้งหมดในแอป"} />
      {results.loading ? <ActivityIndicator className="my-6" /> : null}
      {results.error ? <Text className="mb-2 text-sm text-bear">ค้นหาไม่สำเร็จ: {results.error}</Text> : null}
      {!results.loading && filtered.length === 0 && !(results.data?.extra.length) ? (
        <EmptyState emoji="🤔" title="ไม่พบหุ้นที่ค้นหา" body="ลองพิมพ์ชื่อย่อภาษาอังกฤษ เช่น NVDA หรือ PTT" />
      ) : null}
      {filtered.map((s) => {
        const watched = watchlist.includes(s.symbol);
        return (
          <View key={s.symbol}>
            <StockRow
              stock={s}
              right={
                <Pressable
                  onPress={() => toggleWatch(s.symbol)}
                  hitSlop={10}
                  className="ml-3"
                  accessibilityLabel={watched ? `เลิกติดตาม ${s.symbol}` : `ติดตาม ${s.symbol}`}
                >
                  <Ionicons name={watched ? "star" : "star-outline"} size={26} color={watched ? "#F59E0B" : "#94A3B8"} />
                </Pressable>
              }
            />
          </View>
        );
      })}
      {results.data?.extra.map((r) => (
        <View key={`x-${r.symbol}`} className="mb-2 flex-row items-center rounded-2xl bg-slate-50 p-4 dark:bg-night-card">
          <Text className="mr-3 text-base font-bold text-ink dark:text-white">{r.symbol}</Text>
          <Text className="flex-1 text-sm text-ink-soft dark:text-slate-400" numberOfLines={1}>{r.name}</Text>
          <Pressable onPress={() => router.push(`/stock/${r.symbol}`)}>
            <Text className="text-sm font-bold text-brand-500">ดู →</Text>
          </Pressable>
        </View>
      ))}
    </Screen>
  );
}
