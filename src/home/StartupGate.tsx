import React from 'react';
import color from 'color';
import { Platform, StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';
import * as NavigationBar from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useMotionEnabled } from '@/components/animations/Motion';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useInterfacePreferences } from '@/hooks/use-interface-preferences';
import { useThemeMode } from '@/hooks/use-theme-mode';
import { useBible } from '@/src/bible/BibleProvider';
import { StartupContext } from './startup';
import { VineSplash } from './VineSplash';

// Android defaults to a 400 ms native fade; the vine supplies our only splash animation.
SplashScreen.setOptions({ fade: false, duration: 0 });
void SplashScreen.preventAutoHideAsync().catch(() => {});

export function StartupGate({ children, fontsReady }: { children: React.ReactNode; fontsReady: boolean }) {
  const motion = useMotionEnabled();
  const { isHydrated: accentReady } = useAppTheme();
  const { isHydrated: modeReady } = useThemeMode();
  const { isHydrated: interfaceReady } = useInterfacePreferences();
  const { ready: bibleReady } = useBible();
  const { colors } = useTheme();
  const preferencesReady = accentReady && modeReady && interfaceReady;
  const [laidOut, setLaidOut] = React.useState(false);
  const [animationFinished, setAnimationFinished] = React.useState(false);
  const [startupComplete, setStartupComplete] = React.useState(false);
  const onFinished = React.useCallback(() => setAnimationFinished(true), []);
  const readyToExit = fontsReady && bibleReady;
  const contentReady = startupComplete || (laidOut && preferencesReady && readyToExit && (!motion || animationFinished));
  const backgroundColor = preferencesReady ? colors.primary : colors.background;
  const barStyle = color(contentReady ? colors.background : backgroundColor).isDark() ? 'light' : 'dark';

  React.useEffect(() => {
    if (laidOut && preferencesReady) void SplashScreen.hideAsync().catch(() => {});
  }, [laidOut, preferencesReady]);

  React.useEffect(() => {
    if (contentReady) setStartupComplete(true);
  }, [contentReady]);

  React.useEffect(() => {
    if (Platform.OS === 'android') void NavigationBar.setButtonStyleAsync(barStyle).catch(() => {});
  }, [barStyle]);

  const context = React.useMemo(() => ({ revealed: contentReady, contentReady }), [contentReady]);

  return <StartupContext.Provider value={context}>
    <View style={styles.root} onLayout={() => setLaidOut(true)}>
      <View style={styles.root} pointerEvents={contentReady ? 'auto' : 'none'} aria-hidden={!contentReady}
        accessibilityElementsHidden={!contentReady} importantForAccessibility={contentReady ? 'auto' : 'no-hide-descendants'}>
        {children}
      </View>
      {!contentReady ? <View testID="vine-splash" style={[styles.overlay, { backgroundColor }]}>
        {laidOut && preferencesReady ? <View style={styles.markPosition}>
          <VineSplash color={colors.onPrimary} animate={motion} readyToExit={readyToExit} onFinished={onFinished} />
        </View> : null}
      </View> : null}
    </View>
    <StatusBar style={barStyle} />
  </StartupContext.Provider>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 10 },
  markPosition: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
