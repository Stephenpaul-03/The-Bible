import React from "react";
import { dismissAllMenus, dismissMenusOutside } from "@/components/menuDismissal";
import { StartupGate } from "@/src/home/StartupGate";
import { StudyProvider } from "@/src/study/StudyProvider";
import { BibleProvider } from "@/src/bible/BibleProvider";
import { Platform } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import * as NavigationBar from "expo-navigation-bar";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "react-native-reanimated";
import { ToastProvider } from "@/components/toast/ToastProvider";
import { TabBarProvider } from "@/components/tabbar/TabBarContext";
import { AppThemeProvider, useAppTheme } from "@/hooks/use-app-theme";
import { ThemeModeProvider, useThemeMode } from "@/hooks/use-theme-mode";
import { InterfacePreferencesProvider } from "@/hooks/use-interface-preferences";
import { AppLanguageProvider } from "@/src/i18n/AppLanguageProvider";
import { AppNavigator } from "@/navigation/AppNavigator";
import { getPaperTheme, getNavigationTheme } from "@/theme";
import { useAppFonts } from "@/theme/typography";

function AppContent() {
  useAppFonts();
  React.useEffect(() => {
    if (Platform.OS === 'android' || Platform.OS === 'ios') {
      void import('expo-screen-orientation').then(orientation =>
        orientation.lockAsync(orientation.OrientationLock.PORTRAIT_UP)
      ).catch(() => {});
    }
  }, []);
  const { mode } = useThemeMode();
  const { themeId, trueBlack } = useAppTheme();
  const theme = React.useMemo(() => {
    return getPaperTheme({ mode, themeId, trueBlack });
  }, [mode, themeId, trueBlack]);
  React.useEffect(() => {
    if (Platform.OS === "android") void NavigationBar.setButtonStyleAsync(theme.dark ? "light" : "dark").catch(() => {});
  }, [theme.dark]);
  return <GestureHandlerRootView onStartShouldSetResponderCapture={event => { dismissMenusOutside({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY }); return false; }} style={{ flex: 1, backgroundColor: theme.colors.background }}>
    <SafeAreaProvider><KeyboardProvider><BibleProvider><StudyProvider><TabBarProvider><PaperProvider theme={theme}>
      <StartupGate><NavigationContainer onStateChange={dismissAllMenus} theme={getNavigationTheme(theme)}>
        <ToastProvider><AppNavigator /></ToastProvider>
      </NavigationContainer></StartupGate>
      <StatusBar style={theme.dark ? "light" : "dark"} />
    </PaperProvider></TabBarProvider></StudyProvider></BibleProvider></KeyboardProvider></SafeAreaProvider>
  </GestureHandlerRootView>;
}
export default function App() {
  return <ThemeModeProvider><AppThemeProvider><InterfacePreferencesProvider><AppLanguageProvider><AppContent /></AppLanguageProvider></InterfacePreferencesProvider></AppThemeProvider></ThemeModeProvider>;
}
