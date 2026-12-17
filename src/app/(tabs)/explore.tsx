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
import { popular50, steady20, topGainers50 } from "@/data/collections";
import { THAI_BONDS, UNIVERSE_COUNT, type BondInfo } from "@/data/universe";
import type { StockProfile } from "@/types";

type MarketFilter = "all" | "US" | "TH" | "JP" | "CN" | "OTHER" | "ETF" | "GOLDFX" | "BOND" | "HOT" | "TOP" | "STEADY";
const PAGE = 25;

const QUICK = ["NVDA", "AAPL", "TSLA", "PTT", "AOT", "DELTA"];

export default function ExploreScreen() {
  const { repository, watchlist, toggleWatch } = useSettings();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [market, setMarket] = useState<MarketFilter>("all");
  const [shown, setShown] = useState(PAGE);
  useEffect(() => setShown(PAGE), [market, debounced]);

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

  const isEtf = (s: StockProfile) => s.sector.startsWith("ETF");
  const isGoldFx = (s: StockProfile) => s.sector === "ทองคำ" || s.sector === "ค่าเงิน";
  const plain = (s: StockProfile) => !isEtf(s) && !isGoldFx(s);
  const collection = market === "HOT" ? popular50() : market === "TOP" ? topGainers50() : market === "STEADY" ? steady20() : null;
  const match = (s: StockProfile) =>
    market === "all"
      ? true
      : market === "ETF"
        ? isEtf(s)
        : market === "GOLDFX"
          ? isGoldFx(s)
          : market === "JP"
            ? s.country === "ญี่ปุ่น"
            : market === "CN"
              ? s.country === "จีน"
              : market === "OTHER"
                ? !!s.country && s.country !== "ญี่ปุ่น" && s.country !== "จีน"
                : market === "US" || market === "TH"
                  ? s.market === market && plain(s) && !s.country
                  : false;
  const live = new Map((results.data?.profiles ?? []).map((p) => [p.symbol, p]));
  const filtered = collection
    ? collection.map((c) => live.get(c.symbol) ?? c).filter((c) => !debounced || live.has(c.symbol))
    : (results.data?.profiles ?? []).filter(match);
  const q = debounced.toLowerCase();
  const bonds = market === "all" || market === "BOND" ? THAI_BONDS.filter((b) => !q || `${b.name} ${b.kind}`.toLowerCase().includes(q)) : [];
  const movers = [...MOCK_STOCKS].sort((a, b) => Math.abs(b.changes["1D"]) - Math.abs(a.changes["1D"])).slice(0, 3);

  return (
    <Screen>
      <Text className="pb-1 pt-3 text-2xl font-extrabold text-ink dark:text-white">ค้นหา</Text>
      <Text className="mb-4 text-sm text-ink-soft dark:text-zinc-400">
        หุ้น กองทุน ETF และตราสารหนี้กว่า {UNIVERSE_COUNT + MOCK_STOCKS.length} ตัว พิมพ์ชื่อย่อ ชื่อ หรือหมวด เช่น “ธนาคาร” “พันธบัตร” “ปันผล”
      </Text>

      <View className="mb-3 flex-row items-center rounded-2xl bg-zinc-50 px-4 dark:bg-night-card">
        <Ionicons name="search" size={20} color="#A1A1AA" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="เช่น AAPL, ปตท., สนามบิน"
          placeholderTextColor="#A1A1AA"
          autoCapitalize="characters"
          autoCorrect={false}
          className="flex-1 px-3 py-4 text-base text-ink dark:text-white"
          returnKeyType="search"
          accessibilityLabel="ค้นหาหุ้น"
        />
        {query ? (
          <Pressable onPress={() => setQuery("")} hitSlop={10} accessibilityLabel="ล้างคำค้น">
            <Ionicons name="close-circle" size={20} color="#A1A1AA" />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-1">
        <Chip label="ทั้งหมด" active={market === "all"} onPress={() => setMarket("all")} />
        <Chip label="หุ้นอเมริกา" icon="🇺🇸" active={market === "US"} onPress={() => setMarket("US")} />
        <Chip label="หุ้นไทย" icon="🇹🇭" active={market === "TH"} onPress={() => setMarket("TH")} />
        <Chip label="ญี่ปุ่น" icon="🇯🇵" active={market === "JP"} onPress={() => setMarket("JP")} />
        <Chip label="จีน" icon="🇨🇳" active={market === "CN"} onPress={() => setMarket("CN")} />
        <Chip label="ประเทศอื่น" icon="🌍" active={market === "OTHER"} onPress={() => setMarket("OTHER")} />
        <Chip label="ETF / กองทุน" active={market === "ETF"} onPress={() => setMarket("ETF")} />
        <Chip label="ทอง / ค่าเงิน" icon="🥇" active={market === "GOLDFX"} onPress={() => setMarket("GOLDFX")} />
        <Chip label="ตราสารหนี้ไทย" active={market === "BOND"} onPress={() => setMarket("BOND")} />
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-1 mt-2">
        <Chip label="ยอดฮิต 50" icon="🔥" active={market === "HOT"} onPress={() => setMarket("HOT")} />
        <Chip label="ทำเงินสูงสุด 50" icon="🚀" active={market === "TOP"} onPress={() => setMarket("TOP")} />
        <Chip label="ซื้อแล้วไม่ค่อยตก 20" icon="🛡️" active={market === "STEADY"} onPress={() => setMarket("STEADY")} />
      </ScrollView>
      {collection ? (
        <Text className="mt-2 text-sm leading-6 text-ink-soft dark:text-zinc-400">
          {market === "HOT"
            ? "สินทรัพย์ที่คนไทยและนักลงทุนทั่วโลกนิยมถือ เรียงตามความนิยม"
            : market === "TOP"
              ? "เรียงจากผลตอบแทน 1 ปีสูงสุด (ข้อมูลจำลอง) อดีตไม่ได้บอกอนาคต ตัวที่ขึ้นแรงมักแกว่งแรงด้วย"
              : "ราคาแกว่งน้อยที่สุดต่อวัน และยังเป็นบวกใน 1 ปี เหมาะเป็นฐานของพอร์ต แต่ผลตอบแทนมักไม่สูง"}
        </Text>
      ) : null}

      {!debounced && market === "all" ? (
        <>
          <SectionTitle title="ค้นหาด่วน" />
          <View className="flex-row flex-wrap">
            {QUICK.map((s) => (
              <Pressable
                key={s}
                onPress={() => router.push(`/stock/${s}`)}
                className="mb-2 mr-2 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-night-card"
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

      {market !== "BOND" ? (
        <SectionTitle
          title={debounced ? `ผลการค้นหา “${debounced}”` : "รายการในแอป"}
          subtitle={`${filtered.length} ตัว · ราคาจำลองโดยประมาณ · กดดาวเพื่อติดตาม`}
        />
      ) : null}
      {results.loading ? <ActivityIndicator className="my-6" /> : null}
      {results.error ? <Text className="mb-2 text-sm text-bear">ค้นหาไม่สำเร็จ: {results.error}</Text> : null}
      {!results.loading && filtered.length === 0 && bonds.length === 0 && !(results.data?.extra.length) ? (
        <EmptyState emoji="🤔" title="ไม่พบหุ้นที่ค้นหา" body="ลองพิมพ์ชื่อย่อภาษาอังกฤษ เช่น NVDA หรือ PTT" />
      ) : null}
      {filtered.slice(0, shown).map((s, idx) => {
        const watched = watchlist.includes(s.symbol);
        return (
          <View key={s.symbol}>
            {collection ? (
              <Text className="mt-2 text-xs text-ink-soft dark:text-zinc-500">
                #{idx + 1} · 1 ปี {s.changes["1Y"] > 0 ? "+" : ""}
                {s.changes["1Y"].toFixed(1)}% · แกว่งวันละ ~{s.volatility}%
                {s.country ? ` · ${s.country} (ซื้อผ่านตลาดอเมริกา)` : ""}
              </Text>
            ) : s.country ? (
              <Text className="mt-2 text-xs text-ink-soft dark:text-zinc-500">{s.country} · ซื้อผ่านตลาดอเมริกา (ADR)</Text>
            ) : null}
            <StockRow
              stock={s}
              right={
                <Pressable
                  onPress={() => toggleWatch(s.symbol)}
                  hitSlop={10}
                  className="ml-3"
                  accessibilityLabel={watched ? `เลิกติดตาม ${s.symbol}` : `ติดตาม ${s.symbol}`}
                >
                  <Ionicons name={watched ? "star" : "star-outline"} size={26} color={watched ? "#71717A" : "#A1A1AA"} />
                </Pressable>
              }
            />
          </View>
        );
      })}
      {filtered.length > shown ? (
        <Pressable onPress={() => setShown((n) => n + PAGE * 2)} className="my-3 items-center rounded-2xl bg-zinc-50 py-3 dark:bg-night-card">
          <Text className="text-[15px] font-semibold text-ink dark:text-white">ดูเพิ่ม (เหลืออีก {filtered.length - shown} ตัว)</Text>
        </Pressable>
      ) : null}
      {bonds.length ? (
        <SectionTitle
          title="ตราสารหนี้และกองทุนในไทย"
          subtitle="ไม่มีราคาซื้อขายรายวันในแอป ใส่ในพอร์ตเป็นมูลค่าบาทได้ที่ แก้ไขพอร์ต"
        />
      ) : null}
      {bonds.map((b) => (
        <BondRow key={b.id} bond={b} />
      ))}
      {results.data?.extra.map((r) => (
        <View key={`x-${r.symbol}`} className="mb-2 flex-row items-center rounded-2xl bg-zinc-50 p-4 dark:bg-night-card">
          <Text className="mr-3 text-base font-bold text-ink dark:text-white">{r.symbol}</Text>
          <Text className="flex-1 text-sm text-ink-soft dark:text-zinc-400" numberOfLines={1}>{r.name}</Text>
          <Pressable onPress={() => router.push(`/stock/${r.symbol}`)}>
            <Text className="text-sm font-bold text-brand-500">ดู →</Text>
          </Pressable>
        </View>
      ))}
    </Screen>
  );
}

function BondRow({ bond }: { bond: BondInfo }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable onPress={() => setOpen((v) => !v)} className="border-b border-zinc-100 py-3 dark:border-night-line">
      <View className="flex-row items-center">
        <View className="flex-1 pr-3">
          <Text className="text-[15px] font-semibold text-ink dark:text-white">{bond.name}</Text>
          <Text className="mt-0.5 text-xs text-ink-soft dark:text-zinc-400">
            {bond.kind} · {bond.term} · ความเสี่ยง{bond.risk}
          </Text>
        </View>
        <Text className="text-[15px] font-bold text-ink dark:text-white">{bond.yieldPct}</Text>
      </View>
      {open ? <Text className="mt-2 text-sm leading-6 text-ink-soft dark:text-zinc-400">วิธีซื้อ: {bond.howToBuy}</Text> : null}
    </Pressable>
  );
}
