import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import { useI18n } from "./index";

export function LanguageSwitch() {
  const { lang, setLang } = useI18n();
  const isRu = lang === "ru";

  return (
    <View style={styles.pill}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: isRu }}
        accessibilityLabel="Русский"
        onPress={() => setLang("ru")}
        style={[styles.btn, isRu && styles.btnActive]}
      >
        <Text style={[styles.text, isRu && styles.textActive]}>RU</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: !isRu }}
        accessibilityLabel="English"
        onPress={() => setLang("en")}
        style={[styles.btn, !isRu && styles.btnActive]}
      >
        <Text style={[styles.text, !isRu && styles.textActive]}>EN</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.stroke,
    overflow: "hidden",
  },
  btn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: "transparent",
  },
  btnActive: {
    backgroundColor: colors.accent,
  },
  text: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700",
  },
  textActive: {
    color: "#fff",
  },
});
