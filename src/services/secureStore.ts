import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * API keys are stored in the device keychain/keystore (expo-secure-store).
 * On web (preview only) we fall back to AsyncStorage/localStorage.
 */
export async function getSecret(key: string): Promise<string> {
  try {
    if (Platform.OS === "web") return (await AsyncStorage.getItem(`secret:${key}`)) ?? "";
    return (await SecureStore.getItemAsync(key)) ?? "";
  } catch {
    return "";
  }
}

export async function setSecret(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    if (value) await AsyncStorage.setItem(`secret:${key}`, value);
    else await AsyncStorage.removeItem(`secret:${key}`);
    return;
  }
  if (value) await SecureStore.setItemAsync(key, value);
  else await SecureStore.deleteItemAsync(key);
}
