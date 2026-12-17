import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { MonthPlanCard } from "@/components/MonthPlanCard";
import { Screen } from "@/components/Screen";
import { REFRESH_MS, useAsync } from "@/context/useAsync";
import { useSettings } from "@/context/SettingsContext";
import { classOfSymbol } from "@/data/universe";
import type { StockProfile } from "@/types";
import { ACTION_LABEL, USD_THB, adviseStock, buildPlan, portfolioValue, toTHB, type Advice } from "@/utils/advisor";
import { recommend, type ClassRec } from "@/utils/recommend";
import { useLiveQuotes } from "@/services/liveQuotes";
import { CLASSES, CLASS_META, CORE_FUNDS, PICK_SYMBOLS, wholePlan, type AssetClass, type Goal, type MoneyPlan, type Risk } from "@/utils/allocation";
import { formatPct, formatPrice } from "@/utils/format";

const thb = (n: number) => `฿${Math.round(n).toLocaleString("en-US")}`;
const CARD = "rounded-2xl bg-white dark:bg-[#1C1C1E]";
const SHADE_LIGHT: Record<AssetClass, string> = { globalEquity: "#18181B", thaiEquity: "#52525B", bond: "#A1A1AA", gold: "#D4D4D8", cash: "#E4E4E7" };
const SHADE_DARK: Record<AssetClass, string> = { globalEquity: "#FAFAFA", thaiEquity: "#A1A1AA", bond: "#71717A", gold: "#52525B", cash: "#3F3F46" };
const GOAL_SHORT: Record<Goal, string> = { retire: "ระยะยาว/เกษียณ", house: "เป้าหมายใหญ่", income: "รายได้ประจำ", growth: "เน้นโต" };
const RISK_SHORT: Record<Risk, string> = { low: "ต่ำ", mid: "กลาง", high: "สูง" };
const isFund = (s: StockProfile) => s.sector.startsWith("ETF");

type Tab = "overview" | "plan" | "today";

export default function PortfolioScreen() {
  const { repository, watchlist, holdings, monthlyBudget, profile, profileSet, otherAssets, isDark } = useSettings();
  const symbols = useMemo(
    () => Array.from(new Set([...holdings.map((h) => h.symbol), ...watchlist, ...CORE_FUNDS, ...PICK_SYMBOLS])),
    [holdings, watchlist],
  );
  const data = useAsync(
    async () => {
      const [stocks, news] = await Promise.all([
        repository.getStocks(symbols),
        repository.isLive ? Promise.all(symbols.slice(0, 6).map((s) => repository.getNews(s))).then((l) => l.flat()) : repository.getNews(),
      ]);
      return { stocks, news };
    },
    [repository, symbols.join(","), useLiveQuotes().updatedAt],
    REFRESH_MS,
  );
  const [tab, setTab] = useState<Tab>("overview");

  const stocks = data.data?.stocks ?? [];
  const pv = portfolioValue(holdings, stocks);
  const whole = wholePlan(profile, profileSet, holdings, stocks, otherAssets, monthlyBudget);
  const total = whole.snap.total;
  const shades = isDark ? SHADE_DARK : SHADE_LIGHT;

  return (
    <Screen bg="bg-[#F2F2F7] dark:bg-black" refreshing={data.loading && !!data.data} onRefresh={data.refresh}>
      <View className="flex-row items-end pb-3 pt-4">
        <Text className="flex-1 text-[34px] font-bold tracking-tight text-ink dark:text-white">พอร์ต</Text>
        <Pressable onPress={() => router.push("/holdings")} hitSlop={8} className="mb-1.5 rounded-full bg-zinc-200 px-4 py-1.5 dark:bg-[#2C2C2E]">
          <Text className="text-[15px] font-semibold text-ink dark:text-white">แก้ไข</Text>
        </Pressable>
      </View>

      <IosSegmented
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: "ภาพรวม" },
          { value: "plan", label: "แผนเงิน" },
          { value: "today", label: "ซื้อ/ขาย" },
        ]}
      />

      {!profileSet ? (
        <Pressable onPress={() => router.push("/profile")} className={`${CARD} mt-4 flex-row items-center p-4 active:opacity-70`}>
          <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-zinc-900 dark:bg-white">
            <Ionicons name="person" size={20} color={isDark ? "#18181B" : "#FFFFFF"} />
          </View>
          <View className="flex-1">
            <Text className="text-[15px] font-semibold text-ink dark:text-white">บอกข้อมูลการเงินของคุณ</Text>
            <Text className="mt-0.5 text-sm leading-5 text-ink-soft dark:text-zinc-400">เงินเย็น งบต่อเดือน และเป้าหมาย เพื่อให้แผนพอดีกับกำลังทรัพย์</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#A1A1AA" />
        </Pressable>
      ) : null}

      {tab === "overview" ? (
        <>
          {/* hero: total + donut */}
          <View className={`${CARD} mt-4 p-5`}>
            <Text className="text-[13px] font-medium uppercase tracking-wide text-ink-soft dark:text-zinc-400">มูลค่าการลงทุนทั้งหมด</Text>
            <Text className="mt-1 text-[34px] font-bold tracking-tight text-ink dark:text-white">{thb(total)}</Text>
            {pv.cost > 0 ? (
              <Text className={`mt-0.5 text-[15px] font-semibold ${pv.gain >= 0 ? "text-bull" : "text-bear"}`}>
                {pv.gain >= 0 ? "+" : "−"}
                {thb(Math.abs(pv.gain))} ({formatPct(pv.gainPct)}) จากหุ้นและกองทุน
              </Text>
            ) : null}
            {total > 0 ? (
              <View className="mt-5 flex-row items-center">
                <Donut parts={CLASSES.map((c) => ({ value: whole.snap.byClass[c], color: shades[c] }))} track={isDark ? "#2C2C2E" : "#F4F4F5"} />
                <View className="ml-5 flex-1">
                  {CLASSES.filter((c) => whole.snap.byClass[c] > 0 || (profileSet && whole.target[c] > 0)).map((c) => {
                    const pct = (whole.snap.byClass[c] / total) * 100;
                    return (
                      <View key={c} className="mb-2 flex-row items-center">
                        <View style={{ backgroundColor: shades[c] }} className="mr-2 h-2.5 w-2.5 rounded-full" />
                        <Text className="flex-1 text-[13px] text-ink dark:text-zinc-200" numberOfLines={1}>
                          {SHORT[c]}
                        </Text>
                        <Text className="text-[13px] font-semibold text-ink dark:text-white">{pct.toFixed(0)}%</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : (
              <Pressable onPress={() => router.push("/holdings")} className="mt-4 items-center rounded-xl bg-zinc-100 py-3 dark:bg-[#2C2C2E]">
                <Text className="text-[15px] font-semibold text-ink dark:text-white">+ ใส่หุ้น กองทุน พันธบัตร หรือเงินฝาก</Text>
              </Pressable>
            )}
          </View>

          {/* current vs target */}
          {profileSet && total > 0 ? (
            <>
              <GroupHeader title="เทียบกับเป้าหมาย" note="ตามความเสี่ยงและระยะเวลาของคุณ" />
              <View className={CARD}>
                {CLASSES.map((c, i) => {
                  const now = (whole.snap.byClass[c] / total) * 100;
                  const tgt = whole.target[c];
                  const off = now - tgt;
                  return (
                    <View key={c} className={`px-4 py-3 ${i ? "border-t border-zinc-200/70 dark:border-[#38383A]" : ""}`}>
                      <View className="flex-row items-center">
                        <Text className="flex-1 text-[15px] text-ink dark:text-white">{CLASS_META[c].label}</Text>
                        <Text className="text-[15px] font-semibold text-ink dark:text-white">{now.toFixed(0)}%</Text>
                        <Text className="ml-1 w-20 text-right text-[13px] text-ink-soft dark:text-zinc-400">เป้า {tgt.toFixed(0)}%</Text>
                      </View>
                      <View className="mt-2 h-1.5 rounded-full bg-zinc-100 dark:bg-[#2C2C2E]">
                        <View style={{ width: `${Math.min(100, now)}%`, backgroundColor: shades[c] === "#E4E4E7" ? "#A1A1AA" : shades[c] }} className="h-1.5 rounded-full" />
                        <View style={{ position: "absolute", left: `${Math.min(99, tgt)}%`, top: -3, width: 2, height: 12 }} className="rounded bg-zinc-400" />
                      </View>
                      {Math.abs(off) > 5 ? (
                        <Text className="mt-1 text-[13px] text-ink-soft dark:text-zinc-400">
                          {off > 0 ? `เกินเป้า ${off.toFixed(0)}% หยุดเติมก่อน` : `ขาดอีก ${(-off).toFixed(0)}% (~${thb((-off / 100) * total)}) เติมส่วนนี้ก่อน`}
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}

          {/* my assets by class */}
          {total > 0 ? <GroupHeader title="สินทรัพย์ของฉัน" /> : null}
          {CLASSES.map((c) => {
            const rows = [
              ...holdings
                .map((h) => ({ h, s: stocks.find((x) => x.symbol === h.symbol) }))
                .filter((x): x is { h: (typeof holdings)[number]; s: StockProfile } => !!x.s && x.h.shares > 0 && classOfSymbol(x.s.symbol, x.s.market) === c)
                .map(({ h, s }) => ({
                  key: s.symbol,
                  title: s.symbol,
                  sub: s.nameTh,
                  value: toTHB(s.price * h.shares, s),
                  gain: h.avgCost ? ((s.price - h.avgCost) / h.avgCost) * 100 : undefined,
                  onPress: () => router.push(`/stock/${s.symbol}`),
                })),
              ...otherAssets.filter((o) => o.cls === c).map((o) => ({ key: o.id, title: o.name, sub: CLASS_META[o.cls].label, value: o.amount, gain: undefined, onPress: undefined })),
            ];
            if (!rows.length) return null;
            return (
              <View key={c} className={`${CARD} mb-3`}>
                <View className="flex-row items-center px-4 pb-1 pt-3">
                  <View style={{ backgroundColor: shades[c] }} className="mr-2 h-2.5 w-2.5 rounded-full" />
                  <Text className="flex-1 text-[13px] font-semibold uppercase tracking-wide text-ink-soft dark:text-zinc-400">{CLASS_META[c].label}</Text>
                  <Text className="text-[13px] font-semibold text-ink-soft dark:text-zinc-400">{thb(whole.snap.byClass[c])}</Text>
                </View>
                {rows.map((r, i) => (
                  <Pressable key={r.key} onPress={r.onPress} disabled={!r.onPress} className={`flex-row items-center px-4 py-3 ${i ? "border-t border-zinc-200/70 dark:border-[#38383A]" : ""}`}>
                    <View className="flex-1 pr-2">
                      <Text className="text-[15px] font-semibold text-ink dark:text-white" numberOfLines={1}>
                        {r.title}
                      </Text>
                      <Text className="text-[13px] text-ink-soft dark:text-zinc-400" numberOfLines={1}>
                        {r.sub}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-[15px] text-ink dark:text-white">{thb(r.value)}</Text>
                      {r.gain !== undefined ? <Text className={`text-[13px] font-semibold ${r.gain >= 0 ? "text-bull" : "text-bear"}`}>{formatPct(r.gain)}</Text> : null}
                    </View>
                    {r.onPress ? <Ionicons name="chevron-forward" size={16} color="#C7C7CC" style={{ marginLeft: 6 }} /> : null}
                  </Pressable>
                ))}
              </View>
            );
          })}
        </>
      ) : null}

      {tab === "plan" ? (
        profileSet ? (
          <PlanTab money={whole.money} notes={whole.notes} />
        ) : (
          <Text className="mt-6 text-center text-[15px] leading-6 text-ink-soft dark:text-zinc-400">ใส่ข้อมูลการเงินก่อน แล้วแผนแบ่งเงินจะขึ้นที่นี่</Text>
        )
      ) : null}

      {tab === "today" ? (
        data.data ? (
          <TodayTab totalTHB={total} stocks={stocks} news={data.data.news} equityBudget={whole.equityBudget} money={profileSet ? whole.money : undefined} />
        ) : (
          <ActivityIndicator className="my-10" />
        )
      ) : null}

      <Text className="mt-8 text-xs leading-5 text-ink-soft dark:text-zinc-500">
        แผนนี้คำนวณจากกฎที่เปิดให้ดูทุกข้อ เพื่อช่วยฝึกคิด ไม่ใช่คำแนะนำการลงทุน · ข้อมูลและการวิเคราะห์จัดทำขึ้นเพื่อการศึกษาและทำความเข้าใจกลไกตลาดเท่านั้น
        ไม่ใช่คำแนะนำในการซื้อขายหลักทรัพย์ · {repository.isLive ? "" : "ราคาจำลอง · "}1 USD = {USD_THB} บาท (โดยประมาณ)
        {data.updatedAt ? ` · อัปเดต ${new Date(data.updatedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} น.` : ""}
      </Text>
    </Screen>
  );

  function PlanTab({ money, notes }: { money: MoneyPlan; notes: string[] }) {
    const monthlyTotal = CLASSES.reduce((s, c) => s + money.monthly[c], 0);
    const lumpTotal = CLASSES.reduce((s, c) => s + money.lump[c], 0);
    return (
      <>
        <GroupHeader title="ข้อมูลของคุณ" />
        <Pressable onPress={() => router.push("/profile")} className={`${CARD} flex-row items-center px-4 py-3 active:opacity-70`}>
          <Text className="flex-1 text-[15px] leading-6 text-ink dark:text-white">
            เงินเย็น {thb(profile.spareCash)} · {thb(profile.monthlyInvest)}/เดือน{"\n"}
            <Text className="text-[13px] text-ink-soft dark:text-zinc-400">
              {GOAL_SHORT[profile.goal]} · {profile.years} ปี · รับความเสี่ยง{RISK_SHORT[profile.risk]}
            </Text>
          </Text>
          <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
        </Pressable>

        <GroupHeader title="ทำตามลำดับนี้" />
        <View className={CARD}>
          {money.steps.map((s, i) => (
            <View key={i} className={`flex-row px-4 py-3 ${i ? "border-t border-zinc-200/70 dark:border-[#38383A]" : ""}`}>
              <View className="mr-3 mt-0.5 h-6 w-6 items-center justify-center rounded-full bg-zinc-900 dark:bg-white">
                <Text className="text-xs font-bold text-white dark:text-zinc-900">{i + 1}</Text>
              </View>
              <Text className="flex-1 text-[15px] leading-6 text-ink dark:text-zinc-200">{s}</Text>
            </View>
          ))}
        </View>
        {notes.length ? <Text className="mx-4 mt-2 text-[13px] leading-5 text-ink-soft dark:text-zinc-500">{notes.join(" · ")}</Text> : null}

        {monthlyTotal > 0 && data.data ? (
          <SplitCard title="เงินลงทุนเดือนนี้" total={monthlyTotal} parts={money.monthly} recs={recommend(profile, money, stocks, data.data.news, holdings)} />
        ) : null}
        {lumpTotal > 0 && data.data ? (
          <SplitCard
            title="เงินเย็น"
            total={lumpTotal}
            parts={money.lump}
            lumpMonths={money.lumpMonths}
            recs={recommend(profile, { ...money, monthly: money.lump }, stocks, data.data.news, holdings)}
          />
        ) : null}
      </>
    );
  }

  function SplitCard({ title, total: sum, parts, lumpMonths, recs }: { title: string; total: number; parts: Record<AssetClass, number>; lumpMonths?: number; recs: ClassRec[] }) {
    return (
      <>
        <GroupHeader title={`${title} ${thb(sum)}`} note="วันนี้ควรซื้อไหม ซื้อตัวไหนกี่% คิดจากสถิติและเป้าหมายของคุณ · แตะเพื่อดูกราฟ" />
        <View className={CARD}>
          {CLASSES.filter((c) => parts[c] > 0).map((c, i) => {
            const stock = c === "thaiEquity" || c === "globalEquity";
            return (
              <View key={c} className={`px-4 py-3 ${i ? "border-t border-zinc-200/70 dark:border-[#38383A]" : ""}`}>
                <View className="flex-row items-center">
                  <View style={{ backgroundColor: shades[c] }} className="mr-2 h-2.5 w-2.5 rounded-full" />
                  <Text className="flex-1 text-[15px] font-semibold text-ink dark:text-white">{CLASS_META[c].label}</Text>
                  <Text className="text-[15px] font-semibold text-ink dark:text-white">{thb(parts[c])}</Text>
                </View>
                {lumpMonths && stock ? (
                  <Text className="ml-4 mt-0.5 text-[13px] text-ink-soft dark:text-zinc-400">ทยอยเดือนละ ~{thb(parts[c] / lumpMonths)} นาน {lumpMonths} เดือน</Text>
                ) : null}
                {(() => {
                  const rec = recs.find((x) => x.cls === c);
                  if (!rec) return null;
                  return (
                    <View className="ml-4 mt-2">
                      <Text className={`mb-2 text-[13px] font-semibold ${rec.verdict === "none" ? "text-ink-soft" : "text-ink dark:text-white"}`}>
                        {rec.verdict === "half" ? "◐ " : rec.verdict === "buy" ? "● " : "○ "}
                        {rec.verdictText}
                      </Text>
                      {rec.picks.map((f) => (
                        <Pressable
                          key={f.key}
                          disabled={!f.symbol}
                          onPress={() => f.symbol && router.push(`/stock/${f.symbol}`)}
                          className="mb-2.5"
                        >
                          <View className="flex-row items-center">
                            <Text className="w-12 text-[15px] font-bold text-ink dark:text-white">{f.pct}%</Text>
                            <Text className="flex-1 text-[14px] font-semibold text-ink dark:text-zinc-100" numberOfLines={1}>
                              {f.label}
                            </Text>
                            <Text className="text-[13px] text-ink-soft dark:text-zinc-400">{thb(lumpMonths && stock ? (parts[c] * f.pct) / 100 : f.amountTHB)}</Text>
                            {f.symbol ? <Ionicons name="chevron-forward" size={13} color="#C7C7CC" style={{ marginLeft: 4 }} /> : null}
                          </View>
                          <View className="ml-12 mt-1 h-1 rounded-full bg-zinc-100 dark:bg-[#2C2C2E]">
                            <View style={{ width: `${f.pct}%` }} className="h-1 rounded-full bg-zinc-500" />
                          </View>
                          <Text className="ml-12 mt-1 text-[12px] leading-[18px] text-ink-soft dark:text-zinc-400">{f.why}</Text>
                        </Pressable>
                      ))}
                    </View>
                  );
                })()}
              </View>
            );
          })}
        </View>
      </>
    );
  }
}

const SHORT: Record<AssetClass, string> = { cash: "เงินฝาก", bond: "ตราสารหนี้", thaiEquity: "หุ้นไทย", globalEquity: "หุ้นต่างประเทศ", gold: "ทองคำ" };

function TodayTab({ stocks, news, equityBudget, money, totalTHB }: { totalTHB: number; stocks: StockProfile[]; news: Parameters<typeof buildPlan>[1]; equityBudget: number; money?: MoneyPlan }) {
  const { holdings, profile } = useSettings();
  const single = stocks.filter((s) => !isFund(s));
  const plan = buildPlan(single, news, holdings, equityBudget, totalTHB);
  const buys = plan.filter((p) => p.action === "buy");
  const trims = plan.filter((p) => p.action === "trim");

  // funds: steady monthly buying (DCA) of the part of the plan each fund belongs to
  const funds: Advice[] = CORE_FUNDS.map((sym) => stocks.find((s) => s.symbol === sym))
    .filter((s): s is StockProfile => !!s)
    .map((s) => {
      const cls = classOfSymbol(s.symbol, s.market) as AssetClass;
      const a = adviseStock(s, news, totalTHB ? ((toTHB(s.price * (holdings.find((h) => h.symbol === s.symbol)?.shares ?? 0), s)) / totalTHB) * 100 : 0, holdings.find((h) => h.symbol === s.symbol));
      const sameClass = CORE_FUNDS.filter((x) => {
        const st = stocks.find((y) => y.symbol === x);
        return st && classOfSymbol(st.symbol, st.market) === cls;
      }).length;
      const budget = money ? money.monthly[cls] / Math.max(1, sameClass) : 0;
      const action = a.action === "trim" ? "trim" : budget > 0 && a.action !== "skip" ? "buy" : a.action === "skip" ? "wait" : a.action;
      return {
        ...a,
        action,
        headline:
          action === "buy"
            ? "กองทุนเหมาะซื้อสม่ำเสมอทุกเดือน (DCA) ไม่ต้องจับจังหวะมาก"
            : action === "wait"
              ? money
                ? "เดือนนี้แผนยังไม่จัดเงินให้ส่วนนี้ ถือไว้ได้"
                : "ใส่ข้อมูลการเงินเพื่อให้แอปคำนวณงบส่วนนี้"
              : a.headline,
        suggestTHB: action === "buy" ? Math.round(budget / 100) * 100 : undefined,
      };
    });

  return (
    <>
      {money ? <MonthPlanCard recs={recommend(profile, money, stocks, news, holdings)} stocks={stocks} /> : null}
      <View className={`${CARD} mt-4 p-4`}>
        <Text className="text-[15px] leading-6 text-ink dark:text-zinc-200">
          {trims.length ? `ควรขายบางส่วน ${trims.length} ตัว · ` : ""}
          {equityBudget <= 0
            ? "เดือนนี้แผนยังไม่จัดเงินไปที่หุ้นรายตัว"
            : buys.length
              ? `หุ้นที่ทยอยซื้อได้ ${buys.length} ตัว รวม ~${thb(buys.reduce((s, b) => s + (b.suggestTHB ?? 0), 0))}`
              : "วันนี้ยังไม่มีหุ้นเข้าเงื่อนไขซื้อ เก็บงบไว้ก่อนได้"}
        </Text>
        <Text className="mt-1 text-[13px] text-ink-soft dark:text-zinc-400">งบหุ้น {thb(equityBudget)}/เดือน แบ่งซื้อสัปดาห์ละ {thb(equityBudget / 4)}</Text>
      </View>

      <GroupHeader title="กองทุน / ETF" note="ฐานหลักของพอร์ต ซื้อทุกเดือนตามแผน" />
      <View className={CARD}>
        {funds.map((a, i) => (
          <AdviceRow key={a.stock.symbol} advice={a} first={i === 0} />
        ))}
      </View>

      <GroupHeader title="หุ้นรายตัว" note="จากหุ้นที่ถือและที่ติดตาม · แตะเพื่อดูเหตุผล" />
      <View className={CARD}>
        {plan.map((a, i) => (
          <AdviceRow key={a.stock.symbol} advice={a} first={i === 0} />
        ))}
      </View>
    </>
  );
}

function AdviceRow({ advice: a, first }: { advice: Advice; first: boolean }) {
  const [open, setOpen] = useState(false);
  const badge =
    a.action === "buy"
      ? "bg-zinc-900 dark:bg-white"
      : a.action === "trim"
        ? "bg-bear-soft dark:bg-bear-dark/60"
        : a.action === "wait"
          ? "border border-zinc-300 dark:border-zinc-600"
          : "bg-zinc-100 dark:bg-[#2C2C2E]";
  const badgeText = a.action === "buy" ? "text-white dark:text-zinc-900" : a.action === "trim" ? "text-bear dark:text-red-300" : "text-ink dark:text-zinc-200";
  const p = (v: number) => formatPrice(v, a.stock.currency);
  return (
    <Pressable onPress={() => setOpen((v) => !v)} className={`px-4 py-3.5 ${first ? "" : "border-t border-zinc-200/70 dark:border-[#38383A]"}`}>
      <View className="flex-row items-center">
        <View className="flex-1">
          <View className="flex-row items-center">
            <Text className="text-[17px] font-semibold text-ink dark:text-white">{a.stock.symbol}</Text>
            <Text className={`ml-2 text-[13px] font-semibold ${a.stock.changes["1D"] >= 0 ? "text-bull" : "text-bear"}`}>{formatPct(a.stock.changes["1D"])}</Text>
          </View>
          <Text className="text-[13px] text-ink-soft dark:text-zinc-400" numberOfLines={1}>
            {p(a.stock.price)} · {a.stock.nameTh}
          </Text>
        </View>
        <View className={`rounded-full px-3 py-1.5 ${badge}`}>
          <Text className={`text-[13px] font-semibold ${badgeText}`}>{ACTION_LABEL[a.action]}</Text>
        </View>
      </View>
      <Text className="mt-1.5 text-[15px] leading-6 text-ink dark:text-zinc-200">
        {a.headline}
        {a.suggestTHB ? ` · รอบนี้ ~${thb(a.suggestTHB)}` : ""}
      </Text>
      <View className="mt-2 flex-row rounded-xl bg-zinc-100 px-3 py-2 dark:bg-[#2C2C2E]">
        <Zone label="ซื้อเมื่อ ≤" value={p(a.buyBelow)} />
        <Zone label="ขายบางส่วน ≥" value={p(a.sellAbove)} />
        <Zone label="ทบทวนถ้า <" value={p(a.reviewBelow)} />
      </View>
      {open ? (
        <View className="mt-2">
          {a.reasons.map((r, i) => (
            <Text key={i} className="mb-1 text-[13px] leading-5 text-ink-soft dark:text-zinc-400">
              • {r}
            </Text>
          ))}
          <Pressable onPress={() => router.push(`/stock/${a.stock.symbol}`)} className="mt-1 flex-row items-center">
            <Text className="text-[13px] font-semibold text-ink dark:text-white">ดูกราฟและข่าว</Text>
            <Ionicons name="chevron-forward" size={13} color="#71717A" />
          </Pressable>
        </View>
      ) : null}
    </Pressable>
  );
}

function Zone({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1">
      <Text className="text-[11px] text-ink-soft dark:text-zinc-400">{label}</Text>
      <Text className="text-[13px] font-semibold text-ink dark:text-white">{value}</Text>
    </View>
  );
}

function GroupHeader({ title, note }: { title: string; note?: string }) {
  return (
    <View className="mx-4 mb-1.5 mt-6">
      <Text className="text-[13px] font-semibold uppercase tracking-wide text-ink-soft dark:text-zinc-400">{title}</Text>
      {note ? <Text className="text-[12px] text-ink-soft/80 dark:text-zinc-500">{note}</Text> : null}
    </View>
  );
}

function IosSegmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View className="flex-row rounded-[10px] bg-zinc-200/80 p-0.5 dark:bg-[#2C2C2E]">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            className={`flex-1 items-center rounded-lg py-1.5 ${on ? "bg-white shadow-sm dark:bg-[#636366]" : ""}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
          >
            <Text className={`text-[13px] ${on ? "font-semibold text-ink dark:text-white" : "text-ink dark:text-zinc-300"}`}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Donut({ parts, track }: { parts: { value: number; color: string }[]; track: string }) {
  const size = 132;
  const stroke = 18;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const sum = parts.reduce((s, p) => s + p.value, 0) || 1;
  let offset = 0;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
      {parts.map((p, i) => {
        if (p.value <= 0) return null;
        const len = (p.value / sum) * circ;
        const gap = parts.filter((x) => x.value > 0).length > 1 ? 2 : 0;
        const el = (
          <Circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={p.color}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${Math.max(0, len - gap)} ${circ}`}
            strokeDashoffset={-offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        );
        offset += len;
        return el;
      })}
    </Svg>
  );
}
