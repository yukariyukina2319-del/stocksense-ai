import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Pressable, Switch, Text, TextInput, View } from "react-native";
import { RichText, Term } from "@/components/RichText";
import { Screen } from "@/components/Screen";
import { Card, SectionTitle } from "@/components/ui";
import { useGlossary } from "@/context/GlossaryContext";
import { useSettings } from "@/context/SettingsContext";
import { GLOSSARY } from "@/data/glossary";

const LESSONS = [
  {
    emoji: "📰➡️📈",
    title: "ข่าวกับราคาหุ้นเกี่ยวกันยังไง?",
    body:
      "ราคาหุ้นขึ้นลงตาม \"ความคาดหวังเรื่องกำไรในอนาคต\" ข่าวที่ทำให้คนเชื่อว่าบริษัทจะได้กำไรมากขึ้น → คนอยากซื้อ → ราคาขึ้น ข่าวที่ทำให้คนกังวล → คนอยากขาย → ราคาลง",
  },
  {
    emoji: "🎢",
    title: "ข่าวดี แต่ทำไมหุ้นลง?",
    body:
      "เพราะตลาด \"เดาล่วงหน้า\" ถ้าทุกคนรู้อยู่แล้วว่าข่าวดีจะมา ราคาจะขึ้นไปรอก่อน พอข่าวออกจริงคนก็ขายทำกำไร เรียกว่า [[sellonfact|Sell on Fact]] สิ่งสำคัญคือ \"ดีกว่าที่คาดไหม\" ไม่ใช่แค่ \"ดีไหม\"",
  },
  {
    emoji: "👆",
    title: "อ่านกราฟใน 1 นาที",
    body:
      "เส้นสีเขียว = ราคาตอนนี้สูงกว่าต้นช่วง เส้นสีแดง = ต่ำกว่า ลากนิ้วบนกราฟเพื่อดูราคาย้อนหลัง หมุดวงกลมคือจุดที่มีข่าว แตะเพื่ออ่านว่าข่าวนั้นทำให้ราคาเปลี่ยนเพราะอะไร เส้นประคือ [[support|แนวรับ]] และ [[resistance|แนวต้าน]]",
  },
  {
    emoji: "🧘",
    title: "หุ้นลง ≠ บริษัทแย่เสมอไป",
    body:
      "บางครั้งราคาลงเพราะ [[profittaking|ขายทำกำไร]] หรือ [[foreignflow|เงินทุนต่างชาติ]] ไหลออก ไม่ได้เกี่ยวกับธุรกิจเลย ให้ถามตัวเองว่า \"ธุรกิจเปลี่ยน\" หรือ \"แค่อารมณ์ตลาดเปลี่ยน\"",
  },
];

export default function LearnScreen() {
  const { beginnerMode, update } = useSettings();
  const { showTerm } = useGlossary();
  const [query, setQuery] = useState("");

  const terms = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY;
    return GLOSSARY.filter((t) => t.term.toLowerCase().includes(q) || t.short.toLowerCase().includes(q));
  }, [query]);

  return (
    <Screen>
      <Text className="pb-1 pt-3 text-2xl font-extrabold text-ink dark:text-white">โหมดมือใหม่</Text>
      <Text className="mb-4 text-sm text-ink-soft dark:text-zinc-400">เรียนรู้ศัพท์หุ้นผ่านเรื่องใกล้ตัว ไม่ต้องจำ แค่แตะ</Text>

      <Card className="mb-2">
        <View className="flex-row items-center">
          <Text className="mr-3 text-3xl">🎓</Text>
          <View className="flex-1">
            <Text className="text-lg font-bold text-ink dark:text-white">แตะเพื่อแปลศัพท์</Text>
            <Text className="text-sm leading-5 text-ink-soft dark:text-zinc-400">
              เปิดไว้ คำศัพท์ทั้งแอปจะมีเส้นประ แตะแล้วเด้งคำอธิบาย
            </Text>
          </View>
          <Switch value={beginnerMode} onValueChange={(v) => update({ beginnerMode: v })} trackColor={{ true: "#52525B", false: "#D4D4D8" }} thumbColor="#FFFFFF" />
        </View>
        <View className="mt-4 rounded-2xl bg-zinc-50 p-4 dark:bg-night">
          <Text className="mb-1 text-xs font-semibold text-ink-soft dark:text-zinc-400">ลองแตะคำสีฟ้าดูสิ 👇</Text>
          <Text className="text-base leading-7 text-ink dark:text-zinc-200">
            หุ้นตัวนี้มี <Term id="pe">P/E</Term> สูง เพราะคนคาดว่า <Term id="eps">EPS</Term> จะโต หลังประกาศ{" "}
            <Term id="earnings">งบไตรมาส</Term> ราคาวิ่งชน <Term id="resistance">แนวต้าน</Term> แล้วย่อลงมาที่{" "}
            <Term id="support">แนวรับ</Term> ส่วน <Term id="marketcap">Market Cap</Term> ยังใหญ่อันดับต้น ๆ ของโลก
          </Text>
        </View>
      </Card>

      <SectionTitle title="บทเรียน 1 นาที" />
      {LESSONS.map((l) => (
        <Card key={l.title} className="mb-3">
          <Text className="mb-1 text-2xl">{l.emoji}</Text>
          <Text className="mb-1 text-lg font-bold text-ink dark:text-white">{l.title}</Text>
          <RichText text={l.body} className="text-base leading-7 text-ink dark:text-zinc-300" />
        </Card>
      ))}

      <SectionTitle title="การแจ้งเตือนแบบบอกสาเหตุ" />
      <Pressable onPress={() => router.push("/alerts")} className="mb-2 flex-row items-center rounded-3xl bg-brand-500 p-4 active:opacity-80">
        <Text className="mr-3 text-3xl">📲</Text>
        <View className="flex-1">
          <Text className="text-base font-bold text-white">ดูตัวอย่างแจ้งเตือนอัจฉริยะ</Text>
          <Text className="text-sm text-white/85">ไม่ใช่แค่ “TSLA -4.2%” แต่บอกว่า “เพราะอะไร”</Text>
        </View>
        <Text className="text-xl text-white">›</Text>
      </Pressable>

      <SectionTitle title="คลังคำศัพท์" subtitle={`${GLOSSARY.length} คำที่มือใหม่เจอบ่อย`} />
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="ค้นหาคำศัพท์ เช่น ปันผล"
        placeholderTextColor="#A1A1AA"
        className="mb-3 rounded-2xl bg-zinc-50 px-4 py-4 text-base text-ink dark:bg-night-card dark:text-white"
      />
      {terms.map((t) => (
        <Pressable key={t.id} onPress={() => showTerm(t.id)} className="mb-2 rounded-2xl bg-zinc-50 p-4 active:opacity-80 dark:bg-night-card">
          <Text className="mb-1 text-base font-bold text-ink dark:text-white">{t.term}</Text>
          <Text className="text-sm leading-6 text-ink-soft dark:text-zinc-400">{t.short}</Text>
        </Pressable>
      ))}
    </Screen>
  );
}
