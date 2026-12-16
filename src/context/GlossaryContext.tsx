import Ionicons from "@expo/vector-icons/Ionicons";
import React, { createContext, useCallback, useContext, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { findTerm } from "@/data/glossary";
import type { GlossaryTerm } from "@/types";

interface GlossaryValue {
  showTerm: (id: string) => void;
}

const GlossaryContext = createContext<GlossaryValue>({ showTerm: () => undefined });

/** Global "tap-to-define" popup. Any <Term> or [[id]] marker can open it. */
export function GlossaryProvider({ children }: { children: React.ReactNode }) {
  const [term, setTerm] = useState<GlossaryTerm | null>(null);
  const showTerm = useCallback((id: string) => setTerm(findTerm(id) ?? null), []);

  return (
    <GlossaryContext.Provider value={{ showTerm }}>
      {children}
      <Modal visible={term !== null} transparent animationType="fade" onRequestClose={() => setTerm(null)}>
        <Pressable className="flex-1 items-center justify-center bg-black/50 px-6" onPress={() => setTerm(null)}>
          {term && (
            <Pressable
              className="w-full max-w-md rounded-3xl bg-white p-6 dark:bg-night-card"
              onPress={(e) => e.stopPropagation()}
              accessibilityRole="alert"
            >
              <View className="mb-3 flex-row items-center">
                <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-brand-100 dark:bg-brand-700">
                  <Ionicons name="book" size={20} color="#52525B" />
                </View>
                <Text className="flex-1 text-xl font-bold text-ink dark:text-white">{term.term}</Text>
                <Pressable onPress={() => setTerm(null)} hitSlop={12} accessibilityLabel="ปิด">
                  <Ionicons name="close" size={24} color="#A1A1AA" />
                </Pressable>
              </View>
              <Text className="mb-4 text-base leading-7 text-ink dark:text-zinc-100">{term.short}</Text>
              <View className="rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-900/30">
                <Text className="mb-1 text-sm font-bold text-zinc-700 dark:text-zinc-300">💡 เปรียบเทียบง่าย ๆ</Text>
                <Text className="text-base leading-7 text-zinc-900 dark:text-zinc-100">{term.analogy}</Text>
              </View>
              <Pressable
                className="mt-5 items-center rounded-2xl bg-brand-500 py-4 active:opacity-80"
                onPress={() => setTerm(null)}
              >
                <Text className="text-base font-bold text-white">เข้าใจแล้ว 👍</Text>
              </Pressable>
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </GlossaryContext.Provider>
  );
}

export function useGlossary() {
  return useContext(GlossaryContext);
}
