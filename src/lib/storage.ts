import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

type WebGlobal = { localStorage?: Storage };

const canUseLocalStorage = () =>
  Platform.OS === "web" &&
  typeof (globalThis as WebGlobal).localStorage !== "undefined";

export async function storageGet(key: string): Promise<string | null> {
  if (canUseLocalStorage()) {
    return (globalThis as WebGlobal).localStorage!.getItem(key);
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    // Fallback for environments where SecureStore is unavailable.
    if (typeof (globalThis as WebGlobal).localStorage !== "undefined") {
      return (globalThis as WebGlobal).localStorage!.getItem(key);
    }
    return null;
  }
}

export async function storageSet(key: string, value: string): Promise<void> {
  if (canUseLocalStorage()) {
    (globalThis as WebGlobal).localStorage!.setItem(key, value);
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    if (typeof (globalThis as WebGlobal).localStorage !== "undefined") {
      (globalThis as WebGlobal).localStorage!.setItem(key, value);
      return;
    }
    throw new Error("No secure storage available");
  }
}

export async function storageDelete(key: string): Promise<void> {
  if (canUseLocalStorage()) {
    (globalThis as WebGlobal).localStorage!.removeItem(key);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    if (typeof (globalThis as WebGlobal).localStorage !== "undefined") {
      (globalThis as WebGlobal).localStorage!.removeItem(key);
    }
  }
}
