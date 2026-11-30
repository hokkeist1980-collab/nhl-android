import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts, Tektur_700Bold, Tektur_900Black } from "@expo-google-fonts/tektur";
import { useFonts as useFontsOrbitron, Orbitron_700Bold } from "@expo-google-fonts/orbitron";
import { useFonts as useFontsNoto, NotoSans_400Regular, NotoSans_700Bold } from "@expo-google-fonts/noto-sans";
import { colors } from "../theme";

export default function RootLayout() {
  const [loadedTektur] = useFonts({ Tektur_700Bold, Tektur_900Black });
  const [loadedOrbitron] = useFontsOrbitron({ Orbitron_700Bold });
  const [loadedNoto] = useFontsNoto({ NotoSans_400Regular, NotoSans_700Bold });
  if (!loadedTektur || !loadedOrbitron || !loadedNoto) return null;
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
        <Stack.Screen name="game/[id]" options={{ title: "Матч" }} />
      </Stack>
    </>
  );
}
