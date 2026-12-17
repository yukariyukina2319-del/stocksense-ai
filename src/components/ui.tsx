import Ionicons from "@expo/vector-icons/Ionicons";
import React from "react";
import { Pressable, Text, View } from "react-native";
import type { Sentiment, StockMood } from "@/types";
import { formatPct } from "@/utils/format";

export const SENTIMENT_META: Record<Sentiment, { label: string; en: string; emoji: string; color: string; bg: string; text: string }> = {
  bullish: { label: "บวก", en: "Bullish", emoji: "🟢", color: "#16A34A", bg: "bg-bull-soft dark:bg-bull-dark/60", text: "text-bull dark:text-green-300" },
  bearish: { label: "ลบ", en: "Bearish", emoji: "🔴", color: "#DC2626", bg: "bg-bear-soft dark:bg-bear-dark/60", text: "text-bear dark:text-red-300" },
  neutral: { label: "กลาง", en: "Neutral", emoji: "⚪", color: "#6B7280", bg: "bg-zinc-100 dark:bg-zinc-700/60", text: "text-zinc-600 dark:text-zinc-300" },
};

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <View className={`rounded-2xl bg-zinc-50 p-4 dark:bg-night-card ${className}`}>{children}</View>;
}

export function SectionTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View className="mb-2 mt-8 flex-row items-end justify-between">
      <View className="flex-1">
        <Text className="text-lg font-bold text-ink dark:text-white">{title}</Text>
        {subtitle ? <Text className="mt-0.5 text-sm text-ink-soft dark:text-zinc-400">{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function ChangePill({ value, size = "md" }: { value: number; size?: "sm" | "md" | "lg" }) {
  const up = value > 0;
  const flat = Math.abs(value) < 0.005;
  const bg = flat ? "bg-zinc-100 dark:bg-zinc-700" : up ? "bg-bull-soft dark:bg-bull-dark/70" : "bg-bear-soft dark:bg-bear-dark/70";
  const fg = flat ? "text-zinc-600 dark:text-zinc-300" : up ? "text-bull dark:text-green-300" : "text-bear dark:text-red-300";
  const pad = size === "lg" ? "px-3 py-1.5" : size === "sm" ? "px-2 py-0.5" : "px-2.5 py-1";
  const txt = size === "lg" ? "text-base" : size === "sm" ? "text-xs" : "text-sm";
  return (
    <View className={`flex-row items-center rounded-full ${bg} ${pad}`}>
      <Text className={`font-bold ${fg} ${txt}`}>
        {flat ? "■ " : up ? "▲ " : "▼ "}
        {formatPct(value)}
      </Text>
    </View>
  );
}

export function MoodBadge({ mood, onPress }: { mood: StockMood; onPress?: () => void }) {
  const tone =
    mood.key === "surging" || mood.key === "rising"
      ? "bg-bull-soft dark:bg-bull-dark/50"
      : mood.key === "plunging" || mood.key === "falling"
        ? "bg-bear-soft dark:bg-bear-dark/50"
        : mood.key === "volatile"
          ? "bg-zinc-100 dark:bg-zinc-900/40"
          : "bg-zinc-100 dark:bg-zinc-700/60";
  return (
    <Pressable onPress={onPress} disabled={!onPress} className={`self-start rounded-full px-2.5 py-1 ${tone}`}>
      <Text className="text-xs font-semibold text-ink dark:text-zinc-100">
        {mood.emoji} {mood.label}
      </Text>
    </Pressable>
  );
}

export function SentimentBadge({ sentiment, large }: { sentiment: Sentiment; large?: boolean }) {
  const m = SENTIMENT_META[sentiment];
  return (
    <View className={`flex-row items-center self-start rounded-full ${m.bg} ${large ? "px-3 py-1.5" : "px-2.5 py-1"}`}>
      <Text className={`font-bold ${m.text} ${large ? "text-base" : "text-xs"}`}>
        {m.emoji} {m.label} ({m.en})
      </Text>
    </View>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <View className="flex-row" accessibilityLabel={`ความแรง ${value} จาก 5 ดาว`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons key={i} name={i <= value ? "star" : "star-outline"} size={size} color={i <= value ? "#71717A" : "#D4D4D8"} />
      ))}
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: string }) {
  return (
    <Pressable
      onPress={onPress}
      className={`mr-2 rounded-full border px-4 py-2.5 ${
        active ? "border-brand-500 bg-brand-500" : "border-zinc-200 bg-white dark:border-night-line dark:bg-night-card"
      }`}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text className={`text-sm font-semibold ${active ? "text-white" : "text-ink dark:text-zinc-200"}`}>
        {icon ? `${icon} ` : ""}
        {label}
      </Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View className="flex-row rounded-2xl bg-zinc-100 p-1 dark:bg-night">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            className={`flex-1 items-center rounded-xl py-2.5 ${active ? "bg-white shadow-sm dark:bg-night-card" : ""}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text className={`text-sm font-bold ${active ? "text-brand-600 dark:text-brand-100" : "text-ink-soft dark:text-zinc-400"}`}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function IconButton({ name, onPress, label, badge }: { name: keyof typeof Ionicons.glyphMap; onPress: () => void; label: string; badge?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={8}
      className="ml-2 h-11 w-11 items-center justify-center rounded-full bg-zinc-50 dark:bg-night-card"
    >
      <Ionicons name={name} size={22} color="#52525B" />
      {badge ? <View className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-bear" /> : null}
    </Pressable>
  );
}

export function Disclaimer({ compact }: { compact?: boolean }) {
  return (
    <View className={`flex-row rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/20 ${compact ? "p-3" : "p-4"}`}>
      <Text className="mr-2 text-base">⚠️</Text>
      <Text className={`flex-1 leading-6 text-zinc-900 dark:text-zinc-100 ${compact ? "text-xs" : "text-sm"}`}>
        ข้อมูลและการวิเคราะห์จัดทำขึ้นเพื่อการศึกษาและทำความเข้าใจกลไกตลาดเท่านั้น ไม่ใช่คำแนะนำในการซื้อขายหลักทรัพย์
      </Text>
    </View>
  );
}

export function EmptyState({ emoji, title, body }: { emoji: string; title: string; body?: string }) {
  return (
    <View className="items-center px-6 py-12">
      <Text className="mb-3 text-5xl">{emoji}</Text>
      <Text className="text-center text-lg font-bold text-ink dark:text-white">{title}</Text>
      {body ? <Text className="mt-1 text-center text-base text-ink-soft dark:text-zinc-400">{body}</Text> : null}
    </View>
  );
}

/** Small label that says whether a number is real market data or simulated. */
export function DataTag({ real, label }: { real: boolean; label?: string }) {
  return (
    <View className={`ml-1.5 self-center rounded px-1.5 py-[1px] ${real ? "border border-zinc-900 dark:border-white" : "bg-zinc-200 dark:bg-zinc-700"}`}>
      <Text className={`text-[10px] font-bold ${real ? "text-ink dark:text-white" : "text-ink-soft dark:text-zinc-300"}`}>{label ?? (real ? "จริง" : "จำลอง")}</Text>
    </View>
  );
}
