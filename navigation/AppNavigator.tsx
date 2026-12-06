import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "react-native-paper";
import { useMotionEnabled } from "@/components/animations/Motion";
import { MainScreen } from "@/src/screens/MainScreen";
import { SettingsScreen } from "@/src/settings/SettingsScreen";
import type { RootParamList } from "./types";
import { ReaderScreen } from "@/src/screens/ReaderScreen";
import { LibraryScreen } from "@/src/screens/LibraryScreen";
import { StudyLabelsScreen } from "@/src/settings/StudyLabelsScreen";
const Stack = createNativeStackNavigator<RootParamList>();
export function AppNavigator() {
  const theme = useTheme();
  const motion = useMotionEnabled();
  return <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background }, animation: motion ? "slide_from_right" : "none" }}>
    <Stack.Screen name="Main" component={MainScreen} />
    <Stack.Screen name="Reader" component={ReaderScreen} />
    <Stack.Screen name="Library" component={LibraryScreen} />
    <Stack.Screen name="StudyLabels" component={StudyLabelsScreen} />
    <Stack.Screen name="Settings" component={SettingsScreen} />
  </Stack.Navigator>;
}
