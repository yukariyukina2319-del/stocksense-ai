import type { StockProfile } from "@/types";

export function formatPrice(value: number, currency: StockProfile["currency"]): string {
  const formatted = value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency === "USD" ? `$${formatted}` : `฿${formatted}`;
}

export function formatPct(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function timeAgoTh(epochMs: number, now = Date.now()): string {
  const diff = Math.max(0, now - epochMs);
  const m = Math.round(diff / 60000);
  if (m < 1) return "เมื่อสักครู่";
  if (m < 60) return `${m} นาทีที่แล้ว`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ชั่วโมงที่แล้ว`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} วันที่แล้ว`;
  const mo = Math.round(d / 30);
  if (mo < 12) return `${mo} เดือนที่แล้ว`;
  return `${Math.round(mo / 12)} ปีที่แล้ว`;
}

export function formatChartTime(epochMs: number, rangeKey: "1D" | "1W" | "1M" | "1Y"): string {
  const d = new Date(epochMs);
  if (rangeKey === "1D") {
    return new Intl.DateTimeFormat("th-TH", { hour: "2-digit", minute: "2-digit" }).format(d) + " น.";
  }
  if (rangeKey === "1W") {
    return new Intl.DateTimeFormat("th-TH", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
  }
  return new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: rangeKey === "1Y" ? "2-digit" : undefined }).format(d);
}

/** Strip [[id|label]] glossary markers to plain text (for notifications, share text, LLM prompts). */
export function plainText(text: string): string {
  return text.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, id: string, label?: string) => label ?? id);
}
