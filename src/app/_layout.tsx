import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts, Tektur_700Bold, Tektur_900Black } from "@expo-google-fonts/tektur";
import { colors } from "../theme";

export default function RootLayout() {
  const [loaded] = useFonts({ Tektur_700Bold, Tektur_900Black });
  if (!loaded) return null;
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="game/[id]" options={{ title: "�?���'��" }} />
      </Stack>
    </>
  );
}
