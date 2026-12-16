import React from "react";
import { Platform, Text, type TextProps } from "react-native";
import { useGlossary } from "@/context/GlossaryContext";
import { useSettings } from "@/context/SettingsContext";
import { findTerm } from "@/data/glossary";

const MARKER = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

const termStyle = (isDark: boolean) => ({
  textDecorationLine: "underline" as const,
  // iOS & web support dashed underlines; Android falls back to a solid underline.
  textDecorationStyle: Platform.OS === "android" ? ("solid" as const) : ("dashed" as const),
  textDecorationColor: isDark ? "#A1A1AA" : "#71717A",
  color: isDark ? "#FAFAFA" : "#18181B",
  fontWeight: "600" as const,
});

/** Inline glossary word. Dashed underline + tap to define when Beginner Mode is on. */
export function Term({ id, children, className }: { id: string; children?: React.ReactNode; className?: string }) {
  const { beginnerMode, isDark } = useSettings();
  const { showTerm } = useGlossary();
  const label = children ?? findTerm(id)?.term ?? id;
  if (!beginnerMode) return <Text className={className}>{label}</Text>;
  return (
    <Text
      className={className}
      style={termStyle(isDark)}
      onPress={() => showTerm(id)}
      accessibilityRole="button"
      accessibilityHint="แตะเพื่อดูความหมาย"
      suppressHighlighting={false}
    >
      {label}
    </Text>
  );
}

/** Renders text containing [[termId|label]] markers as tappable glossary words. */
export function RichText({ text, className, ...rest }: { text: string; className?: string } & TextProps) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(MARKER)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    parts.push(
      <Term key={`t${key++}`} id={match[1]}>
        {match[2] ?? findTerm(match[1])?.term ?? match[1]}
      </Term>,
    );
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return (
    <Text className={className} {...rest}>
      {parts}
    </Text>
  );
}
