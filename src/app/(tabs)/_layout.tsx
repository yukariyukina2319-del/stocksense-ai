import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router/js-tabs";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSettings } from "@/context/SettingsContext";

type IconName = keyof typeof Ionicons.glyphMap;

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: "index", title: "หน้าหลัก", icon: "home-outline", iconActive: "home" },
  { name: "explore", title: "ค้นหา", icon: "search-outline", iconActive: "search" },
  { name: "news", title: "ฟีดข่าว", icon: "newspaper-outline", iconActive: "newspaper" },
  { name: "learn", title: "โหมดมือใหม่", icon: "school-outline", iconActive: "school" },
];

export default function TabLayout() {
  const { isDark } = useSettings();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#3B6EF6",
        tabBarInactiveTintColor: isDark ? "#64748B" : "#94A3B8",
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600", lineHeight: 20 },
        tabBarStyle: {
          backgroundColor: isDark ? "#141C2F" : "#FFFFFF",
          borderTopColor: isDark ? "#1F2A40" : "#E2E8F0",
          height: 72 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 10,
        },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused, size }) => <Ionicons name={focused ? t.iconActive : t.icon} size={size} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
