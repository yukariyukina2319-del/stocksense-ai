import "../../global.css";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { LIVE_REFRESH_MS, refreshQuotes } from "@/services/liveQuotes";
import { PICK_SYMBOLS } from "@/utils/allocation";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GlossaryProvider } from "@/context/GlossaryContext";
import { SettingsProvider, useSettings } from "@/context/SettingsContext";

function LiveQuotesRunner() {
  const { liveQuotes, watchlist, holdings } = useSettings();
  const syms = Array.from(new Set([...holdings.map((h) => h.symbol), ...watchlist, ...PICK_SYMBOLS, "XAU", "USDTHB", "JPYTHB"]));
  const key = syms.join(",");
  useEffect(() => {
    if (!liveQuotes) return;
    refreshQuotes(syms);
    const t = setInterval(() => refreshQuotes(syms), LIVE_REFRESH_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveQuotes, key]);
  return null;
}

function ThemedStack() {
  const { isDark } = useSettings();
  const base = isDark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: isDark ? "#0A0A0A" : "#FAFAFA", card: isDark ? "#171717" : "#FFFFFF", primary: "#52525B" },
  };
  return (
    <ThemeProvider value={theme}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <LiveQuotesRunner />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="stock/[symbol]" />
        <Stack.Screen name="alerts" />
        <Stack.Screen name="settings" options={{ presentation: "modal" }} />
        <Stack.Screen name="profile" options={{ presentation: "modal" }} />
        <Stack.Screen name="holdings" options={{ presentation: "modal" }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SettingsProvider>
          <GlossaryProvider>
            <ThemedStack />
          </GlossaryProvider>
        </SettingsProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
