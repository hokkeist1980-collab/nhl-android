import React, { useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../theme";

export type SliderSwitchOption<T extends string> = {
  value: T;
  label: string;
  accessibilityLabel: string;
};

type SliderSwitchProps<T extends string> = {
  options: [SliderSwitchOption<T>, SliderSwitchOption<T>];
  value: T;
  onChange: (value: T) => void;
  slotWidth?: number;
  height?: number;
};

/**
 * Двухпозиционный ползунковый переключатель: подписи находятся внутри
 * дорожки, активная половина подсвечивается движущимся бегунком.
 */
export function SliderSwitch<T extends string>({
  options,
  value,
  onChange,
  slotWidth = 44,
  height = 30,
}: SliderSwitchProps<T>) {
  const { colors } = useTheme();
  const index = options[0].value === value ? 0 : 1;
  const [anim] = useState(() => new Animated.Value(index));

  useEffect(() => {
    Animated.spring(anim, {
      toValue: index,
      useNativeDriver: true,
      friction: 7,
      tension: 90,
    }).start();
  }, [anim, index]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, slotWidth],
  });

  return (
    <View
      style={[
        styles.track,
        {
          width: slotWidth * 2,
          height,
          borderRadius: height / 2,
          borderColor: colors.stroke,
          backgroundColor: colors.panel2,
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            width: slotWidth,
            height,
            borderRadius: height / 2,
            backgroundColor: colors.accent,
            transform: [{ translateX }],
          },
        ]}
      />
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.slot, { width: slotWidth, height }]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.accessibilityLabel}
            hitSlop={4}
          >
            <Text
              numberOfLines={1}
              style={[styles.label, { color: active ? "#FFFFFF" : colors.muted }]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  thumb: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  slot: {
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
});
