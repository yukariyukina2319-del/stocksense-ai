import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "nativewind";
import { Appearance, Platform } from "react-native";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_WATCHLIST } from "@/data/stocks";
import { DEFAULT_LLM_MODEL, createRepository, type ApiKeys, type DataSourceMode, type Repository, type StockProviderId } from "@/services";
import { getSecret, setSecret } from "@/services/secureStore";
import type { Holding } from "@/utils/advisor";
import type { BuyLogEntry } from "@/utils/monthPlan";
import { DEFAULT_PROFILE, type InvestorProfile, type OtherAsset } from "@/utils/allocation";

export type ThemeMode = "system" | "light" | "dark";

interface Prefs {
  themeMode: ThemeMode;
  beginnerMode: boolean;
  dataSource: DataSourceMode;
  stockProvider: StockProviderId;
  llmModel: string;
  watchlist: string[];
  alertSymbols: string[];
  seenOnboarding: boolean;
  holdings: Holding[];
  monthlyBudget: number;
  profile: InvestorProfile;
  profileSet: boolean;
  otherAssets: OtherAsset[];
  liveQuotes: boolean;
  buyLog: BuyLogEntry[];
  /** budget used for each month (YYYY-MM), so leftovers can carry over */
  monthBudgets: Record<string, number>;
  /** manual +/- to this month's budget */
  budgetAdjust: Record<string, number>;
}

const DEFAULT_PREFS: Prefs = {
  themeMode: "system",
  beginnerMode: true,
  dataSource: "mock",
  stockProvider: "finnhub",
  llmModel: DEFAULT_LLM_MODEL,
  watchlist: DEFAULT_WATCHLIST,
  alertSymbols: DEFAULT_WATCHLIST,
  seenOnboarding: false,
  holdings: [],
  monthlyBudget: 10000,
  profile: DEFAULT_PROFILE,
  profileSet: false,
  otherAssets: [],
  liveQuotes: false,
  buyLog: [],
  monthBudgets: {},
  budgetAdjust: {},
};

const EMPTY_KEYS: ApiKeys = { finnhub: "", alphaVantage: "", anthropic: "" };
const PREFS_KEY = "stocksense:prefs:v1";
const SECRET_IDS: Record<keyof ApiKeys, string> = {
  finnhub: "stocksense_finnhub_key",
  alphaVantage: "stocksense_alphavantage_key",
  anthropic: "stocksense_anthropic_key",
};

interface SettingsValue extends Prefs {
  ready: boolean;
  keys: ApiKeys;
  isDark: boolean;
  repository: Repository;
  update: (patch: Partial<Prefs>) => void;
  saveKeys: (keys: ApiKeys) => Promise<void>;
  toggleWatch: (symbol: string) => void;
  toggleAlert: (symbol: string) => void;
  setHolding: (h: Holding) => void;
  removeHolding: (symbol: string) => void;
  saveProfile: (p: InvestorProfile) => void;
  saveOtherAsset: (a: OtherAsset) => void;
  removeOtherAsset: (id: string) => void;
}

const SettingsContext = createContext<SettingsValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [keys, setKeys] = useState<ApiKeys>(EMPTY_KEYS);
  const [ready, setReady] = useState(false);
  const { colorScheme, setColorScheme } = useColorScheme();

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(PREFS_KEY);
        if (raw) setPrefs({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) });
        const [finnhub, alphaVantage, anthropic] = await Promise.all([
          getSecret(SECRET_IDS.finnhub),
          getSecret(SECRET_IDS.alphaVantage),
          getSecret(SECRET_IDS.anthropic),
        ]);
        setKeys({ finnhub, alphaVantage, anthropic });
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (Platform.OS !== "web") {
      setColorScheme(prefs.themeMode);
      return;
    }
    // Web preview: class-based dark mode needs an explicit value (it puts `dark` on <html>).
    const apply = () =>
      setColorScheme(prefs.themeMode === "system" ? (Appearance.getColorScheme() === "dark" ? "dark" : "light") : prefs.themeMode);
    apply();
    if (prefs.themeMode !== "system") return;
    const sub = Appearance.addChangeListener(apply);
    return () => sub.remove();
  }, [prefs.themeMode, setColorScheme]);

  const persist = useCallback((next: Prefs) => {
    AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);

  const update = useCallback(
    (patch: Partial<Prefs>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const saveKeys = useCallback(async (next: ApiKeys) => {
    await Promise.all(
      (Object.keys(SECRET_IDS) as (keyof ApiKeys)[]).map((k) => setSecret(SECRET_IDS[k], next[k].trim())),
    );
    setKeys({ finnhub: next.finnhub.trim(), alphaVantage: next.alphaVantage.trim(), anthropic: next.anthropic.trim() });
  }, []);

  const toggleIn = useCallback(
    (field: "watchlist" | "alertSymbols", symbol: string) => {
      setPrefs((prev) => {
        const list = prev[field];
        const next = { ...prev, [field]: list.includes(symbol) ? list.filter((s) => s !== symbol) : [...list, symbol] };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const repository = useMemo(
    () =>
      createRepository({
        mode: prefs.dataSource,
        stockProvider: prefs.stockProvider,
        llmModel: prefs.llmModel || DEFAULT_LLM_MODEL,
        keys,
      }),
    [prefs.dataSource, prefs.stockProvider, prefs.llmModel, keys],
  );

  const value: SettingsValue = {
    ...prefs,
    ready,
    keys,
    isDark: colorScheme === "dark",
    repository,
    update,
    saveKeys,
    toggleWatch: (s) => toggleIn("watchlist", s),
    toggleAlert: (s) => toggleIn("alertSymbols", s),
    setHolding: (h) => update({ holdings: [...prefs.holdings.filter((x) => x.symbol !== h.symbol), h] }),
    removeHolding: (sym) => update({ holdings: prefs.holdings.filter((x) => x.symbol !== sym) }),
    saveProfile: (p) => update({ profile: p, profileSet: true, monthlyBudget: p.monthlyInvest }),
    saveOtherAsset: (a) => update({ otherAssets: [...prefs.otherAssets.filter((x) => x.id !== a.id), a] }),
    removeOtherAsset: (id) => update({ otherAssets: prefs.otherAssets.filter((x) => x.id !== id) }),
  };

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
