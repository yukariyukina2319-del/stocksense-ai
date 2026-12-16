import React, { useEffect, useRef, useState } from "react";
import { Animated, Dimensions, Modal, PanResponder, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSettings } from "@/context/SettingsContext";

const SCREEN_H = Dimensions.get("window").height;

/**
 * Lightweight Bottom Sheet: slides up from the bottom, drag the handle down or tap outside to close.
 * Built on Modal + Animated so it works in Expo Go without extra native modules.
 */
export function BottomSheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { isDark } = useSettings();
  const [mounted, setMounted] = useState(visible);
  const translateY = useRef(new Animated.Value(SCREEN_H)).current;
  const backdrop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 180 }),
        Animated.timing(backdrop, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(translateY, { toValue: SCREEN_H, duration: 220, useNativeDriver: true }),
        Animated.timing(backdrop, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const drag = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => g.dy > 4,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 120 || g.vy > 1.2) closeRef.current();
        else Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
      },
    }),
  ).current;

  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 justify-end">
        <Animated.View style={{ opacity: backdrop, position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)" }}>
          <Pressable className="flex-1" onPress={onClose} accessibilityLabel="ปิดหน้าต่าง" />
        </Animated.View>
        <Animated.View
          style={{
            transform: [{ translateY }],
            maxHeight: SCREEN_H * 0.88,
            paddingBottom: insets.bottom + 12,
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            backgroundColor: isDark ? "#141C2F" : "#FFFFFF",
          }}
        >
          <View {...drag.panHandlers} className="items-center pb-2 pt-3">
            <View className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-600" />
          </View>
          <ScrollView className="px-5" contentContainerStyle={{ paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
