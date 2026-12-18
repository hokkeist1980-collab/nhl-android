import React from "react";
import { SliderSwitch } from "../components/SliderSwitch";
import { useI18n, type Lang } from "./index";

export function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();

  return (
    <SliderSwitch<Lang>
      options={[
        { value: "ru", label: "RU", accessibilityLabel: t("language.ru") },
        { value: "en", label: "EN", accessibilityLabel: t("language.en") },
      ]}
      value={lang}
      onChange={setLang}
      slotWidth={36}
    />
  );
}
