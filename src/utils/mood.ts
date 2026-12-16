import type { StockMood, StockProfile } from "@/types";

/**
 * Turn numbers into a feeling a beginner understands.
 * Uses today's % change and how jumpy the stock usually is.
 */
export function getMood(stock: Pick<StockProfile, "changes" | "volatility">): StockMood {
  const d = stock.changes["1D"];
  const vol = stock.volatility;

  if (d >= 3) {
    return { key: "surging", label: "กำลังขึ้นแรง", emoji: "🚀", hint: "วันนี้ราคาขึ้นมากกว่า 3% มีแรงซื้อเข้ามาเยอะ ระวังการไล่ซื้อตามกระแส" };
  }
  if (d <= -3) {
    return { key: "plunging", label: "ร่วงแรง", emoji: "📉", hint: "วันนี้ราคาลงมากกว่า 3% มักมีข่าวร้ายหรือแรงขายหนัก ลองดูสาเหตุในหมุดข่าว" };
  }
  if (vol >= 3) {
    return { key: "volatile", label: "แกว่งตัวสูง", emoji: "🎢", hint: "หุ้นตัวนี้ปกติขึ้นลงแรงวันละหลายเปอร์เซ็นต์ ใจต้องนิ่ง" };
  }
  if (d >= 1) {
    return { key: "rising", label: "ค่อย ๆ ขึ้น", emoji: "📈", hint: "ราคาขยับขึ้นแบบพอดี ๆ มีแรงซื้อมากกว่าแรงขายเล็กน้อย" };
  }
  if (d <= -1) {
    return { key: "falling", label: "อ่อนตัวลง", emoji: "🌧️", hint: "ราคาค่อย ๆ ลง คนขายมากกว่าคนซื้อเล็กน้อย" };
  }
  return { key: "sluggish", label: "ซึมตัว", emoji: "😴", hint: "ราคาแทบไม่ขยับ ยังไม่มีข่าวใหญ่ที่ทำให้คนแห่ซื้อหรือขาย" };
}
