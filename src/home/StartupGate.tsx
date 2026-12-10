import React from 'react';
import { View } from 'react-native';
import { ActivityIndicator, Text, useTheme } from 'react-native-paper';
import { StartupContext, type StartupPart } from './startup';
import * as SplashScreen from 'expo-splash-screen';
import { useBible } from '../bible/BibleProvider';
import { useStudy } from '../study/StudyProvider';
import { readerData } from '../bible/readerData';
import { homeReading, recentChapters } from './model';

export function StartupGate({ interfaceReady, children }: { interfaceReady: boolean; children: React.ReactNode }) {
  const bible = useBible(), study = useStudy();
  const [prepared, setPrepared] = React.useState(false);
  const started = React.useRef(false);
  const theme = useTheme();
  const [parts, setParts] = React.useState<Partial<Record<StartupPart, boolean>>>({});
  const [revealed, setRevealed] = React.useState(false);
  const markReady = React.useCallback((part: StartupPart) => setParts(current => current[part] ? current : { ...current, [part]: true }), []);
  const context = React.useMemo(() => ({ revealed, markReady }), [revealed, markReady]);
  React.useEffect(() => {
    if (!interfaceReady || !bible.ready || (!study.ready && !study.error) || started.current) return;
    started.current = true;
    const references = recentChapters(bible.personal.history, bible.translations, 3, bible.personal.defaultTranslation);
    const resume = homeReading(bible.personal, bible.translations);
    if (resume && bible.translations.some(item => item.id === resume.translationId)) references.unshift(resume);
    // Failed previews retain their normal retry UI; they must not trap the splash.
    void Promise.allSettled([
      ...(bible.personal.defaultTranslation ? [readerData.books(bible.personal.defaultTranslation)] : []),
      ...references.flatMap(reference => [readerData.books(reference.translationId), readerData.chapter(reference)]),
    ]).then(() => setPrepared(true));
  }, [interfaceReady, bible.ready, bible.personal, bible.translations, study.ready, study.error]);
  React.useEffect(() => {
    if (!prepared || !parts.main || !parts.home || !parts.tabs || revealed) return;
    let second = 0;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => setRevealed(true)); });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, [prepared, parts, revealed]);
  React.useEffect(() => {
    if (revealed) void SplashScreen.hideAsync().catch(() => {});
  }, [revealed]);
  return <StartupContext.Provider value={context}><View style={{ flex: 1, backgroundColor: theme.colors.background }}>
    {prepared ? <View pointerEvents={revealed ? 'auto' : 'none'} accessibilityElementsHidden={!revealed} importantForAccessibility={revealed ? 'auto' : 'no-hide-descendants'} style={{ flex: 1, opacity: revealed ? 1 : 0 }}>{children}</View> : null}
    {!revealed ? <View accessibilityLabel="Preparing The Bible" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center', gap: 20 }}><Text variant="headlineLarge" style={{ color: theme.colors.onSurface }}>The Bible</Text><ActivityIndicator color={theme.colors.primary} /></View> : null}
  </View></StartupContext.Provider>;
}
