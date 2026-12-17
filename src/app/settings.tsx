import Ionicons from "@expo/vector-icons/Ionicons";
import Constants from "expo-constants";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, Switch, Text, TextInput, View } from "react-native";
import { Screen } from "@/components/Screen";
import { Card, DataTag, Disclaimer, SectionTitle, Segmented } from "@/components/ui";
import { useSettings, type ThemeMode } from "@/context/SettingsContext";
import { DEFAULT_LLM_MODEL, hasLiveKey, testClaudeKey, testStockKey, type ApiKeys, type DataSourceMode, type StockProviderId } from "@/services";

type TestState = { status: "idle" | "testing" | "ok" | "fail"; message?: string };

export default function SettingsScreen() {
  const s = useSettings();
  const [draft, setDraft] = useState<ApiKeys>(s.keys);
  const [model, setModel] = useState(s.llmModel);
  const [saved, setSaved] = useState(false);
  const [stockTest, setStockTest] = useState<TestState>({ status: "idle" });
  const [llmTest, setLlmTest] = useState<TestState>({ status: "idle" });

  useEffect(() => setDraft(s.keys), [s.keys]);

  const dirty =
    draft.finnhub !== s.keys.finnhub || draft.alphaVantage !== s.keys.alphaVantage || draft.anthropic !== s.keys.anthropic || model !== s.llmModel;

  const save = async () => {
    await s.saveKeys(draft);
    s.update({ llmModel: model.trim() || DEFAULT_LLM_MODEL });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const runStockTest = async () => {
    setStockTest({ status: "testing" });
    try {
      const msg = await testStockKey({ mode: "live", stockProvider: s.stockProvider, llmModel: model, keys: draft });
      setStockTest({ status: "ok", message: `เชื่อมต่อสำเร็จ (${msg})` });
    } catch (e) {
      setStockTest({ status: "fail", message: e instanceof Error ? e.message : String(e) });
    }
  };

  const runLlmTest = async () => {
    setLlmTest({ status: "testing" });
    try {
      await testClaudeKey(draft.anthropic.trim(), model.trim() || DEFAULT_LLM_MODEL);
      setLlmTest({ status: "ok", message: "เชื่อมต่อ Claude สำเร็จ" });
    } catch (e) {
      setLlmTest({ status: "fail", message: e instanceof Error ? e.message : String(e) });
    }
  };

  const liveReady = hasLiveKey({ mode: "live", stockProvider: s.stockProvider, llmModel: s.llmModel, keys: s.keys });

  return (
    <Screen edges={["top", "bottom"]}>
      <View className="mb-2 flex-row items-center pt-2">
        <Text className="flex-1 text-2xl font-extrabold text-ink dark:text-white">ตั้งค่า</Text>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          className="h-11 w-11 items-center justify-center rounded-full bg-zinc-50 dark:bg-night-card"
          accessibilityLabel="ปิด"
        >
          <Ionicons name="close" size={24} color="#52525B" />
        </Pressable>
      </View>

      <Disclaimer />

      <DataSourcesCard live={s.dataSource === "live"} />

      <SectionTitle title="การแสดงผล" />
      <Card>
        <Text className="mb-2 text-base font-semibold text-ink dark:text-white">ธีม</Text>
        <Segmented<ThemeMode>
          value={s.themeMode}
          onChange={(v) => s.update({ themeMode: v })}
          options={[
            { value: "system", label: "ตามเครื่อง" },
            { value: "light", label: "☀️ สว่าง" },
            { value: "dark", label: "🌙 มืด" },
          ]}
        />
        <View className="mt-4 flex-row items-center">
          <View className="flex-1">
            <Text className="text-base font-semibold text-ink dark:text-white">🎓 โหมดมือใหม่</Text>
            <Text className="text-sm text-ink-soft dark:text-zinc-400">ขีดเส้นประใต้ศัพท์หุ้น แตะเพื่อดูความหมาย</Text>
          </View>
          <Switch value={s.beginnerMode} onValueChange={(v) => s.update({ beginnerMode: v })} trackColor={{ true: "#52525B", false: "#D4D4D8" }} thumbColor="#FFFFFF" />
        </View>
      </Card>

      <SectionTitle title="แหล่งข้อมูล" subtitle="เริ่มต้นด้วยข้อมูลจำลอง ใช้งานได้ทันทีโดยไม่ต้องมีเซิร์ฟเวอร์" />
      <Card>
        <Segmented<DataSourceMode>
          value={s.dataSource}
          onChange={(v) => s.update({ dataSource: v })}
          options={[
            { value: "mock", label: "🧪 ข้อมูลจำลอง" },
            { value: "live", label: "📡 API จริง" },
          ]}
        />
        {s.dataSource === "live" && !liveReady ? (
          <Text className="mt-3 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
            ยังไม่มี API Key ของผู้ให้บริการข้อมูลหุ้น แอปจะใช้ข้อมูลจำลองไปก่อนจนกว่าจะกรอกและบันทึก Key
          </Text>
        ) : null}

        <Text className="mb-2 mt-4 text-base font-semibold text-ink dark:text-white">ผู้ให้บริการข้อมูลหุ้นและข่าว</Text>
        <Segmented<StockProviderId>
          value={s.stockProvider}
          onChange={(v) => s.update({ stockProvider: v })}
          options={[
            { value: "finnhub", label: "Finnhub" },
            { value: "alphavantage", label: "Alpha Vantage" },
          ]}
        />
      </Card>

      <SectionTitle title="API Keys" subtitle="เก็บอย่างปลอดภัยในเครื่อง (Keychain / Keystore)" />
      <Card>
        <KeyInput
          label="Finnhub API Key"
          value={draft.finnhub}
          onChange={(v) => setDraft({ ...draft, finnhub: v })}
          link="https://finnhub.io/register"
        />
        <KeyInput
          label="Alpha Vantage API Key"
          value={draft.alphaVantage}
          onChange={(v) => setDraft({ ...draft, alphaVantage: v })}
          link="https://www.alphavantage.co/support/#api-key"
        />
        <TestButton label={`ทดสอบ ${s.stockProvider === "finnhub" ? "Finnhub" : "Alpha Vantage"}`} state={stockTest} onPress={runStockTest} />

        <View className="my-4 h-px bg-zinc-100 dark:bg-night-line" />

        <KeyInput
          label="Claude API Key (Anthropic) สำหรับ AI อธิบายข่าว"
          value={draft.anthropic}
          onChange={(v) => setDraft({ ...draft, anthropic: v })}
          link="https://platform.claude.com/settings/keys"
        />
        <Text className="mb-1 text-sm font-semibold text-ink dark:text-white">รุ่นโมเดล</Text>
        <TextInput
          value={model}
          onChangeText={setModel}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={DEFAULT_LLM_MODEL}
          placeholderTextColor="#A1A1AA"
          className="mb-3 rounded-xl bg-zinc-50 px-4 py-3 text-base text-ink dark:bg-night dark:text-white"
        />
        <TestButton label="ทดสอบ Claude" state={llmTest} onPress={runLlmTest} />
        <Text className="mt-3 text-xs leading-5 text-ink-soft dark:text-zinc-500">
          ถ้าไม่ใส่ Claude API Key แอปจะสรุปข่าวจริงด้วยกฎอย่างง่ายแทน · การเรียก API จากมือถือโดยตรงเหมาะกับการทดลองใช้ส่วนตัว หากจะเผยแพร่แอป ควรย้าย Key ไปไว้หลังเซิร์ฟเวอร์ของคุณ
        </Text>

        <Pressable
          onPress={save}
          disabled={!dirty}
          className={`mt-4 items-center rounded-2xl py-4 ${dirty ? "bg-brand-500" : "bg-zinc-200 dark:bg-night"}`}
        >
          <Text className={`text-base font-bold ${dirty ? "text-white" : "text-ink-soft dark:text-zinc-500"}`}>
            {saved ? "บันทึกแล้ว ✓" : "บันทึก"}
          </Text>
        </Pressable>
      </Card>

      <SectionTitle title="เกี่ยวกับแอป" />
      <Card>
        <Text className="text-base text-ink dark:text-white">StockSense AI · เวอร์ชัน {Constants.expoConfig?.version ?? "1.0.0"}</Text>
        <Text className="mt-1 text-sm leading-6 text-ink-soft dark:text-zinc-400">
          แอปช่วยมือใหม่เข้าใจว่า “ข่าว” ทำให้ “ราคาหุ้น” ขยับอย่างไร ข้อมูลในโหมดจำลองเป็นตัวเลขสมมติเพื่อการเรียนรู้ ไม่ใช่ราคาตลาดจริง
        </Text>
      </Card>
      <View className="mt-4">
        <Disclaimer />
      </View>
    </Screen>
  );
}

function KeyInput({ label, value, onChange, link }: { label: string; value: string; onChange: (v: string) => void; link: string }) {
  const [show, setShow] = useState(false);
  return (
    <View className="mb-3">
      <View className="mb-1 flex-row items-center">
        <Text className="flex-1 text-sm font-semibold text-ink dark:text-white">{label}</Text>
        <Pressable onPress={() => Linking.openURL(link)} hitSlop={8}>
          <Text className="text-xs font-bold text-brand-500">ขอ Key ฟรี →</Text>
        </Pressable>
      </View>
      <View className="flex-row items-center rounded-xl bg-zinc-50 pr-3 dark:bg-night">
        <TextInput
          value={value}
          onChangeText={onChange}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="วาง API Key ที่นี่"
          placeholderTextColor="#A1A1AA"
          className="flex-1 px-4 py-3 text-base text-ink dark:text-white"
          accessibilityLabel={label}
        />
        <Pressable onPress={() => setShow((v) => !v)} hitSlop={8} accessibilityLabel={show ? "ซ่อน" : "แสดง"}>
          <Ionicons name={show ? "eye-off-outline" : "eye-outline"} size={20} color="#A1A1AA" />
        </Pressable>
      </View>
    </View>
  );
}

function TestButton({ label, state, onPress }: { label: string; state: TestState; onPress: () => void }) {
  return (
    <View>
      <Pressable onPress={onPress} disabled={state.status === "testing"} className="flex-row items-center justify-center rounded-xl border border-brand-500 py-3">
        {state.status === "testing" ? <ActivityIndicator size="small" color="#52525B" /> : null}
        <Text className="ml-2 text-sm font-bold text-brand-500">{label}</Text>
      </Pressable>
      {state.message ? (
        <Text className={`mt-2 text-sm ${state.status === "ok" ? "text-bull" : "text-bear"}`}>
          {state.status === "ok" ? "✅ " : "❌ "}
          {state.message}
        </Text>
      ) : null}
    </View>
  );
}

function DataSourcesCard({ live }: { live: boolean }) {
  const inClaude = !!(globalThis as unknown as { claude?: unknown }).claude;
  const rows: [string, boolean, string][] = [
    ["ราคาหุ้นอเมริกา ETF และหุ้นต่างประเทศ (ADR)", live || inClaude, live ? "Finnhub ทุก 1 นาที" : inClaude ? "เมื่อเปิดราคาจริง: Claude ค้นเว็บทุก 15 นาที" : "ใส่ Finnhub Key เพื่อใช้ราคาจริง"],
    ["ราคาหุ้นไทย", inClaude, inClaude ? "เมื่อเปิดราคาจริง: Claude ค้นเว็บทุก 15 นาที" : "Finnhub ฟรีไม่มีหุ้นไทย"],
    ["ทองคำ ดอลลาร์/บาท เยน/บาท", inClaude, inClaude ? "เมื่อเปิดราคาจริง: Claude ค้นเว็บทุก 15 นาที" : "Finnhub ฟรีไม่มีข้อมูลนี้"],
    ["ข่าว", live || inClaude, live ? "ข่าวจริงจาก Finnhub" : inClaude ? "ปุ่ม ค้นข่าวจริง ในหน้าข่าว (ข่าวอื่นเป็นตัวอย่าง)" : "ข่าวตัวอย่าง"],
    ["กราฟย้อนหลัง แนวรับ-แนวต้าน", false, "จำลอง (ปรับให้ตรงกับราคาจริงล่าสุด)"],
    ["สถิติ 1 ปี ความผันผวน P/E ปันผล", false, "จำลอง ใช้คำนวณ % ที่แนะนำและแผนซื้อทั้งเดือน"],
    ["ตลาดแต่ละประเทศ และอุตสาหกรรมขาขึ้น/ขาลง", false, "จำลอง"],
    ["ข้อมูลการเงินและพอร์ตที่คุณกรอก", true, "ของคุณเอง เก็บในเครื่องนี้"],
  ];
  return (
    <>
      <SectionTitle title="ข้อมูลไหนจริง ข้อมูลไหนจำลอง" subtitle={live ? "ตอนนี้ใช้โหมดข้อมูลจริง" : "ตอนนี้ใช้โหมดจำลอง"} />
      <Card>
        {rows.map(([what, real, how], i) => (
          <View key={what} className={`flex-row items-start py-2 ${i ? "border-t border-zinc-200/70 dark:border-night-line" : ""}`}>
            <View className="flex-1 pr-2">
              <Text className="text-sm font-semibold text-ink dark:text-white">{what}</Text>
              <Text className="text-xs leading-5 text-ink-soft dark:text-zinc-400">{how}</Text>
            </View>
            <DataTag real={real} />
          </View>
        ))}
        <Text className="mt-2 text-xs leading-5 text-ink-soft dark:text-zinc-500">ทุกราคาในแอปมีป้าย “จริง” หรือ “จำลอง” กำกับไว้</Text>
      </Card>
    </>
  );
}
