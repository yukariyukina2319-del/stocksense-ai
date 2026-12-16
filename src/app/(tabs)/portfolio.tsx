import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { Screen } from "@/components/Screen";
import { SectionTitle } from "@/components/ui";
import { REFRESH_MS, useAsync } from "@/context/useAsync";
import { useSettings } from "@/context/SettingsContext";
import { MOCK_STOCKS } from "@/data/stocks";
import { ACTION_LABEL, USD_THB, buildPlan, portfolioValue, type Advice } from "@/utils/advisor";
import { formatPct, formatPrice } from "@/utils/format";

const thb = (n: number) => `฿${Math.round(n).toLocaleString("en-US")}`;

export default function PortfolioScreen() {
  const { repository, watchlist, holdings, monthlyBudget } = useSettings();
  const symbols = useMemo(() => Array.from(new Set([...holdings.map((h) => h.symbol), ...watchlist])), [holdings, watchlist]);
  const data = useAsync(
    async () => {
      const [stocks, news] = await Promise.all([
        repository.getStocks(symbols),
        repository.isLive ? Promise.all(symbols.slice(0, 6).map((s) => repository.getNews(s))).then((l) => l.flat()) : repository.getNews(),
      ]);
      return { stocks, news };
    },
    [repository, symbols.join(",")],
    REFRESH_MS,
  );
  const [editing, setEditing] = useState(false);

  const stocks = data.data?.stocks ?? [];
  const pv = portfolioValue(holdings, stocks);
  const plan = data.data ? buildPlan(stocks, data.data.news, holdings, monthlyBudget) : [];
  const buys = plan.filter((p) => p.action === "buy");

  return (
    <Screen refreshing={data.loading && !!data.data} onRefresh={data.refresh}>
      <View className="flex-row items-end pb-1 pt-4">
        <Text className="flex-1 text-[28px] font-bold text-ink dark:text-white">พอร์ต</Text>
        <Pressable onPress={() => setEditing((v) => !v)} hitSlop={8}>
          <Text className="text-[15px] font-semibold text-ink dark:text-white">{editing ? "เสร็จ" : "แก้ไขพอร์ต"}</Text>
        </Pressable>
      </View>

      {/* value */}
      <Text className="mt-2 text-sm text-ink-soft dark:text-zinc-400">มูลค่าพอร์ต</Text>
      <Text className="text-4xl font-bold text-ink dark:text-white">{thb(pv.value)}</Text>
      {pv.cost > 0 ? (
        <Text className={`mt-1 text-[15px] font-semibold ${pv.gain >= 0 ? "text-bull" : "text-bear"}`}>
          {pv.gain >= 0 ? "+" : "−"}
          {thb(Math.abs(pv.gain))} ({formatPct(pv.gainPct)}) จากต้นทุน
        </Text>
      ) : (
        <Text className="mt-1 text-sm text-ink-soft dark:text-zinc-400">ยังไม่มีหุ้นในพอร์ต กด “แก้ไขพอร์ต” เพื่อใส่หุ้นที่ถืออยู่</Text>
      )}

      {/* allocation */}
      {pv.value > 0 ? (
        <View className="mt-4">
          {Object.entries(pv.bySymbol)
            .sort((a, b) => b[1] - a[1])
            .map(([sym, v]) => {
              const pct = (v / pv.value) * 100;
              return (
                <View key={sym} className="mb-2 flex-row items-center">
                  <Text className="w-16 text-sm font-semibold text-ink dark:text-white">{sym}</Text>
                  <View className="mr-2 h-2 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-night-card">
                    <View style={{ width: `${pct}%` }} className="h-2 rounded-full bg-zinc-800 dark:bg-zinc-200" />
                  </View>
                  <Text className="w-20 text-right text-sm text-ink-soft dark:text-zinc-400">{pct.toFixed(0)}%{pct > 35 ? " ⚠︎" : ""}</Text>
                </View>
              );
            })}
        </View>
      ) : null}

      {editing ? <Editor /> : null}

      {/* today's plan */}
      <SectionTitle
        title="วันนี้ควรทำอะไร"
        subtitle={`งบลงทุน ${thb(monthlyBudget)}/เดือน → แบ่งซื้อสัปดาห์ละ ${thb(monthlyBudget / 4)}`}
      />
      {data.loading && !data.data ? <ActivityIndicator className="my-6" /> : null}
      {data.data ? (
        <Text className="mb-2 text-[15px] leading-6 text-ink dark:text-zinc-200">
          {buys.length
            ? `วันนี้มี ${buys.length} ตัวที่ทยอยซื้อได้ รวมประมาณ ${thb(buys.reduce((s, b) => s + (b.suggestTHB ?? 0), 0))} ที่เหลือถือไว้หรือรอจังหวะ`
            : "วันนี้ยังไม่มีตัวไหนเข้าเงื่อนไขทยอยซื้อ เก็บงบไว้ก่อนก็เป็นการตัดสินใจที่ดี"}
        </Text>
      ) : null}
      {plan.map((a, i) => (
        <AdviceRow key={a.stock.symbol} advice={a} last={i === plan.length - 1} />
      ))}

      <Text className="mt-6 text-xs leading-5 text-ink-soft dark:text-zinc-500">
        คำแนะนำนี้คำนวณจากกฎง่าย ๆ ที่เปิดให้ดูทุกข้อ (ข่าว 7 วัน, ราคาเทียบแนวรับ-แนวต้าน, ไม่ไล่ราคา, P/E และไม่ถือตัวเดียวเกิน 35%) เพื่อช่วยฝึกคิด
        ไม่ใช่คำแนะนำการลงทุน ผลลัพธ์จริงอาจต่างได้ · {repository.isLive ? "" : "ตอนนี้ใช้ราคาจำลอง · "}ค่าเงิน 1 USD = {USD_THB} บาท (โดยประมาณ)
        {data.updatedAt ? ` · อัปเดต ${new Date(data.updatedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} น.` : ""}
      </Text>
    </Screen>
  );

}

function Editor() {
  const { holdings, monthlyBudget, update, setHolding, removeHolding } = useSettings();
  const [budget, setBudget] = useState(String(monthlyBudget));
  return (
    <View className="mt-6 rounded-2xl bg-zinc-50 p-4 dark:bg-night-card">
      <Text className="mb-1 text-sm font-semibold text-ink dark:text-white">งบลงทุนต่อเดือน (บาท)</Text>
      <TextInput
        value={budget}
        onChangeText={setBudget}
        onEndEditing={() => update({ monthlyBudget: Math.max(0, Number(budget.replace(/,/g, "")) || 0) })}
        onBlur={() => update({ monthlyBudget: Math.max(0, Number(budget.replace(/,/g, "")) || 0) })}
        keyboardType="number-pad"
        className="mb-4 rounded-xl bg-white px-4 py-3 text-base text-ink dark:bg-night dark:text-white"
      />
      <Text className="mb-2 text-sm font-semibold text-ink dark:text-white">หุ้นที่ถืออยู่ (จำนวนหุ้น / ราคาทุนเฉลี่ย)</Text>
      {MOCK_STOCKS.map((s) => {
        const h = holdings.find((x) => x.symbol === s.symbol);
        return (
          <HoldingInput
            key={s.symbol}
            symbol={s.symbol}
            currency={s.currency}
            shares={h?.shares ?? 0}
            avgCost={h?.avgCost ?? 0}
            onSave={(shares, avgCost) => (shares > 0 ? setHolding({ symbol: s.symbol, shares, avgCost }) : removeHolding(s.symbol))}
          />
        );
      })}
    </View>
  );
}

function HoldingInput({
  symbol,
  currency,
  shares,
  avgCost,
  onSave,
}: {
  symbol: string;
  currency: "USD" | "THB";
  shares: number;
  avgCost: number;
  onSave: (shares: number, avgCost: number) => void;
}) {
  const [s, setS] = useState(shares ? String(shares) : "");
  const [c, setC] = useState(avgCost ? String(avgCost) : "");
  const commit = () => onSave(Number(s) || 0, Number(c) || 0);
  return (
    <View className="mb-2 flex-row items-center">
      <Text className="w-16 text-[15px] font-semibold text-ink dark:text-white">{symbol}</Text>
      <TextInput
        value={s}
        onChangeText={setS}
        onBlur={commit}
        onEndEditing={commit}
        placeholder="หุ้น"
        placeholderTextColor="#A1A1AA"
        keyboardType="decimal-pad"
        className="mr-2 flex-1 rounded-xl bg-white px-3 py-2.5 text-base text-ink dark:bg-night dark:text-white"
      />
      <TextInput
        value={c}
        onChangeText={setC}
        onBlur={commit}
        onEndEditing={commit}
        placeholder={currency === "USD" ? "ทุน $" : "ทุน ฿"}
        placeholderTextColor="#A1A1AA"
        keyboardType="decimal-pad"
        className="flex-1 rounded-xl bg-white px-3 py-2.5 text-base text-ink dark:bg-night dark:text-white"
      />
    </View>
  );
}

function AdviceRow({ advice, last }: { advice: Advice; last: boolean }) {
  const [open, setOpen] = useState(false);
  const a = advice;
  const badge =
    a.action === "buy"
      ? "bg-zinc-900 dark:bg-white"
      : a.action === "wait"
        ? "border border-zinc-400 dark:border-zinc-500"
        : "bg-zinc-100 dark:bg-zinc-800";
  const badgeText = a.action === "buy" ? "text-white dark:text-zinc-900" : "text-ink dark:text-zinc-200";
  return (
    <Pressable
      onPress={() => setOpen((v) => !v)}
      className={`py-4 ${last ? "" : "border-b border-zinc-100 dark:border-night-line"}`}
      accessibilityRole="button"
    >
      <View className="flex-row items-center">
        <View className="flex-1">
          <View className="flex-row items-center">
            <Text className="text-[17px] font-bold text-ink dark:text-white">{a.stock.symbol}</Text>
            <Text className={`ml-2 text-sm font-semibold ${a.stock.changes["1D"] >= 0 ? "text-bull" : "text-bear"}`}>
              {formatPct(a.stock.changes["1D"])}
            </Text>
          </View>
          <Text className="mt-0.5 text-sm text-ink-soft dark:text-zinc-400">{formatPrice(a.stock.price, a.stock.currency)}</Text>
        </View>
        <View className={`rounded-full px-3 py-1.5 ${badge}`}>
          <Text className={`text-sm font-semibold ${badgeText}`}>{ACTION_LABEL[a.action]}</Text>
        </View>
      </View>
      <Text className="mt-2 text-[15px] leading-6 text-ink dark:text-zinc-200">
        {a.headline}
        {a.suggestTHB ? ` · รอบนี้ประมาณ ${thb(a.suggestTHB)}` : ""}
      </Text>
      {open ? (
        <View className="mt-2">
          {a.reasons.map((r, i) => (
            <Text key={i} className="mb-1 text-sm leading-6 text-ink-soft dark:text-zinc-400">
              • {r}
            </Text>
          ))}
          <Pressable onPress={() => router.push(`/stock/${a.stock.symbol}`)} className="mt-1 flex-row items-center">
            <Text className="text-sm font-semibold text-ink dark:text-white">ดูกราฟและข่าว</Text>
            <Ionicons name="chevron-forward" size={14} color="#71717A" />
          </Pressable>
        </View>
      ) : (
        <Text className="mt-1 text-sm text-ink-soft dark:text-zinc-500">แตะเพื่อดูเหตุผล</Text>
      )}
    </Pressable>
  );
}
