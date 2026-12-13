const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loader } = require('../test-support/load-ts.cjs');

test('the app root exposes Bible and Study context to Paper-hosted modal consumers', () => {
  const pass = ({ children }) => React.createElement(React.Fragment, null, children);
  const aliases = {
    'react-native': { View: pass, ActivityIndicator: () => null, Platform: { OS: 'web' }, AppState: {} },
    '@react-native-async-storage/async-storage': { getItem: async () => null, setItem: async () => {} },
    'expo-crypto': {},
    './readerData': { readerData: { clear() {} } },
    './data/store': { repository: {} },
    '@react-navigation/native': { NavigationContainer: pass },
    'expo-navigation-bar': {},
    'expo-splash-screen': { preventAutoHideAsync: async () => {}, hideAsync: async () => {} },
    'expo-status-bar': { StatusBar: () => null },
    'react-native-gesture-handler': { GestureHandlerRootView: pass },
    'react-native-keyboard-controller': { KeyboardProvider: pass },
    'react-native-safe-area-context': { SafeAreaProvider: pass },
    'react-native-reanimated': {},
    '@/src/home/StartupGate': { StartupGate: pass },
    '@/components/toast/ToastProvider': { ToastProvider: pass },
    '@/hooks/use-app-theme': { AppThemeProvider: pass, useAppTheme: () => ({ themeId: 'mono', trueBlack: false, isHydrated: true }) },
    '@/hooks/use-theme-mode': { ThemeModeProvider: pass, useThemeMode: () => ({ mode: 'light', isHydrated: true }) },
    '@/hooks/use-interface-preferences': { InterfacePreferencesProvider: pass, useInterfacePreferences: () => ({ isHydrated: true, preferences: { appLanguage: 'system' } }) },
    'expo-localization': { useLocales: () => [{ languageTag: 'ta-IN' }] },
    '@/navigation/AppNavigator': { AppNavigator: () => React.createElement('div', null, 'screen') },
    '@/theme': { getPaperTheme: () => ({ dark: false, colors: { background: '#fff' } }), getNavigationTheme: () => ({}) },
    '@/theme/typography': { useAppFonts: () => [true, null] },
  };
  const load = loader(aliases);
  const bible = load('src/bible/BibleProvider.tsx');
  const study = load('src/study/StudyProvider.tsx');
  aliases['@/src/bible/BibleProvider'] = bible;
  aliases['@/src/study/StudyProvider'] = study;
  aliases['@/components/tabbar/TabBarContext'] = load('components/tabbar/TabBarContext.tsx');
  const appLanguage = load('src/i18n/AppLanguageProvider.tsx');
  aliases['@/src/i18n/AppLanguageProvider'] = appLanguage;
  function PortalConsumerProbe() {
    // Paper re-parents portal content at its host, outside the navigator's descendants.
    const b = bible.useBible(), s = study.useStudy();
    assert.equal(typeof b.preferences, 'function');
    assert.equal(typeof s.save, 'function');
    assert.equal(appLanguage.useAppLanguage().language, 'ta');
    return React.createElement('div', null, 'modal-contexts-available');
  }
  aliases['react-native-paper'] = { PaperProvider: ({ children }) => React.createElement(React.Fragment, null, children, React.createElement(PortalConsumerProbe)) };
  const { default: App } = load('App.tsx');
  assert.match(renderToStaticMarkup(React.createElement(App)), /modal-contexts-available/);
});
