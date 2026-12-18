import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { useFavorites } from "../favorites";
import { useI18n } from "../i18n";

const STAR_OFF = "#C9D4DF";
const STAR_ON = "#FF4500";

export function FavoriteStar({ teamAbbrev, style }: { teamAbbrev: string; style?: StyleProp<ViewStyle> }) {
  const { favoriteTeams, toggleTeam } = useFavorites();
  const { t } = useI18n();
  const active = favoriteTeams.has(teamAbbrev);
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

  const color = lit.interpolate({ inputRange: [0, 1], outputRange: [STAR_OFF, STAR_ON] });
  const label = active ? t("favorites.removeTeam", { team: teamAbbrev }) : t("favorites.addTeam", { team: teamAbbrev });

  return (
    <Pressable
      onPress={() => toggleTeam(teamAbbrev)}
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
            active && styles.starGlow,
            { color },
          ]}
        >
          {"\u2605"}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(8,13,19,0.38)",
    zIndex: 5,
  },
  icon: {
    fontSize: 21,
    lineHeight: 25,
    fontWeight: "900",
  },
  starGlow: {
    textShadowColor: STAR_ON,
    textShadowRadius: 7,
  },
});
