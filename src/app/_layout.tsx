import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { PowerSyncContext } from "@powersync/react-native";
import { db, setupPowerSync } from "../../database/setup";
import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { EnvtoryColors } from "@/constants/envtoryTheme";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    setupPowerSync().catch(console.error);
  }, []);

  return (
    <PowerSyncContext.Provider value={db}>
      <ThemeProvider value={DarkTheme}>
        <AnimatedSplashOverlay />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: EnvtoryColors.surface },
            headerTintColor: EnvtoryColors.text,
            headerTitleStyle: { fontWeight: "900" },
            contentStyle: { backgroundColor: EnvtoryColors.bg },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="grade" options={{ title: "Live Grading" }} />
          <Stack.Screen name="bundles" options={{ title: "Packet Station" }} />
        </Stack>
      </ThemeProvider>
    </PowerSyncContext.Provider>
  );
}
