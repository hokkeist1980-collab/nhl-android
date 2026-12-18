import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { useFavorites } from "../favorites";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";

const FLAG_ON = "#00FF00";

export function FavoriteFlag({ gameId, style }: { gameId: number; style?: StyleProp<ViewStyle> }) {
  const { favoriteGames, toggleGame } = useFavorites();
  const { t } = useI18n();
  const { colors } = useTheme();
  const active = favoriteGames.has(gameId);
  const [lit] = useState(() => new Animated.Value(active ? 1 : 0));
  const [pop] = useState(() => new Animated.Value(1));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      lit.setValue(active ? 1 : 0);
      pop.setValue(1);
      return;
    }
    if (active) {
      Animated.parallel([
        Animated.timing(lit, { toValue: 1, duration: 220, useNativeDriver: false }),
        Animated.sequence([
          Animated.timing(pop, { toValue: 1.5, duration: 140, useNativeDriver: true }),
          Animated.spring(pop, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }),
        ]),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(lit, { toValue: 0, duration: 180, useNativeDriver: false }),
        Animated.sequence([
          Animated.timing(pop, { toValue: 0.82, duration: 90, useNativeDriver: true }),
          Animated.spring(pop, { toValue: 1, friction: 5, tension: 180, useNativeDriver: true }),
        ]),
      ]).start();
    }
  }, [active, lit, pop]);

  const color = lit.interpolate({ inputRange: [0, 1], outputRange: [colors.muted, FLAG_ON] });
  const label = active ? t("favorites.removeGame") : t("favorites.addGame");

  return (
    <Pressable
      onPress={() => toggleGame(gameId)}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
      hitSlop={6}
      style={[styles.button, style]}
    >
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Animated.Text
          style={[
            styles.icon,
            active && styles.flagGlow,
            { color },
          ]}
        >
          {"\u2691"}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },
  icon: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "900",
  },
  flagGlow: {
    textShadowColor: "rgba(0,150,0,0.55)",
    textShadowRadius: 5,
  },
});
