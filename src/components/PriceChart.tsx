import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useRef, useState } from "react";
import { PanResponder, Platform, Pressable, Text, View } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import type { NewsItem, PricePoint, RangeKey, StockProfile } from "@/types";
import { formatChartTime, formatPct, formatPrice, plainText } from "@/utils/format";
import { indexForTime } from "@/utils/series";
import { Term } from "./RichText";
import { SENTIMENT_META } from "./ui";

const HEIGHT = 240;
const PAD_TOP = 24;
const PAD_BOTTOM = 20;
const PIN = 30;

interface Props {
  series: PricePoint[];
  news: NewsItem[];
  range: RangeKey;
  stock: StockProfile;
  isDark: boolean;
  onScrub?: (point: PricePoint | null, changePct: number | null) => void;
  onPinPress: (news: NewsItem) => void;
}

/**
 * Touch chart: drag a finger to read past prices, tap a news pin to open the Bottom Sheet.
 * Pins sit exactly on the chart point where the news was published.
 */
export function PriceChart({ series, news, range, stock, isDark, onScrub, onPinPress }: Props) {
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const lastHaptic = useRef<number | null>(null);

  const geo = useMemo(() => {
    if (series.length < 2 || width === 0) return null;
    const prices = series.map((p) => p.p);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const span = max - min || max * 0.01;
    const lo = min - span * 0.08;
    const hi = max + span * 0.08;
    const innerH = HEIGHT - PAD_TOP - PAD_BOTTOM;
    const x = (i: number) => (i / (series.length - 1)) * width;
    const y = (p: number) => PAD_TOP + (1 - (p - lo) / (hi - lo)) * innerH;
    let line = "";
    series.forEach((pt, i) => {
      line += `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(pt.p).toFixed(1)} `;
    });
    const area = `${line} L${width},${HEIGHT} L0,${HEIGHT} Z`;
    return { x, y, line, area, lo, hi };
  }, [series, width]);

  const pins = useMemo(() => {
    if (!geo) return [];
    // Stronger news wins when pins would overlap; the full list is still shown under the chart.
    const candidates = news
      .map((n) => ({ news: n, index: indexForTime(series, n.publishedAt) }))
      .filter((p) => p.index >= 0)
      .sort((a, b) => b.news.explanation.strength - a.news.explanation.strength || b.news.publishedAt - a.news.publishedAt);
    const placed: { news: NewsItem; index: number; cx: number; cy: number }[] = [];
    for (const c of candidates) {
      const cx = geo.x(c.index);
      if (placed.some((p) => Math.abs(p.cx - cx) < PIN + 2)) continue;
      placed.push({ ...c, cx, cy: geo.y(series[c.index].p) });
    }
    return placed;
  }, [geo, news, series]);

  const pinIndexes = useMemo(() => new Set(pins.map((p) => p.index)), [pins]);

  const first = series[0]?.p ?? 0;
  const lastPrice = series[series.length - 1]?.p ?? 0;
  const up = lastPrice >= first;
  const color = up ? "#16A34A" : "#DC2626";

  // refs so the PanResponder (created once) always reads fresh values
  const state = useRef({ width, series, pinIndexes, onScrub, first });
  state.current = { width, series, pinIndexes, onScrub, first };

  const updateFromX = (x: number) => {
    const { width: w, series: s, pinIndexes: pi, onScrub: cb, first: f } = state.current;
    if (!w || s.length < 2) return;
    const i = Math.max(0, Math.min(s.length - 1, Math.round((x / w) * (s.length - 1))));
    setActive(i);
    cb?.(s[i], ((s[i].p - f) / f) * 100);
    if (pi.has(i) && lastHaptic.current !== i && Platform.OS !== "web") {
      lastHaptic.current = i;
      Haptics.selectionAsync().catch(() => undefined);
    }
  };

  const release = () => {
    setActive(null);
    lastHaptic.current = null;
    state.current.onScrub?.(null, null);
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => updateFromX(e.nativeEvent.locationX),
      onPanResponderMove: (e) => updateFromX(e.nativeEvent.locationX),
      onPanResponderRelease: release,
      onPanResponderTerminate: release,
    }),
  ).current;

  const activePin = active !== null ? pins.find((p) => p.index === active) : undefined;
  const showLevel = (v: number) => geo && v > geo.lo && v < geo.hi;

  return (
    <View>
      {/* tooltip row */}
      <View className="mb-1 h-12 justify-center">
        {active !== null && series[active] ? (
          <View className="flex-row items-center">
            <Text className="text-sm font-semibold text-ink dark:text-white">{formatChartTime(series[active].t, range)}</Text>
            <Text className="mx-2 text-ink-soft dark:text-slate-500">·</Text>
            <Text className="text-sm font-bold text-ink dark:text-white">{formatPrice(series[active].p, stock.currency)}</Text>
            {activePin ? (
              <Text className="ml-2 flex-1 text-xs font-semibold" style={{ color: SENTIMENT_META[activePin.news.explanation.sentiment].color }} numberOfLines={2}>
                📰 {plainText(activePin.news.headline)}
              </Text>
            ) : null}
          </View>
        ) : (
          <Text className="text-sm text-ink-soft dark:text-slate-400">👆 ใช้นิ้วแตะค้างแล้วลากบนกราฟเพื่อดูราคาย้อนหลัง · แตะหมุดเพื่ออ่านข่าว</Text>
        )}
      </View>

      <View
        style={{ height: HEIGHT, overflow: "visible" }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        {...responder.panHandlers}
        accessibilityLabel={`กราฟราคา ${stock.symbol} ช่วง ${range} เปลี่ยนแปลง ${formatPct(((lastPrice - first) / (first || 1)) * 100)}`}
      >
        {geo ? (
          <Svg width={width} height={HEIGHT} style={{ position: "absolute", left: 0, top: 0 }}>
            <Defs>
              <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity={isDark ? 0.35 : 0.22} />
                <Stop offset="1" stopColor={color} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {/* baseline = price at start of range */}
            <Line x1={0} x2={width} y1={geo.y(first)} y2={geo.y(first)} stroke={isDark ? "#334155" : "#CBD5E1"} strokeDasharray="3 5" strokeWidth={1} />
            {showLevel(stock.support) ? (
              <Line x1={0} x2={width} y1={geo.y(stock.support)} y2={geo.y(stock.support)} stroke="#16A34A" strokeOpacity={0.5} strokeDasharray="6 6" strokeWidth={1.2} />
            ) : null}
            {showLevel(stock.resistance) ? (
              <Line x1={0} x2={width} y1={geo.y(stock.resistance)} y2={geo.y(stock.resistance)} stroke="#DC2626" strokeOpacity={0.5} strokeDasharray="6 6" strokeWidth={1.2} />
            ) : null}
            <Path d={geo.area} fill="url(#area)" />
            <Path d={geo.line} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            {active !== null && series[active] ? (
              <>
                <Line x1={geo.x(active)} x2={geo.x(active)} y1={0} y2={HEIGHT} stroke={isDark ? "#94A3B8" : "#64748B"} strokeWidth={1} />
                <Circle cx={geo.x(active)} cy={geo.y(series[active].p)} r={6} fill={color} stroke="#fff" strokeWidth={2} />
              </>
            ) : null}
          </Svg>
        ) : null}

        {/* support / resistance labels (tap-to-define) */}
        {geo && showLevel(stock.resistance) ? (
          <View className="absolute left-1" style={{ top: geo.y(stock.resistance) - 18 }} pointerEvents="box-none">
            <Text className="text-[11px] text-bear">
              <Term id="resistance">แนวต้าน</Term> {stock.resistance}
            </Text>
          </View>
        ) : null}
        {geo && showLevel(stock.support) ? (
          <View className="absolute left-1" style={{ top: geo.y(stock.support) + 2 }} pointerEvents="box-none">
            <Text className="text-[11px] text-bull">
              <Term id="support">แนวรับ</Term> {stock.support}
            </Text>
          </View>
        ) : null}

        {/* news pins */}
        {pins.map((p) => {
          const meta = SENTIMENT_META[p.news.explanation.sentiment];
          const left = Math.max(0, Math.min(width - PIN, p.cx - PIN / 2));
          const above = p.cy - PIN - 6 > 0;
          return (
            <Pressable
              key={p.news.id}
              onPress={() => onPinPress(p.news)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`หมุดข่าว ${meta.label}: ${plainText(p.news.headline)}`}
              style={{ position: "absolute", left, top: above ? p.cy - PIN - 8 : p.cy + 8 }}
              className="items-center"
            >
              <View
                style={{ width: PIN, height: PIN, backgroundColor: meta.color }}
                className="items-center justify-center rounded-full border-2 border-white shadow-md"
              >
                <Ionicons name="newspaper" size={14} color="#fff" />
              </View>
            </Pressable>
          );
        })}
        {pins.map((p) => (
          <View
            key={`dot-${p.news.id}`}
            pointerEvents="none"
            style={{ position: "absolute", left: p.cx - 4, top: p.cy - 4, width: 8, height: 8, borderRadius: 4, backgroundColor: SENTIMENT_META[p.news.explanation.sentiment].color, borderWidth: 1.5, borderColor: "#fff" }}
          />
        ))}
      </View>

      <View className="mt-3 flex-row flex-wrap items-center justify-center">
        <Legend color="#16A34A" label="ข่าวดี" />
        <Legend color="#DC2626" label="ข่าวร้าย" />
        <Legend color="#6B7280" label="ข่าวทั่วไป" />
      </View>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View className="mx-2 flex-row items-center">
      <View style={{ backgroundColor: color }} className="mr-1.5 h-3 w-3 rounded-full" />
      <Text className="text-xs text-ink-soft dark:text-slate-400">{label}</Text>
    </View>
  );
}
