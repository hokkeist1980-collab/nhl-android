import { useMemo, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAuth } from "../lib/auth";
import { useI18n } from "../i18n";
import { LanguageSwitch } from "../i18n/LanguageSwitch";
import { ThemeSwitch } from "../components/ThemeSwitch";
import { localizeError } from "@/i18n/errors";
import { useTheme, type Palette } from "../theme";

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, signUp } = useAuth();
  const { t, lang } = useI18n();
  const { colors } = useTheme();
  const st = useMemo(() => createStyles(colors), [colors]);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  async function submit() {
    setErr("");
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@") || password.length < 8) {
      setErr(t("login.validationError"));
      return;
    }
    setBusy(true);
    try {
      if (mode === "in") await signIn(trimmedEmail, password);
      else await signUp(trimmedEmail, password);
      goBack();
    } catch (e: any) {
      setErr(localizeError(e, lang, mode === "in" ? "login" : "register"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={st.safe}>
      <View style={st.switchesRow}>
        <ThemeSwitch />
        <LanguageSwitch />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={st.flex}>
        <View style={st.box}>
          <Text style={st.title}>{t("login.title")}</Text>
          <Text style={st.sub}>{mode === "in" ? t("login.subtitleIn") : t("login.subtitleUp")}</Text>
          <TextInput
            style={st.input}
            placeholder={t("login.emailPlaceholder")}
            placeholderTextColor={colors.placeholder}
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={st.input}
            placeholder={t("login.passwordPlaceholder")}
            placeholderTextColor={colors.placeholder}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            textContentType={mode === "in" ? "password" : "newPassword"}
            secureTextEntry
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
            value={password}
            onChangeText={setPassword}
          />
          {err ? <Text style={st.err}>{err}</Text> : null}
          <Pressable style={[st.btn, busy && st.btnOff]} onPress={() => void submit()} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={st.btnT}>{mode === "in" ? t("login.submitIn") : t("login.submitUp")}</Text>}
          </Pressable>
          <Pressable onPress={() => { setErr(""); setMode(mode === "in" ? "up" : "in"); }} style={st.link}>
            <Text style={st.linkT}>{mode === "in" ? t("login.toggleToUp") : t("login.toggleToIn")}</Text>
          </Pressable>
          <Pressable onPress={goBack} style={st.link}>
            <Text style={st.linkT}>{t("login.continueGuest")}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (c: Palette) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  switchesRow: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingTop: 8 },
  flex: { flex: 1, justifyContent: "center", padding: 24 },
  box: { gap: 12 },
  title: { color: c.text, fontSize: 28, fontWeight: "800", textAlign: "center" },
  sub: { color: c.muted, textAlign: "center", marginBottom: 8 },
  input: { borderWidth: 1, borderColor: c.inputBorder, borderRadius: 12, padding: 14, color: c.text, fontSize: 16 },
  err: { color: c.loss, fontSize: 13 },
  btn: { backgroundColor: c.accent, borderRadius: 12, padding: 16, alignItems: "center", marginTop: 4 },
  btnOff: { opacity: 0.7 },
  btnT: { color: "#fff", fontWeight: "700", fontSize: 16 },
  link: { padding: 12, alignItems: "center" },
  linkT: { color: c.ice },
});
