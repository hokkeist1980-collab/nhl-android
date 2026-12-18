import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { useFonts, Tektur_700Bold, Tektur_900Black } from "@expo-google-fonts/tektur";
import { useFonts as useFontsOrbitron, Orbitron_700Bold } from "@expo-google-fonts/orbitron";
import { useFonts as useFontsNoto, NotoSans_400Regular, NotoSans_700Bold } from "@expo-google-fonts/noto-sans";
import { ThemeProvider, useTheme } from "../theme";
import { FavoritesProvider } from "../favorites";
import { AuthProvider, useAuth } from "../lib/auth";
import { LanguageProvider, useI18n } from "../i18n";

function Inner() {
  const { loading } = useAuth();
  const { t } = useI18n();
  const { colors, isDark } = useTheme();
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  // Schedule and game details are public NHL data and stay available without
  // an account. The account only unlocks profile-backed features and login is
  // opened from the home screen header.
  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="game/[id]" options={{ title: t("game.title") }} />
        <Stack.Screen name="standings" options={{ title: t("standings.title") }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loadedTektur] = useFonts({ Tektur_700Bold, Tektur_900Black });
  const [loadedOrbitron] = useFontsOrbitron({ Orbitron_700Bold });
  const [loadedNoto] = useFontsNoto({ NotoSans_400Regular, NotoSans_700Bold });
  if (!loadedTektur || !loadedOrbitron || !loadedNoto) return null;
  return (
    <ThemeProvider>
      <FavoritesProvider>
        <LanguageProvider>
          <AuthProvider>
            <Inner />
          </AuthProvider>
        </LanguageProvider>
      </FavoritesProvider>
    </ThemeProvider>
  );
}
