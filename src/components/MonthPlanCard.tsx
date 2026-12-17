import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSettings } from "@/context/SettingsContext";
import type { StockProfile } from "@/types";
import { formatPrice } from "@/utils/format";
import { monthBudget, monthKey, planPick, prevMonthKey, tradingDaysLeft, type MonthPick } from "@/utils/monthPlan";
import { topPicks, type ClassRec } from "@/utils/recommend";

const thb = (n: number) => `${n < 0 ? "−" : ""}฿${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
const CARD = "rounded-2xl bg-white dark:bg-[#1C1C1E]";

export function MonthPlanCard({ recs, stocks }: { recs: ClassRec[]; stocks: StockProfile[] }) {
  const { buyLog, monthBudgets, budgetAdjust, update } = useSettings();
  const month = monthKey();
  const normal = recs.reduce((s, r) => s + r.amountTHB, 0);
  const adj = budgetAdjust[month] ?? 0;
  const b = monthBudget(normal + adj, buyLog, monthBudgets[prevMonthKey()]);
  const days = tradingDaysLeft();

  // remember this month's budget so next month knows what was left over
  useEffect(() => {
    if (monthBudgets[month] !== b.budget) update({ monthBudgets: { ...monthBudgets, [month]: b.budget } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b.budget, month]);

  const scale = normal > 0 ? b.budget / normal : 0;
  const picks: MonthPick[] = topPicks(recs)
    .filter((p) => p.verdict !== "none")
    .map((p) => planPick({ ...p, amountTHB: Math.round((p.amountTHB * scale) / 100) * 100 }, p.symbol ? stocks.find((s) => s.symbol === p.symbol) : undefined, days));

  const bought = (key: string) => buyLog.find((l) => l.month === month && l.key === key);
  const toggle = (key: string, amountTHB: number) => {
    const had = bought(key);
    update({ buyLog: had ? buyLog.filter((l) => l !== had) : [...buyLog, { month, key, amountTHB, at: Date.now() }] });
  };
  const setAdj = (d: number) => update({ budgetAdjust: { ...budgetAdjust, [month]: adj + d } });

  return (
    <View className={`${CARD} mt-4 p-4`}>
      <Text className="text-[17px] font-bold text-ink dark:text-white">แผนซื้อทั้งเดือนนี้</Text>
      <Text className="mt-1 text-[13px] leading-5 text-ink-soft dark:text-zinc-400">
        แบ่งซื้อหลายงวด ตั้งราคารอซื้อตอนถูก คำนวณจากความผันผวนของแต่ละตัว เหลือวันทำการ {days} วัน
      </Text>

      <View className="mt-3 flex-row rounded-xl bg-zinc-100 p-3 dark:bg-[#2C2C2E]">
        <Stat label="งบเดือนนี้" value={thb(b.budget)} />
        <Stat label="ใช้ไป" value={thb(b.spent)} />
        <Stat label="เหลือ" value={thb(b.left)} />
      </View>
      <View className="mt-2 flex-row items-center">
        <Text className="flex-1 text-[12px] leading-[18px] text-ink-soft dark:text-zinc-400">
          ปกติ {thb(normal)}
          {b.carry ? ` · ยกมาจากเดือนก่อน ${b.carry > 0 ? "+" : ""}${thb(b.carry)}` : ""}
          {adj ? ` · ปรับเอง ${adj > 0 ? "+" : ""}${thb(adj)}` : ""} · เงินที่ไม่ได้ใช้จะทบไปเดือนหน้า
        </Text>
        <Pressable onPress={() => setAdj(-1000)} hitSlop={6} className="ml-2 rounded-full bg-zinc-100 px-2.5 py-1 dark:bg-[#2C2C2E]">
          <Text className="text-[13px] font-semibold text-ink dark:text-white">−1,000</Text>
        </Pressable>
        <Pressable onPress={() => setAdj(1000)} hitSlop={6} className="ml-1.5 rounded-full bg-zinc-100 px-2.5 py-1 dark:bg-[#2C2C2E]">
          <Text className="text-[13px] font-semibold text-ink dark:text-white">+1,000</Text>
        </Pressable>
      </View>

      {picks.map((p) => (
        <PickPlan key={p.key} p={p} bought={(k) => !!bought(k)} toggle={toggle} />
      ))}

      <Text className="mt-3 text-[12px] leading-[18px] text-ink-soft dark:text-zinc-500">
        วิธีคิด: มองราคาเป็นการเดินสุ่มตามความผันผวนของแต่ละตัว แล้วคำนวณโอกาสที่ราคาจะลงไปถึงแต่ละระดับภายในเดือนนี้ ไม่ได้ทายว่าขึ้นหรือลง
        ตั้งคำสั่งซื้อล่วงหน้า (Limit order) ในแอปโบรกเกอร์ตามราคาที่บอก ถ้าไม่ถึงภายในเดือน ให้ซื้อที่เหลือวันทำการสุดท้าย · ไม่ใช่คำแนะนำการลงทุน
      </Text>
    </View>
  );
}

function PickPlan({ p, bought, toggle }: { p: MonthPick; bought: (k: string) => boolean; toggle: (k: string, a: number) => void }) {
  const [open, setOpen] = useState(true);
  const price = (v?: number) => (v === undefined ? "" : formatPrice(v, p.currency ?? "THB"));
  return (
    <View className="mt-4 border-t border-zinc-200/70 pt-3 dark:border-[#38383A]">
      <Pressable onPress={() => setOpen((v) => !v)} className="flex-row items-center">
        <Text className="flex-1 text-[15px] font-semibold text-ink dark:text-white" numberOfLines={1}>
          {p.label}
        </Text>
        <Text className="text-[15px] font-semibold text-ink dark:text-white">{thb(p.amountTHB)}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={14} color="#A1A1AA" style={{ marginLeft: 4 }} />
      </Pressable>
      {p.low !== undefined ? (
        <Text className="mt-0.5 text-[12px] leading-[18px] text-ink-soft dark:text-zinc-400">
          เดือนนี้ราคาน่าจะอยู่ระหว่าง {price(p.low)}–{price(p.high)} (โอกาส ~2 ใน 3)
          {p.expSavingPct > 0 ? ` · คาดว่าถูกกว่าซื้อหมดวันนี้ ~${p.expSavingPct.toFixed(1)}%` : ""}
        </Text>
      ) : null}
      {open ? (
        <>
          {p.tranches.map((t) => {
            const k = `${p.key}#${t.label}`;
            const done = bought(k);
            return (
              <View key={k} className="mt-2 flex-row items-center">
                <View className="flex-1">
                  <Text className={`text-[14px] ${done ? "text-ink-soft line-through" : "text-ink dark:text-zinc-100"}`}>
                    {t.label} · {t.when === "ตั้งราคารอ" ? `ตั้งรอที่ ${price(t.price)} (−${t.dropPct}%)` : t.when} · {thb(t.amountTHB)}
                  </Text>
                  {t.when === "ตั้งราคารอ" ? (
                    <Text className="text-[12px] text-ink-soft dark:text-zinc-400">โอกาสที่ราคาจะลงถึงในเดือนนี้ ~{Math.round(t.prob * 100)}%</Text>
                  ) : t.when === "สิ้นเดือน" ? (
                    <Text className="text-[12px] text-ink-soft dark:text-zinc-400">ซื้อรวมกับงวดที่ราคาไม่ถึง ณ วันทำการสุดท้าย</Text>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => toggle(k, t.amountTHB)}
                  className={`ml-2 rounded-full px-3 py-1 ${done ? "bg-zinc-900 dark:bg-white" : "border border-zinc-300 dark:border-zinc-600"}`}
                >
                  <Text className={`text-[12px] font-semibold ${done ? "text-white dark:text-zinc-900" : "text-ink dark:text-zinc-200"}`}>
                    {done ? "ซื้อแล้ว ✓" : "ซื้อแล้ว"}
                  </Text>
                </Pressable>
              </View>
            );
          })}
          <Text className="mt-2 text-[12px] leading-[18px] text-ink-soft dark:text-zinc-400">{p.note}</Text>
          {p.symbol ? (
            <Pressable onPress={() => router.push(`/stock/${p.symbol}`)}>
              <Text className="mt-1 text-[12px] font-semibold text-ink dark:text-white">ดูกราฟ ›</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1">
      <Text className="text-[11px] text-ink-soft dark:text-zinc-400">{label}</Text>
      <Text className="text-[15px] font-bold text-ink dark:text-white">{value}</Text>
    </View>
  );
}
