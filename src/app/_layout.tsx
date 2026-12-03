// @ts-nocheck
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { useFonts, Tektur_700Bold, Tektur_900Black } from "@expo-google-fonts/tektur";
import { useFonts as useFontsOrbitron, Orbitron_700Bold } from "@expo-google-fonts/orbitron";
import { useFonts as useFontsNoto, NotoSans_400Regular, NotoSans_700Bold } from "@expo-google-fonts/noto-sans";
import { colors } from "../theme";
import { AuthProvider, useAuth } from "../lib/auth";

function Inner() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      {user ? (
        <>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="game/[id]" options={{ title: "Матч" }} />
        </>
      ) : (
        <Stack.Screen name="login" options={{ headerShown: false }} />
      )}
    </Stack>
  );
}

export default function RootLayout() {
  const [loadedTektur] = useFonts({ Tektur_700Bold, Tektur_900Black });
  const [loadedOrbitron] = useFontsOrbitron({ Orbitron_700Bold });
  const [loadedNoto] = useFontsNoto({ NotoSans_400Regular, NotoSans_700Bold });
  if (!loadedTektur || !loadedOrbitron || !loadedNoto) return null;
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Inner />
    </AuthProvider>
  );
}

