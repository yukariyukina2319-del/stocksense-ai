import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Screen } from "@/components/Screen";
import { useSettings } from "@/context/SettingsContext";
import { ALL_STOCKS, findMockStock } from "@/data/stocks";
import { THAI_BONDS } from "@/data/universe";
import { CLASS_META, type AssetClass } from "@/utils/allocation";

const thb = (n: number) => `฿${Math.round(n).toLocaleString("en-US")}`;

export default function HoldingsScreen() {
  const close = () => (router.canGoBack() ? router.back() : router.replace("/portfolio"));
  return (
    <Screen bg="bg-[#F2F2F7] dark:bg-black">
      <View className="flex-row items-center pb-2 pt-4">
        <Text className="flex-1 text-[28px] font-bold text-ink dark:text-white">แก้ไขพอร์ต</Text>
        <Pressable onPress={close} hitSlop={10} className="rounded-full bg-zinc-200 px-4 py-1.5 dark:bg-[#2C2C2E]">
          <Text className="text-[15px] font-semibold text-ink dark:text-white">เสร็จ</Text>
        </Pressable>
      </View>
      <Text className="mb-2 text-sm leading-6 text-ink-soft dark:text-zinc-400">ใส่สิ่งที่คุณถืออยู่ตอนนี้ แอปจะรวมเป็นภาพเดียวและคำนวณสัดส่วนให้ บันทึกอัตโนมัติ</Text>
      <Editor />
    </Screen>
  );
}

function Editor() {
  const { holdings, watchlist, monthlyBudget, profileSet, update, setHolding, removeHolding } = useSettings();
  const [budget, setBudget] = useState(String(monthlyBudget));
  const [extra, setExtra] = useState<string[]>([]);
  const [find, setFind] = useState("");
  const syms = Array.from(new Set([...holdings.map((h) => h.symbol), ...watchlist, ...extra]));
  const listed = syms.map((x) => findMockStock(x)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const fq = find.trim().toLowerCase();
  const matches = fq
    ? ALL_STOCKS.filter((x) => !syms.includes(x.symbol) && (x.symbol.toLowerCase().startsWith(fq) || x.nameTh.toLowerCase().includes(fq) || x.name.toLowerCase().includes(fq))).slice(0, 6)
    : [];
  return (
    <View className="mt-2 rounded-2xl bg-white p-4 dark:bg-[#1C1C1E]">
      {profileSet ? null : (
        <>
          <Text className="mb-1 text-sm font-semibold text-ink dark:text-white">งบลงทุนหุ้นต่อเดือน (บาท)</Text>
          <TextInput
            value={budget}
            onChangeText={setBudget}
            onEndEditing={() => update({ monthlyBudget: Math.max(0, Number(budget.replace(/,/g, "")) || 0) })}
            onBlur={() => update({ monthlyBudget: Math.max(0, Number(budget.replace(/,/g, "")) || 0) })}
            keyboardType="number-pad"
            className="mb-4 rounded-xl bg-zinc-100 px-4 py-3 text-base text-ink dark:bg-[#2C2C2E] dark:text-white"
          />
        </>
      )}
      <Text className="mb-2 text-sm font-semibold text-ink dark:text-white">หุ้น / ETF ที่ถืออยู่ (จำนวนหุ้น / ราคาทุนเฉลี่ย)</Text>
      {listed.map((s) => {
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
      <TextInput
        value={find}
        onChangeText={setFind}
        placeholder="+ เพิ่มหุ้น/ETF อื่น พิมพ์ชื่อย่อ เช่น KBANK, VOO"
        placeholderTextColor="#A1A1AA"
        autoCapitalize="characters"
        autoCorrect={false}
        className="mt-1 rounded-xl bg-zinc-100 px-3 py-2.5 text-base text-ink dark:bg-[#2C2C2E] dark:text-white"
      />
      {matches.map((m) => (
        <Pressable
          key={m.symbol}
          onPress={() => {
            setExtra((e) => [...e, m.symbol]);
            setFind("");
          }}
          className="flex-row items-center border-b border-zinc-100 py-2 dark:border-night-line"
        >
          <Text className="w-20 text-[15px] font-semibold text-ink dark:text-white">{m.symbol}</Text>
          <Text className="flex-1 text-sm text-ink-soft dark:text-zinc-400" numberOfLines={1}>
            {m.nameTh}
          </Text>
          <Ionicons name="add-circle-outline" size={18} color="#71717A" />
        </Pressable>
      ))}
      <OtherAssetsEditor />
    </View>
  );
}

const OTHER_CLASSES: AssetClass[] = ["cash", "bond", "gold", "thaiEquity", "globalEquity"];

function OtherAssetsEditor() {
  const { otherAssets, saveOtherAsset, removeOtherAsset } = useSettings();
  const [cls, setCls] = useState<AssetClass>("bond");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [pick, setPick] = useState(false);
  const add = () => {
    const a = Number(amount.replace(/[^0-9.]/g, "")) || 0;
    if (a <= 0) return;
    saveOtherAsset({ id: `${Date.now()}`, cls, name: name.trim() || CLASS_META[cls].label, amount: a });
    setName("");
    setAmount("");
  };
  return (
    <View className="mt-5">
      <Text className="text-sm font-semibold text-ink dark:text-white">การลงทุนอื่น ๆ</Text>
      <Text className="mb-2 mt-0.5 text-xs leading-5 text-ink-soft dark:text-zinc-400">
        ตราสารหนี้ กองทุน ทองคำ เงินฝาก หรือหุ้นที่ไม่มีในแอป ใส่เป็นมูลค่าปัจจุบัน (บาท)
      </Text>
      {otherAssets.map((o) => (
        <View key={o.id} className="mb-2 flex-row items-center rounded-xl bg-zinc-100 px-3 py-2.5 dark:bg-night">
          <View className="flex-1">
            <Text className="text-[15px] font-semibold text-ink dark:text-white">{o.name}</Text>
            <Text className="text-xs text-ink-soft dark:text-zinc-400">{CLASS_META[o.cls].label}</Text>
          </View>
          <Text className="mr-3 text-[15px] text-ink dark:text-zinc-200">{thb(o.amount)}</Text>
          <Pressable onPress={() => removeOtherAsset(o.id)} hitSlop={8} accessibilityLabel={`ลบ ${o.name}`}>
            <Ionicons name="close-circle" size={20} color="#A1A1AA" />
          </Pressable>
        </View>
      ))}
      <Pressable onPress={() => setPick((v) => !v)} className="mb-2 flex-row items-center">
        <Text className="text-sm font-semibold text-ink dark:text-white">{pick ? "ซ่อนรายการ" : "เลือกจากรายการตราสารหนี้/กองทุนในไทย"}</Text>
        <Ionicons name={pick ? "chevron-up" : "chevron-down"} size={14} color="#71717A" style={{ marginLeft: 4 }} />
      </Pressable>
      {pick
        ? THAI_BONDS.map((b) => (
            <Pressable
              key={b.id}
              onPress={() => {
                setCls(b.cls);
                setName(b.name);
                setPick(false);
              }}
              className="flex-row border-b border-zinc-100 py-2 dark:border-night-line"
            >
              <Text className="flex-1 text-sm text-ink dark:text-zinc-200">{b.name}</Text>
              <Text className="text-sm text-ink-soft dark:text-zinc-400">{b.yieldPct}</Text>
            </Pressable>
          ))
        : null}
      <View className="mb-2 mt-1 flex-row flex-wrap">
        {OTHER_CLASSES.map((c) => (
          <Pressable
            key={c}
            onPress={() => setCls(c)}
            className={`mb-2 mr-2 rounded-full px-3 py-1.5 ${cls === c ? "bg-zinc-900 dark:bg-white" : "bg-zinc-100 dark:bg-[#2C2C2E]"}`}
          >
            <Text className={`text-xs font-semibold ${cls === c ? "text-white dark:text-zinc-900" : "text-ink dark:text-zinc-200"}`}>
              {CLASS_META[c].label}
            </Text>
          </Pressable>
        ))}
      </View>
      <View className="flex-row items-center">
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="ชื่อ เช่น พันธบัตรออมทรัพย์"
          placeholderTextColor="#A1A1AA"
          className="mr-2 flex-[3] rounded-xl bg-zinc-100 px-3 py-2.5 text-base text-ink dark:bg-[#2C2C2E] dark:text-white"
        />
        <TextInput
          value={amount}
          onChangeText={setAmount}
          placeholder="฿"
          placeholderTextColor="#A1A1AA"
          keyboardType="number-pad"
          className="mr-2 flex-[2] rounded-xl bg-zinc-100 px-3 py-2.5 text-base text-ink dark:bg-[#2C2C2E] dark:text-white"
        />
        <Pressable onPress={add} className="rounded-xl bg-zinc-900 px-3 py-2.5 dark:bg-white" accessibilityLabel="เพิ่ม">
          <Ionicons name="add" size={20} color="#A1A1AA" />
        </Pressable>
      </View>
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
        className="mr-2 flex-1 rounded-xl bg-zinc-100 px-3 py-2.5 text-base text-ink dark:bg-[#2C2C2E] dark:text-white"
      />
      <TextInput
        value={c}
        onChangeText={setC}
        onBlur={commit}
        onEndEditing={commit}
        placeholder={currency === "USD" ? "ทุน $" : "ทุน ฿"}
        placeholderTextColor="#A1A1AA"
        keyboardType="decimal-pad"
        className="flex-1 rounded-xl bg-zinc-100 px-3 py-2.5 text-base text-ink dark:bg-[#2C2C2E] dark:text-white"
      />
    </View>
  );
}

