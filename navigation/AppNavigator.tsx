import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "react-native-paper";
import { View } from "react-native";
import { useMotionEnabled } from "@/components/animations/Motion";
import { MainScreen } from "@/src/screens/MainScreen";
import { SettingsScreen } from "@/src/settings/SettingsScreen";
import type { RootParamList } from "./types";
import { ReaderScreen } from "@/src/screens/ReaderScreen";
import { LibraryScreen } from "@/src/screens/LibraryScreen";
import { StudyLabelsScreen } from "@/src/settings/StudyLabelsScreen";
import { useBible } from "@/src/bible/BibleProvider";
import { OnboardingScreen } from "@/src/onboarding/OnboardingScreen";
const Stack = createNativeStackNavigator<RootParamList>();
export function AppNavigator() {
  const theme = useTheme();
  const motion = useMotionEnabled();
  const { ready, onboardingRequired } = useBible();
  if (!ready) return <View style={{ flex: 1, backgroundColor: theme.colors.background }} />;
  if (onboardingRequired) return <OnboardingScreen />;
  return <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background }, animation: motion ? "slide_from_right" : "none" }}>
    <Stack.Screen name="Main" component={MainScreen} />
    <Stack.Screen name="Reader" component={ReaderScreen} />
    <Stack.Screen name="Library" component={LibraryScreen} />
    <Stack.Screen name="StudyLabels" component={StudyLabelsScreen} />
    <Stack.Screen name="Settings" component={SettingsScreen} />
  </Stack.Navigator>;
}
