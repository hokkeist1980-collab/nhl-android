import React from "react";
import { SliderSwitch } from "./SliderSwitch";
import { useTheme, type ThemeMode } from "../theme";
import { useI18n } from "../i18n";

export function ThemeSwitch() {
  const { mode, setMode } = useTheme();
  const { t } = useI18n();
  return (
    <SliderSwitch<ThemeMode>
      options={[
        { value: "dark", label: "\u263E", accessibilityLabel: t("theme.dark") },
        { value: "light", label: "\u2600", accessibilityLabel: t("theme.light") },
      ]}
      value={mode}
      onChange={setMode}
      slotWidth={36}
    />
  );
}
