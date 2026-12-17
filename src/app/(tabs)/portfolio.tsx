import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { Screen } from "@/components/Screen";
import { SectionTitle } from "@/components/ui";
import { REFRESH_MS, useAsync } from "@/context/useAsync";
import { useSettings } from "@/context/SettingsContext";
import { ALL_STOCKS, findMockStock } from "@/data/stocks";
import { THAI_BONDS } from "@/data/universe";
import { ACTION_LABEL, USD_THB, buildPlan, portfolioValue, type Advice } from "@/utils/advisor";
import { formatPct, formatPrice } from "@/utils/format";
import { CLASSES, CLASS_META, EXAMPLES, wholePlan, type AssetClass, type Goal, type MoneyPlan, type Risk } from "@/utils/allocation";

const thb = (n: number) => `฿${Math.round(n).toLocaleString("en-US")}`;

export default function PortfolioScreen() {
  const { repository, watchlist, holdings, monthlyBudget, profile, profileSet, otherAssets } = useSettings();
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
  const whole = wholePlan(profile, profileSet, holdings, stocks, otherAssets, monthlyBudget);
  const plan = data.data ? buildPlan(stocks, data.data.news, holdings, whole.equityBudget) : [];
  const buys = plan.filter((p) => p.action === "buy");
  const total = whole.snap.total;

  return (
    <Screen refreshing={data.loading && !!data.data} onRefresh={data.refresh}>
      <View className="flex-row items-end pb-1 pt-4">
        <Text className="flex-1 text-[28px] font-bold text-ink dark:text-white">พอร์ต</Text>
        <Pressable onPress={() => setEditing((v) => !v)} hitSlop={8}>
          <Text className="text-[15px] font-semibold text-ink dark:text-white">{editing ? "เสร็จ" : "แก้ไขพอร์ต"}</Text>
        </Pressable>
      </View>

      {/* profile */}
      {profileSet ? (
        <Pressable onPress={() => router.push("/profile")} className="mt-1 flex-row items-center">
          <Text className="flex-1 text-sm leading-6 text-ink-soft dark:text-zinc-400">
            เงินเย็น {thb(profile.spareCash)} · ลงทุน {thb(profile.monthlyInvest)}/เดือน · {GOAL_SHORT[profile.goal]} · {profile.years} ปี · เสี่ยง
            {RISK_SHORT[profile.risk]}
          </Text>
          <Text className="ml-2 self-start text-sm font-semibold leading-6 text-ink dark:text-white">แก้ไข</Text>
        </Pressable>
      ) : (
        <Pressable onPress={() => router.push("/profile")} className="mt-3 rounded-2xl bg-zinc-900 p-4 active:opacity-80 dark:bg-white">
          <Text className="text-base font-bold text-white dark:text-zinc-900">เริ่มจากบอกข้อมูลการเงินของคุณ</Text>
          <Text className="mt-1 text-sm leading-6 text-zinc-300 dark:text-zinc-600">
            เงินเย็นเท่าไหร่ ลงทุนได้เดือนละเท่าไหร่ เป้าหมายคืออะไร แล้วแอปจะจัดแผนแบ่งเงินให้พอดีกับกำลังทรัพย์ (ใช้เวลา 1 นาที)
          </Text>
        </Pressable>
      )}

      {/* value */}
      <Text className="mt-5 text-sm text-ink-soft dark:text-zinc-400">มูลค่าการลงทุนทั้งหมด</Text>
      <Text className="text-4xl font-bold text-ink dark:text-white">{thb(total)}</Text>
      {pv.cost > 0 ? (
        <Text className={`mt-1 text-[15px] font-semibold ${pv.gain >= 0 ? "text-bull" : "text-bear"}`}>
          หุ้น {pv.gain >= 0 ? "+" : "−"}
          {thb(Math.abs(pv.gain))} ({formatPct(pv.gainPct)}) จากต้นทุน
        </Text>
      ) : total === 0 ? (
        <Text className="mt-1 text-sm text-ink-soft dark:text-zinc-400">กด “แก้ไขพอร์ต” เพื่อใส่หุ้น ตราสารหนี้ ทอง หรือเงินฝากที่มีอยู่</Text>
      ) : null}

      {/* allocation vs target */}
      <SectionTitle title="สัดส่วนทั้งพอร์ต" subtitle={profileSet ? "แถบ = ตอนนี้ · ขีดตั้ง = เป้าหมายของคุณ" : "ใส่ข้อมูลการเงินเพื่อดูสัดส่วนเป้าหมาย"} />
      {CLASSES.map((c) => {
        const now = total > 0 ? (whole.snap.byClass[c] / total) * 100 : 0;
        const tgt = whole.target[c];
        const off = profileSet && total > 0 ? now - tgt : 0;
        return (
          <View key={c} className="mb-3">
            <View className="mb-1 flex-row">
              <Text className="flex-1 text-sm font-semibold text-ink dark:text-white">{CLASS_META[c].label}</Text>
              <Text className="text-sm text-ink-soft dark:text-zinc-400">
                {now.toFixed(0)}%{profileSet ? ` / เป้า ${tgt.toFixed(0)}%` : ""}
                {Math.abs(off) > 5 ? (off > 0 ? " ⚠︎ เกิน" : " · ขาด") : ""}
              </Text>
            </View>
            <View className="h-2 overflow-visible rounded-full bg-zinc-100 dark:bg-night-card">
              <View style={{ width: `${Math.min(100, now)}%` }} className="h-2 rounded-full bg-zinc-800 dark:bg-zinc-200" />
              {profileSet ? (
                <View style={{ position: "absolute", left: `${Math.min(99, tgt)}%`, top: -3, width: 2, height: 14 }} className="bg-zinc-400 dark:bg-zinc-500" />
              ) : null}
            </View>
          </View>
        );
      })}
      {profileSet && whole.notes.length ? (
        <Text className="mt-1 text-xs leading-5 text-ink-soft dark:text-zinc-500">ทำไมเป้าเป็นแบบนี้: {whole.notes.join(" · ")}</Text>
      ) : null}

      {editing ? <Editor /> : null}

      {/* money plan */}
      {profileSet ? <MoneyPlanView money={whole.money} /> : null}

      {/* stocks today */}
      <SectionTitle
        title="หุ้น: วันนี้ควรทำอะไร"
        subtitle={
          profileSet
            ? `งบหุ้นตามแผน ${thb(whole.equityBudget)}/เดือน → แบ่งซื้อสัปดาห์ละ ${thb(whole.equityBudget / 4)}`
            : `งบลงทุน ${thb(monthlyBudget)}/เดือน → แบ่งซื้อสัปดาห์ละ ${thb(monthlyBudget / 4)}`
        }
      />
      {data.loading && !data.data ? <ActivityIndicator className="my-6" /> : null}
      {data.data ? (
        <Text className="mb-2 text-[15px] leading-6 text-ink dark:text-zinc-200">
          {whole.equityBudget <= 0
            ? "เดือนนี้แผนยังไม่จัดเงินไปที่หุ้น (เติมเงินสำรองหรือส่วนอื่นก่อน) ดูได้ว่าแต่ละตัวอยู่ในสถานะไหน"
            : buys.length
              ? `วันนี้มี ${buys.length} ตัวที่ทยอยซื้อได้ รวมประมาณ ${thb(buys.reduce((s, b) => s + (b.suggestTHB ?? 0), 0))} ที่เหลือถือไว้หรือรอจังหวะ`
              : "วันนี้ยังไม่มีตัวไหนเข้าเงื่อนไขทยอยซื้อ เก็บงบไว้ก่อนก็เป็นการตัดสินใจที่ดี"}
        </Text>
      ) : null}
      {plan.map((a, i) => (
        <AdviceRow key={a.stock.symbol} advice={a} last={i === plan.length - 1} />
      ))}

      <Text className="mt-6 text-xs leading-5 text-ink-soft dark:text-zinc-500">
        แผนนี้คำนวณจากกฎที่เปิดให้ดูทุกข้อ (เงินสำรอง 6 เดือน, สัดส่วนตามความเสี่ยงและระยะเวลา, ข่าว 7 วัน, ราคาเทียบแนวรับ-แนวต้าน, ไม่ไล่ราคา,
        P/E และไม่ถือหุ้นตัวเดียวเกิน 35%) เพื่อช่วยฝึกคิด ไม่ใช่คำแนะนำการลงทุน ผลลัพธ์จริงอาจต่างได้ · ข้อมูลและการวิเคราะห์จัดทำขึ้นเพื่อการศึกษาและทำความเข้าใจกลไกตลาดเท่านั้น
        ไม่ใช่คำแนะนำในการซื้อขายหลักทรัพย์ · {repository.isLive ? "" : "ตอนนี้ใช้ราคาจำลอง · "}ค่าเงิน 1 USD = {USD_THB} บาท (โดยประมาณ)
        {data.updatedAt ? ` · อัปเดต ${new Date(data.updatedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} น.` : ""}
      </Text>
    </Screen>
  );
}

const GOAL_SHORT: Record<Goal, string> = { retire: "ระยะยาว/เกษียณ", house: "เป้าหมายใหญ่", income: "รายได้ประจำ", growth: "เน้นโต" };
const RISK_SHORT: Record<Risk, string> = { low: "ต่ำ", mid: "กลาง", high: "สูง" };

function MoneyPlanView({ money }: { money: MoneyPlan }) {
  const monthlyTotal = CLASSES.reduce((s, c) => s + money.monthly[c], 0);
  const lumpTotal = CLASSES.reduce((s, c) => s + money.lump[c], 0);
  return (
    <>
      <SectionTitle title="แผนแบ่งเงินของคุณ" subtitle="ทำตามลำดับจากบนลงล่าง" />
      {money.steps.map((s, i) => (
        <View key={i} className="mb-2 flex-row">
          <Text className="w-6 text-[15px] font-bold text-ink dark:text-white">{i + 1}.</Text>
          <Text className="flex-1 text-[15px] leading-6 text-ink dark:text-zinc-200">{s}</Text>
        </View>
      ))}
      {monthlyTotal > 0 ? <Split title={`เงินลงทุนเดือนนี้ ${thb(monthlyTotal)}`} parts={money.monthly} /> : null}
      {lumpTotal > 0 ? <Split title={`เงินเย็น ${thb(lumpTotal)}`} parts={money.lump} lumpMonths={money.lumpMonths} /> : null}
    </>
  );
}

function Split({ title, parts, lumpMonths }: { title: string; parts: Record<AssetClass, number>; lumpMonths?: number }) {
  const [open, setOpen] = useState<AssetClass | null>(null);
  return (
    <View className="mt-4 rounded-2xl bg-zinc-50 p-4 dark:bg-night-card">
      <Text className="mb-2 text-[15px] font-bold text-ink dark:text-white">{title}</Text>
      {CLASSES.filter((c) => parts[c] > 0).map((c) => {
        const stock = c === "thaiEquity" || c === "globalEquity";
        return (
          <Pressable key={c} onPress={() => setOpen(open === c ? null : c)} className="py-1.5">
            <View className="flex-row items-center">
              <Text className="flex-1 text-[15px] text-ink dark:text-zinc-200">{CLASS_META[c].label}</Text>
              <Text className="text-[15px] font-semibold text-ink dark:text-white">{thb(parts[c])}</Text>
              <Ionicons name={open === c ? "chevron-up" : "chevron-down"} size={14} color="#A1A1AA" style={{ marginLeft: 6 }} />
            </View>
            {lumpMonths && stock ? (
              <Text className="text-xs text-ink-soft dark:text-zinc-500">ทยอยเดือนละ ~{thb(parts[c] / lumpMonths)} นาน {lumpMonths} เดือน</Text>
            ) : null}
            {open === c ? (
              <View className="mt-1">
                <Text className="text-xs leading-5 text-ink-soft dark:text-zinc-400">{CLASS_META[c].hint}</Text>
                <Text className="text-xs leading-5 text-ink-soft dark:text-zinc-400">ตัวอย่าง: {EXAMPLES[c].join(" · ")}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
      <Text className="mt-2 text-xs text-ink-soft dark:text-zinc-500">แตะแต่ละแถวเพื่อดูว่าคืออะไรและมีตัวอย่างอะไรบ้าง (ตัวเลขดอกเบี้ยเป็นค่าประมาณ)</Text>
    </View>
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
    <View className="mt-6 rounded-2xl bg-zinc-50 p-4 dark:bg-night-card">
      {profileSet ? null : (
        <>
          <Text className="mb-1 text-sm font-semibold text-ink dark:text-white">งบลงทุนหุ้นต่อเดือน (บาท)</Text>
          <TextInput
            value={budget}
            onChangeText={setBudget}
            onEndEditing={() => update({ monthlyBudget: Math.max(0, Number(budget.replace(/,/g, "")) || 0) })}
            onBlur={() => update({ monthlyBudget: Math.max(0, Number(budget.replace(/,/g, "")) || 0) })}
            keyboardType="number-pad"
            className="mb-4 rounded-xl bg-white px-4 py-3 text-base text-ink dark:bg-night dark:text-white"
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
        className="mt-1 rounded-xl bg-white px-3 py-2.5 text-base text-ink dark:bg-night dark:text-white"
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
        <View key={o.id} className="mb-2 flex-row items-center rounded-xl bg-white px-3 py-2.5 dark:bg-night">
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
            className={`mb-2 mr-2 rounded-full px-3 py-1.5 ${cls === c ? "bg-zinc-900 dark:bg-white" : "bg-white dark:bg-night"}`}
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
          className="mr-2 flex-[3] rounded-xl bg-white px-3 py-2.5 text-base text-ink dark:bg-night dark:text-white"
        />
        <TextInput
          value={amount}
          onChangeText={setAmount}
          placeholder="฿"
          placeholderTextColor="#A1A1AA"
          keyboardType="number-pad"
          className="mr-2 flex-[2] rounded-xl bg-white px-3 py-2.5 text-base text-ink dark:bg-night dark:text-white"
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
