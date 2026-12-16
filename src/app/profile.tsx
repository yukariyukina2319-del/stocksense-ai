import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Screen } from "@/components/Screen";
import { useSettings } from "@/context/SettingsContext";
import { GOAL_LABEL, RISK_LABEL, type Goal, type InvestorProfile, type Risk } from "@/utils/allocation";

const num = (s: string) => Math.max(0, Number(s.replace(/[^0-9.]/g, "")) || 0);
const YEARS = [1, 3, 5, 10, 20];

export default function ProfileScreen() {
  const { profile, saveProfile } = useSettings();
  const [form, setForm] = useState({
    spareCash: profile.spareCash ? String(profile.spareCash) : "",
    monthlyInvest: profile.monthlyInvest ? String(profile.monthlyInvest) : "",
    monthlyExpense: profile.monthlyExpense ? String(profile.monthlyExpense) : "",
    emergencyFund: profile.emergencyFund ? String(profile.emergencyFund) : "",
  });
  const [goal, setGoal] = useState<Goal>(profile.goal);
  const [risk, setRisk] = useState<Risk>(profile.risk);
  const [years, setYears] = useState(profile.years);

  const save = () => {
    const p: InvestorProfile = {
      spareCash: num(form.spareCash),
      monthlyInvest: num(form.monthlyInvest),
      monthlyExpense: num(form.monthlyExpense),
      emergencyFund: num(form.emergencyFund),
      goal,
      risk,
      years,
    };
    saveProfile(p);
    if (router.canGoBack()) router.back();
    else router.replace("/portfolio");
  };

  const field = (key: keyof typeof form, label: string, hint: string) => (
    <View className="mb-4">
      <Text className="text-[15px] font-semibold text-ink dark:text-white">{label}</Text>
      <Text className="mb-1.5 mt-0.5 text-xs leading-5 text-ink-soft dark:text-zinc-400">{hint}</Text>
      <View className="flex-row items-center rounded-xl bg-zinc-50 px-4 dark:bg-night-card">
        <Text className="mr-1 text-base text-ink-soft">฿</Text>
        <TextInput
          value={form[key]}
          onChangeText={(t) => setForm((f) => ({ ...f, [key]: t }))}
          keyboardType="number-pad"
          placeholder="0"
          placeholderTextColor="#A1A1AA"
          className="flex-1 py-3 text-base text-ink dark:text-white"
        />
      </View>
    </View>
  );

  return (
    <Screen>
      <View className="flex-row items-center pb-1 pt-4">
        <Text className="flex-1 text-[28px] font-bold text-ink dark:text-white">ข้อมูลการเงินของฉัน</Text>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/portfolio"))} hitSlop={10} accessibilityLabel="ปิด">
          <Ionicons name="close" size={26} color="#71717A" />
        </Pressable>
      </View>
      <Text className="mb-6 text-sm leading-6 text-ink-soft dark:text-zinc-400">
        ใช้คำนวณว่าควรแบ่งเงินไปลงทุนแต่ละแบบเท่าไหร่ ข้อมูลเก็บในเครื่องนี้เท่านั้น
      </Text>

      {field("spareCash", "เงินเย็นที่พร้อมลงทุนตอนนี้", "เงินก้อนที่ไม่ต้องใช้อย่างน้อย 1–3 ปี (ไม่รวมเงินสำรองฉุกเฉิน)")}
      {field("monthlyInvest", "ลงทุนเพิ่มได้ต่อเดือน", "เงินที่เหลือหลังหักค่าใช้จ่ายแล้ว ตั้งใจเอาไปลงทุนทุกเดือน")}
      {field("monthlyExpense", "ค่าใช้จ่ายต่อเดือน", "ใช้คำนวณเงินสำรองฉุกเฉิน (6 เท่าของค่าใช้จ่าย)")}
      {field("emergencyFund", "เงินสำรองฉุกเฉินที่มีแล้ว", "เงินฝากที่กันไว้ใช้ยามจำเป็น เช่น ตกงาน เจ็บป่วย")}

      <Text className="mb-2 mt-2 text-[15px] font-semibold text-ink dark:text-white">เป้าหมายการลงทุน</Text>
      {(Object.keys(GOAL_LABEL) as Goal[]).map((g) => (
        <Option key={g} label={GOAL_LABEL[g]} on={goal === g} onPress={() => setGoal(g)} />
      ))}

      <Text className="mb-2 mt-5 text-[15px] font-semibold text-ink dark:text-white">จะใช้เงินก้อนนี้ในอีกกี่ปี</Text>
      <View className="flex-row flex-wrap">
        {YEARS.map((y) => (
          <Pressable
            key={y}
            onPress={() => setYears(y)}
            className={`mb-2 mr-2 rounded-full px-4 py-2 ${years === y ? "bg-zinc-900 dark:bg-white" : "bg-zinc-100 dark:bg-night-card"}`}
          >
            <Text className={`text-sm font-semibold ${years === y ? "text-white dark:text-zinc-900" : "text-ink dark:text-zinc-200"}`}>
              {y === 20 ? "20+ ปี" : `${y} ปี`}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text className="mb-2 mt-5 text-[15px] font-semibold text-ink dark:text-white">รับความผันผวนได้แค่ไหน</Text>
      {(Object.keys(RISK_LABEL) as Risk[]).map((r) => (
        <Option key={r} label={RISK_LABEL[r]} on={risk === r} onPress={() => setRisk(r)} />
      ))}

      <Pressable onPress={save} className="mt-6 items-center rounded-2xl bg-zinc-900 py-4 active:opacity-80 dark:bg-white">
        <Text className="text-base font-bold text-white dark:text-zinc-900">บันทึกและดูแผน</Text>
      </Pressable>
      <Text className="mt-4 text-xs leading-5 text-ink-soft dark:text-zinc-500">
        ข้อมูลและการวิเคราะห์จัดทำขึ้นเพื่อการศึกษาและทำความเข้าใจกลไกตลาดเท่านั้น ไม่ใช่คำแนะนำในการซื้อขายหลักทรัพย์
      </Text>
    </Screen>
  );
}

function Option({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className={`mb-2 flex-row items-center rounded-xl px-4 py-3 ${on ? "border-2 border-zinc-900 dark:border-white" : "border border-zinc-200 dark:border-night-line"}`}
    >
      <Ionicons name={on ? "radio-button-on" : "radio-button-off"} size={18} color={on ? "#71717A" : "#A1A1AA"} />
      <Text className="ml-3 flex-1 text-[15px] leading-6 text-ink dark:text-zinc-200">{label}</Text>
    </Pressable>
  );
}
