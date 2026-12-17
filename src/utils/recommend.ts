import { classOfSymbol } from "@/data/universe";
import type { NewsItem, StockProfile } from "@/types";
import { adviseStock, type Holding } from "./advisor";
import { CLASSES, CLASS_META, FUND_PICKS, type AssetClass, type InvestorProfile, type MoneyPlan } from "./allocation";

/**
 * "How much of this month's money should go where, and why" from simple statistics:
 * 1-year return, yearly volatility, return per unit of risk (Sharpe-like), dividend, 1-month momentum,
 * today's move and news, then fitted to the user's goal, horizon and risk level.
 * A transparent learning aid, not investment advice.
 */

const RF = 1.5; // Thai deposit-ish risk-free rate, %
const MAX_VOL: Record<InvestorProfile["risk"], number> = { low: 12, mid: 22, high: 40 };

// funds without a live chart in the app: typical long-run figures
const STATIC: Record<string, { ret: number; vol: number; div: number; m1: number }> = {
  "กองทุนรวมตลาดเงิน": { ret: 1.6, vol: 0.3, div: 0, m1: 0.1 },
  "บัญชีออมทรัพย์ดิจิทัล": { ret: 1.5, vol: 0, div: 0, m1: 0.1 },
  "พันธบัตรออมทรัพย์": { ret: 2.6, vol: 0.5, div: 2.6, m1: 0.2 },
  "กองทุนตราสารหนี้ระยะสั้น": { ret: 2.0, vol: 1, div: 0, m1: 0.15 },
  "กองทุนหุ้นปันผลไทย": { ret: -1.5, vol: 14, div: 4.5, m1: 2 },
};

export interface Pick {
  key: string;
  label: string;
  symbol?: string;
  /** share of this asset class's money, % */
  pct: number;
  amountTHB: number;
  ret: number;
  vol: number;
  sharpe: number;
  div: number;
  why: string;
  score: number;
}

export interface ClassRec {
  cls: AssetClass;
  amountTHB: number;
  verdict: "buy" | "half" | "none";
  verdictText: string;
  picks: Pick[];
}

const f1 = (n: number) => (n > 0 ? "+" : "") + n.toFixed(1);

function statsOf(s: StockProfile) {
  const vol = s.sector === "ค่าเงิน" ? s.volatility * 15.9 : s.volatility * 15.9; // daily → yearly (√252)
  const bondFund = s.sector === "ETF ตราสารหนี้";
  const div = s.dividendYield ?? 0;
  const ret = s.changes["1Y"] + (bondFund ? 0 : div);
  return { ret, vol, div, m1: s.changes["1M"], d1: s.changes["1D"] };
}

function score(p: InvestorProfile, st: { ret: number; vol: number; div: number; m1: number }, isStock: boolean) {
  const notes: string[] = [];
  const sharpe = (st.ret - RF) / Math.max(st.vol, 1);
  let sc = sharpe * 0.6 + 0.5;
  let maxVol = MAX_VOL[p.risk];
  if (p.years < 3) maxVol = Math.min(maxVol, 8);
  if (st.vol > maxVol) {
    sc -= ((st.vol - maxVol) / maxVol) * 0.8;
    notes.push(`แกว่งเกินระดับที่คุณรับได้ (≤${maxVol}%/ปี) จึงให้น้อย`);
  } else {
    notes.push(`แกว่งอยู่ในระดับที่คุณรับได้ (≤${maxVol}%/ปี)`);
  }
  if (p.goal === "income" && st.div >= 3) {
    sc += st.div / 8;
    notes.push(`ปันผล/ดอกเบี้ย ${st.div.toFixed(1)}% ตรงเป้ารายได้ประจำ`);
  }
  if (p.goal === "growth" && st.ret > 10) {
    sc += st.ret / 80;
    notes.push("โตเร็ว ตรงเป้าเน้นการเติบโต");
  }
  if (p.goal === "retire" && sharpe > 0.5) {
    sc += 0.15;
    notes.push("คุ้มเสี่ยงดี เหมาะถือยาวถึงเกษียณ");
  }
  if (p.goal === "house" && p.years < 5 && st.vol > 10) {
    sc -= 0.3;
    notes.push("ใกล้วันใช้เงิน ไม่ควรถือของที่แกว่งแรง");
  }
  sc += st.m1 > 0 ? 0.1 : -0.1;
  if (isStock) sc *= 0.7; // a single company is riskier than a fund
  return { sc, sharpe, notes };
}

export function recommend(
  p: InvestorProfile,
  money: MoneyPlan,
  stocks: StockProfile[],
  news: NewsItem[],
  holdings: Holding[],
): ClassRec[] {
  return CLASSES.map((cls) => {
    const amountTHB = money.monthly[cls];
    type Cand = { key: string; label: string; symbol?: string; st: { ret: number; vol: number; div: number; m1: number; d1: number }; isStock: boolean; extra?: string };
    const cands: Cand[] = [];
    for (const f of FUND_PICKS[cls]) {
      const s = f.symbol ? stocks.find((x) => x.symbol === f.symbol) : undefined;
      if (s) cands.push({ key: s.symbol, label: f.name, symbol: s.symbol, st: statsOf(s), isStock: false });
      else if (STATIC[f.name]) cands.push({ key: f.name, label: f.name, st: { ...STATIC[f.name], d1: 0 }, isStock: false });
    }
    // single stocks the user follows that pass today's rules
    if (cls === "thaiEquity" || cls === "globalEquity") {
      for (const s of stocks) {
        if (s.sector.startsWith("ETF") || classOfSymbol(s.symbol, s.market) !== cls) continue;
        const a = adviseStock(s, news, 0, holdings.find((h) => h.symbol === s.symbol));
        if (a.action === "buy") cands.push({ key: s.symbol, label: `${s.symbol} ${s.nameTh}`, symbol: s.symbol, st: statsOf(s), isStock: true, extra: "ผ่านกฎข่าวและราคาวันนี้" });
      }
    }
    const scored = cands
      .map((c) => ({ c, ...score(p, c.st, c.isStock) }))
      .sort((a, b) => b.sc - a.sc)
      .slice(0, 3)
      .filter((x, i) => i === 0 || x.sc > 0);
    const total = scored.reduce((s, x) => s + Math.max(0.05, x.sc), 0) || 1;
    let pcts = scored.map((x) => Math.round(((Math.max(0.05, x.sc) / total) * 100) / 5) * 5);
    const diff = 100 - pcts.reduce((a, b) => a + b, 0);
    if (pcts.length) pcts[0] += diff;
    pcts = pcts.map((v) => Math.max(0, v));
    const picks: Pick[] = scored.map((x, i) => ({
      key: x.c.key,
      label: x.c.label,
      symbol: x.c.symbol,
      pct: pcts[i],
      amountTHB: Math.round((amountTHB * pcts[i]) / 100 / 100) * 100,
      ret: x.c.st.ret,
      vol: x.c.st.vol,
      sharpe: x.sharpe,
      div: x.c.st.div,
      score: x.sc,
      why:
        `1 ปี ${f1(x.c.st.ret)}% · แกว่ง ${x.c.st.vol.toFixed(0)}%/ปี · คุ้มเสี่ยง ${x.sharpe.toFixed(2)}` +
        (x.c.st.div ? ` · ปันผล ${x.c.st.div.toFixed(1)}%` : "") +
        ` — ${[x.c.extra, ...x.notes].filter(Boolean).join(" · ")}`,
    }));
    const top = scored[0];
    let verdict: ClassRec["verdict"] = "buy";
    let verdictText = `ซื้อได้วันนี้ตามแผน ${CLASS_META[cls].label}ยังต่ำกว่าเป้าของคุณ`;
    if (amountTHB <= 0) {
      verdict = "none";
      verdictText = "เดือนนี้ยังไม่ต้องซื้อ ส่วนนี้ถึงหรือเกินเป้าแล้ว";
    } else if (top && top.c.st.d1 >= 2.5) {
      verdict = "half";
      verdictText = `วันนี้ ${top.c.symbol ?? top.c.label} ขึ้นแรง ${f1(top.c.st.d1)}% ซื้อครึ่งหนึ่งวันนี้ อีกครึ่งรอให้ย่อ`;
    }
    return { cls, amountTHB, verdict, verdictText, picks };
  });
}

/** all picks across classes, as a share of this month's money */
export function topPicks(recs: ClassRec[]) {
  const sum = recs.reduce((s, r) => s + r.amountTHB, 0) || 1;
  return recs
    .flatMap((r) => r.picks.filter((p) => p.amountTHB > 0).map((p) => ({ ...p, cls: r.cls, ofMonth: (p.amountTHB / sum) * 100, verdict: r.verdict })))
    .sort((a, b) => b.amountTHB - a.amountTHB);
}
