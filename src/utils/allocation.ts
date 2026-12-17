import type { StockProfile } from "@/types";
import { classOfSymbol } from "@/data/universe";
import { toTHB, type Holding } from "./advisor";

export type AssetClass = "cash" | "bond" | "thaiEquity" | "globalEquity" | "gold";
export type Goal = "retire" | "house" | "income" | "growth";
export type Risk = "low" | "mid" | "high";

export interface InvestorProfile {
  /** money that will not be needed for years ("เงินเย็น"), available to invest now */
  spareCash: number;
  monthlyInvest: number;
  monthlyExpense: number;
  /** savings already set aside for emergencies */
  emergencyFund: number;
  goal: Goal;
  years: number;
  risk: Risk;
}

export interface OtherAsset {
  id: string;
  cls: Exclude<AssetClass, "thaiEquity" | "globalEquity"> | "thaiEquity" | "globalEquity";
  name: string;
  amount: number; // THB
}

export const CLASS_META: Record<AssetClass, { label: string; hint: string }> = {
  cash: { label: "เงินฝาก / เงินสำรอง", hint: "ใช้ได้ทันที ไม่ผันผวน แต่ผลตอบแทนต่ำ" },
  bond: { label: "ตราสารหนี้", hint: "พันธบัตรรัฐบาล หุ้นกู้ กองทุนตราสารหนี้ ผันผวนต่ำ ได้ดอกเบี้ยสม่ำเสมอ" },
  thaiEquity: { label: "หุ้นไทย", hint: "หุ้นหรือกองทุนหุ้นไทย ผันผวนสูง เติบโตระยะยาว" },
  globalEquity: { label: "หุ้นต่างประเทศ", hint: "หุ้นหรือกองทุนหุ้นต่างประเทศ กระจายความเสี่ยงนอกไทย" },
  gold: { label: "ทองคำ", hint: "กันความเสี่ยงยามวิกฤต ไม่มีดอกเบี้ย" },
};

export const GOAL_LABEL: Record<Goal, string> = {
  retire: "เก็บเงินเกษียณ / ระยะยาว",
  house: "เป้าหมายใหญ่ เช่น ซื้อบ้าน รถ เรียนต่อ",
  income: "อยากได้รายได้ประจำ (ปันผล ดอกเบี้ย)",
  growth: "อยากให้เงินโตเร็ว รับความผันผวนได้",
};

export const RISK_LABEL: Record<Risk, string> = {
  low: "ต่ำ: ถ้าพอร์ตลด 10% จะนอนไม่หลับ",
  mid: "กลาง: ลด 20% ยังทนได้ถ้ารู้ว่าเพราะอะไร",
  high: "สูง: ลด 30% ก็ไม่ขาย และอาจซื้อเพิ่ม",
};

export const DEFAULT_PROFILE: InvestorProfile = {
  spareCash: 0,
  monthlyInvest: 10000,
  monthlyExpense: 20000,
  emergencyFund: 0,
  goal: "retire",
  years: 10,
  risk: "mid",
};

const BASE: Record<Risk, Record<AssetClass, number>> = {
  low: { cash: 10, bond: 55, thaiEquity: 10, globalEquity: 15, gold: 10 },
  mid: { cash: 5, bond: 35, thaiEquity: 20, globalEquity: 30, gold: 10 },
  high: { cash: 5, bond: 15, thaiEquity: 25, globalEquity: 45, gold: 10 },
};

/**
 * Target mix for the invested money. Classic rules of thumb:
 * short horizon → less stock; income goal → more bonds; growth goal → more stock.
 */
export function targetAllocation(p: InvestorProfile): { target: Record<AssetClass, number>; notes: string[] } {
  const t = { ...BASE[p.risk] };
  const notes: string[] = [`เริ่มจากสัดส่วนสำหรับคนรับความเสี่ยง${p.risk === "low" ? "ต่ำ" : p.risk === "mid" ? "ปานกลาง" : "สูง"}`];
  const shift = (from: AssetClass[], to: AssetClass, pts: number) => {
    let left = pts;
    for (const f of from) {
      const take = Math.min(t[f], left / from.length + (left % from.length));
      t[f] -= take;
      t[to] += take;
      left -= take;
    }
  };
  if (p.years < 3) {
    shift(["thaiEquity", "globalEquity"], "bond", 20);
    notes.push("ใช้เงินภายใน 3 ปี จึงลดหุ้นลง เพราะหุ้นอาจยังไม่ฟื้นทันตอนต้องใช้เงิน");
  } else if (p.years >= 10 && p.risk !== "low") {
    shift(["bond"], "globalEquity", 5);
    notes.push("ลงทุนได้นาน 10 ปีขึ้นไป จึงเพิ่มหุ้นได้อีกเล็กน้อย");
  }
  if (p.goal === "income") {
    shift(["globalEquity"], "bond", 10);
    notes.push("เน้นรายได้ประจำ จึงเพิ่มตราสารหนี้ (ดอกเบี้ย) และเน้นหุ้นปันผล");
  } else if (p.goal === "growth" && p.risk !== "low") {
    shift(["bond"], "globalEquity", 5);
    notes.push("เน้นการเติบโต จึงเพิ่มหุ้นต่างประเทศ");
  } else if (p.goal === "house") {
    notes.push("เป้าหมายมีวันใช้เงินชัดเจน ใกล้ถึงวันนั้นควรย้ายเงินไปตราสารหนี้/เงินฝากมากขึ้น");
  }
  return { target: t, notes };
}

export interface Snapshot {
  total: number;
  byClass: Record<AssetClass, number>;
}

export function snapshot(holdings: Holding[], stocks: StockProfile[], others: OtherAsset[]): Snapshot {
  const byClass: Record<AssetClass, number> = { cash: 0, bond: 0, thaiEquity: 0, globalEquity: 0, gold: 0 };
  for (const h of holdings) {
    const s = stocks.find((x) => x.symbol === h.symbol);
    if (!s || h.shares <= 0) continue;
    byClass[classOfSymbol(s.symbol, s.market)] += toTHB(s.price * h.shares, s);
  }
  for (const o of others) byClass[o.cls] += Math.max(0, o.amount);
  const total = Object.values(byClass).reduce((a, b) => a + b, 0);
  return { total, byClass };
}

export interface MoneyPlan {
  emergencyNeed: number;
  steps: string[];
  /** how this month's money should be split, THB */
  monthly: Record<AssetClass, number>;
  /** how to put the spare cash to work, THB */
  lump: Record<AssetClass, number>;
  /** months to spread the stock part of the spare cash over */
  lumpMonths: number;
  equityMonthly: number;
}

const ORDER: AssetClass[] = ["cash", "bond", "thaiEquity", "globalEquity", "gold"];

/** Fill the classes that are furthest below target first, with the money you add. */
function fillGaps(current: Record<AssetClass, number>, target: Record<AssetClass, number>, add: number): Record<AssetClass, number> {
  const out: Record<AssetClass, number> = { cash: 0, bond: 0, thaiEquity: 0, globalEquity: 0, gold: 0 };
  if (add <= 0) return out;
  const total = ORDER.reduce((s, c) => s + current[c], 0) + add;
  const gaps = ORDER.map((c) => ({ c, gap: Math.max(0, (target[c] / 100) * total - current[c]) }));
  const gapSum = gaps.reduce((s, g) => s + g.gap, 0);
  for (const g of gaps) out[g.c] = gapSum > 0 ? (g.gap / gapSum) * add : (target[g.c] / 100) * add;
  for (const c of ORDER) out[c] = Math.round(out[c] / 100) * 100;
  return out;
}

export function buildMoneyPlan(p: InvestorProfile, snap: Snapshot, target: Record<AssetClass, number>): MoneyPlan {
  const steps: string[] = [];
  const emergencyTarget = p.monthlyExpense * 6;
  const emergencyNeed = Math.max(0, emergencyTarget - p.emergencyFund);
  let monthlyMoney = p.monthlyInvest;
  let spare = p.spareCash;
  const monthlyForEmergency = Math.min(monthlyMoney, emergencyNeed > 0 ? Math.max(monthlyMoney * 0.5, 0) : 0);

  if (emergencyNeed > 0) {
    const fromSpare = Math.min(spare, emergencyNeed);
    spare -= fromSpare;
    steps.push(
      `ขั้นแรก: เงินสำรองฉุกเฉินควรมี 6 เท่าของค่าใช้จ่าย (฿${emergencyTarget.toLocaleString("en-US")}) ตอนนี้ขาด ฿${emergencyNeed.toLocaleString("en-US")}` +
        (fromSpare > 0 ? ` ใช้เงินเย็น ฿${Math.round(fromSpare).toLocaleString("en-US")} เติมก่อน` : "") +
        (emergencyNeed - fromSpare > 0 ? ` และกันเงินรายเดือนครึ่งหนึ่งไปเก็บในบัญชีออมทรัพย์จนครบ` : ""),
    );
    if (emergencyNeed - fromSpare > 0) monthlyMoney -= monthlyForEmergency;
  } else {
    steps.push("เงินสำรองฉุกเฉินครบ 6 เดือนแล้ว เงินที่เหลือลงทุนได้ตามแผน");
  }

  const monthly = fillGaps(snap.byClass, target, monthlyMoney);
  if (emergencyNeed > 0 && p.spareCash < emergencyNeed) monthly.cash += Math.round(monthlyForEmergency / 100) * 100;
  const lump = fillGaps(snap.byClass, target, spare);
  const lumpMonths = p.years < 3 ? 3 : 6;
  if (spare > 0) {
    steps.push(
      `เงินเย็น ฿${Math.round(spare).toLocaleString("en-US")}: ส่วนตราสารหนี้/เงินฝาก/ทอง ใส่ได้เลย ส่วนหุ้นแบ่งทยอยซื้อ ${lumpMonths} เดือน เพื่อไม่ซื้อทั้งหมดในจุดที่แพง`,
    );
  }
  steps.push("ทุก 6 เดือน เช็กสัดส่วนอีกครั้ง ถ้าอะไรเกินเป้ามากกว่า 5% ให้หยุดเติมตัวนั้นแล้วเติมตัวที่ขาดแทน (Rebalance)");
  const equityMonthly = monthly.thaiEquity + monthly.globalEquity + Math.round((lump.thaiEquity + lump.globalEquity) / lumpMonths / 100) * 100;
  return { emergencyNeed, steps, monthly, lump, lumpMonths, equityMonthly };
}

/** Mock reference instruments shown as examples for each class (not recommendations). */
export const EXAMPLES: Record<AssetClass, string[]> = {
  cash: ["บัญชีออมทรัพย์ดิจิทัลดอกเบี้ยสูง ~1.5%", "กองทุนรวมตลาดเงิน ~1.8%"],
  bond: ["พันธบัตรรัฐบาลไทย 5 ปี ~2.3%", "พันธบัตรออมทรัพย์ (ซื้อผ่านแอปธนาคาร) ~2.5–3%", "กองทุนตราสารหนี้ระยะสั้น ~2%"],
  thaiEquity: ["หุ้นไทยรายตัว (เช่น PTT, AOT, DELTA ในแอป)", "กองทุนดัชนี SET50"],
  globalEquity: ["หุ้นอเมริการายตัว (NVDA, AAPL, TSLA ในแอป)", "กองทุนดัชนี S&P 500 / หุ้นโลก"],
  gold: ["ทองคำแท่ง / ออมทอง", "กองทุนทองคำ"],
};

export const CLASSES = ORDER;

/** Everything the portfolio assistant needs, in one call. */
export function wholePlan(p: InvestorProfile, profileSet: boolean, holdings: Holding[], stocks: StockProfile[], others: OtherAsset[], monthlyBudget: number) {
  const snap = snapshot(holdings, stocks, others);
  const { target, notes } = targetAllocation(p);
  const money = buildMoneyPlan(p, snap, target);
  // without a profile, fall back to the plain monthly budget for stocks
  const equityBudget = profileSet ? money.equityMonthly : monthlyBudget;
  return { snap, target, notes, money, equityBudget };
}

/** Funds that fit each part of the plan. `symbol` = has a chart in the app. Examples to study, not recommendations. */
export const FUND_PICKS: Record<AssetClass, { symbol?: string; name: string; why: string }[]> = {
  cash: [
    { name: "กองทุนรวมตลาดเงิน", why: "พักเงินสำรอง ถอนได้ใน 1–2 วัน" },
    { name: "บัญชีออมทรัพย์ดิจิทัล", why: "ไม่มีความเสี่ยงราคา" },
  ],
  bond: [
    { name: "พันธบัตรออมทรัพย์", why: "รัฐบาลค้ำ ดอกเบี้ยแน่นอน ซื้อผ่านแอปธนาคาร" },
    { name: "กองทุนตราสารหนี้ระยะสั้น", why: "ซื้อทีละน้อยได้ทุกเดือน" },
    { symbol: "BND", name: "BND ตราสารหนี้อเมริกาทั้งตลาด", why: "กระจายพันธบัตรหลายพันตัวในกองเดียว" },
    { symbol: "SHY", name: "SHY พันธบัตรสหรัฐฯ 1–3 ปี", why: "ราคานิ่ง เหมาะเงินที่ใช้ใน 1–3 ปี" },
  ],
  thaiEquity: [
    { symbol: "TDEX", name: "TDEX กองทุนดัชนี SET50", why: "ได้หุ้นใหญ่ 50 ตัวของไทยในกองเดียว" },
    { name: "กองทุนหุ้นปันผลไทย", why: "เน้นหุ้นจ่ายปันผลสม่ำเสมอ" },
  ],
  globalEquity: [
    { symbol: "VOO", name: "VOO กองทุนดัชนี S&P 500", why: "บริษัทใหญ่ 500 แห่งของอเมริกา ค่าธรรมเนียมต่ำ" },
    { symbol: "VT", name: "VT กองทุนหุ้นทั้งโลก", why: "หุ้นเกือบทุกประเทศในกองเดียว" },
    { symbol: "QQQ", name: "QQQ กองทุน Nasdaq-100", why: "เน้นหุ้นเทคโนโลยี โตเร็วแต่แกว่งแรงกว่า" },
  ],
  gold: [
    { symbol: "GLD", name: "GLD กองทุนทองคำ", why: "ราคาวิ่งตามทองโลก ไม่ต้องเก็บทองจริง" },
    { symbol: "GOLD96", name: "ทองคำแท่ง / ออมทอง (บาท)", why: "จับต้องได้ แต่มีส่วนต่างราคาซื้อ-ขาย" },
  ],
};

export const CORE_FUNDS = ["VOO", "VT", "TDEX", "BND", "SHY", "GLD"];
export const PICK_SYMBOLS = Array.from(new Set(Object.values(FUND_PICKS).flatMap((l) => l.map((x) => x.symbol).filter((x): x is string => !!x))));
