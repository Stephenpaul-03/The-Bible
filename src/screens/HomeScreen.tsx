import React from 'react';
import { MainEntrance } from '@/components/animations/MainEntrance';
import { useStartup } from '@/src/home/startup';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, Icon, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootParamList } from '@/navigation/types';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { MotionEntranceScope } from '@/components/animations/Motion';
import { useBible } from '@/src/bible/BibleProvider';
import { readerData } from '@/src/bible/readerData';
import type { Reference, Translation } from '@/src/bible/model';
import { useStudy } from '@/src/study/StudyProvider';
import { StudyItemEditor } from '@/src/study/StudyItemEditor';
import { type StudyItem } from '@/src/study/model';
import { useHomePreviews } from '@/src/home/useHomePreviews';
import type { HomePreview } from '@/src/home/previews';
import { bookPresentation } from '@/src/bible/bookPresentation';
import { homeReading, recentChapters, recentStudy } from '@/src/home/model';
import { encouragementForDate } from '@/src/home/encouragement';
import { StudyItemCard } from '@/src/study/StudyItemCard';
export function HomeScreen({ onBrowseBible }: { onBrowseBible: () => void }) {
  const { personal, translations, ready, error, refresh, cacheHomePreviews } = useBible(), study = useStudy(), theme = useTheme();
  const { contentReady } = useStartup();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const [editing, setEditing] = React.useState<StudyItem | null>(null), [failure, setFailure] = React.useState('');
  const pending = React.useRef<StudyItem | null>(null);
  const requestedResume = homeReading(personal, translations), encouragement = encouragementForDate();
  const historyChapters = recentChapters(personal.history, translations, 3, personal.defaultTranslation), saved = recentStudy(study.data.items, 3);
  const previews = useHomePreviews([...(requestedResume ? [requestedResume] : []), ...historyChapters], ready && (study.ready || !!study.error), personal.homePreviews);
  React.useEffect(() => {
    if (!previews.data) return;
    const missing = Object.fromEntries(Object.entries(previews.data).filter(([key, preview]) => preview.content && !personal.homePreviews?.[key]));
    if (Object.keys(missing).length) cacheHomePreviews(missing);
  }, [previews.data, personal.homePreviews, cacheHomePreviews]);
  const resume = previews.data ? requestedResume : null;
  const chapters = previews.data ? historyChapters : [];
  const open = async (reference: Reference) => {
    setFailure('');
    if (!translations.some(item => item.id === reference.translationId)) { setFailure('Reimport this translation to open its scripture. Your saved entry is kept.'); return; }
    try {
      const chapter = await readerData.chapter(reference);
      if (!chapter || (reference.verse && !chapter.verses.some(verse => verse.number === reference.verse))) throw new Error('This passage is unavailable in the installed Bible.');
      navigation.navigate('Reader', reference);
    } catch (e) { setFailure(e instanceof Error ? e.message : String(e)); }
  };
  const browse = () => { if (translations.length) onBrowseBible(); else navigation.navigate('Library'); };
  return <MotionEntranceScope><View style={{ flex: 1 }}><ScrollView pointerEvents={contentReady ? 'auto' : 'none'} accessibilityElementsHidden={!contentReady} importantForAccessibility={contentReady ? 'auto' : 'no-hide-descendants'} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right, paddingBottom: 24, gap: 22, width: '100%', maxWidth: 840, alignSelf: 'center' }}>
    {failure ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{failure}</Text> : null}
    {error ? <View style={{ gap: 8 }}><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text><Button onPress={() => void refresh()}>Retry Library</Button></View> : null}
    {resume ? <MainEntrance phase="home" duration={260} delay={0}><ReadingCard preview={previews.get(resume)!} onRetry={previews.retry} reference={resume} translation={translations.find(item => item.id === resume.translationId)!} primary onOpen={open} onBrowse={browse} /></MainEntrance> : <MainEntrance phase="home" duration={260} delay={0}><View style={{ padding: 24, gap: 16, borderRadius: 28, backgroundColor: theme.colors.surface }}><Icon source="format-quote-open" size={32} color={theme.colors.primary} /><Text variant="labelLarge" style={{ color: theme.colors.primary }}>A MOMENT IN THE WORD</Text><Text style={{ fontFamily: 'Lora', fontSize: 20, lineHeight: 30 }}>{encouragement.text}</Text><Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>{encouragement.reference} · WEB</Text><Button mode="contained" icon="book-open-variant" contentStyle={{ minHeight: 48 }} onPress={browse}>{translations.length ? 'Start Reading' : 'Add a Bible'}</Button></View></MainEntrance>}
    {chapters.length ? <View style={{ gap: 12 }}><MainEntrance phase="home" duration={260} delay={180}><Text variant="titleLarge" accessibilityRole="header">Recent Chapters</Text></MainEntrance><EqualColumnGrid items={chapters} columns={3} gap={10} keyExtractor={reference => JSON.stringify([reference.bookId, reference.chapter])} renderItem={(reference, index) => <MainEntrance phase="home" duration={260} delay={320 + index * 140} style={{ flex: 1 }}><ReadingCard preview={previews.get(reference)!} onRetry={previews.retry} reference={reference} translation={translations.find(item => item.id === reference.translationId)!} onOpen={open} onBrowse={browse} /></MainEntrance>} /></View> : null}
    {!study.ready && study.error ? <View><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{study.error}</Text><Button onPress={() => void study.reload()}>Retry Study</Button></View> : null}
    {saved.length ? <View style={{ gap: 12 }}><MainEntrance phase="home" duration={260} delay={320 + chapters.length * 140 + 40}><Text variant="titleLarge" accessibilityRole="header">Recent Study</Text></MainEntrance>{saved.map((item, index) => {
      const available = translations.some(translation => translation.id === item.reference.translationId);
      return <MainEntrance phase="home" duration={260} key={item.id} delay={320 + chapters.length * 140 + 180 + index * 140}><StudyItemCard item={item} available={available} showTranslation={false} cardSurface onEdit={setEditing} onOpen={item => void open({ ...item.reference, offset: 0 })} /></MainEntrance>;
    })}</View> : null}
  </ScrollView><StudyItemEditor draft={editing} onDismiss={() => setEditing(null)} onOpenVerse={editing && translations.some(item => item.id === editing.reference.translationId) ? () => { pending.current = editing; setEditing(null); } : undefined} onHidden={() => { const item = pending.current; pending.current = null; if (item) void open({ ...item.reference, offset: 0 }); }} /></View></MotionEntranceScope>;
}
function ReadingCard({ reference, translation, preview: data, onRetry, primary = false, onOpen, onBrowse }: { reference: Reference; translation: Translation; preview: HomePreview; onRetry: () => void; primary?: boolean; onOpen: (reference: Reference) => Promise<void>; onBrowse: () => void }) {
  const theme = useTheme(), { chapter, bookId } = reference;
  const valid = !!data.content;
  if (!primary) return <View style={{ flex: 1, minHeight: 60, padding: 8, gap: 8, borderRadius: 16, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.outlineVariant }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Read ${data.name} ${chapter}`} disabled={!valid} onPress={() => void onOpen(reference)} style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
      <Icon source={bookPresentation(bookId).icon} size={18} color={theme.colors.primary} />
      <Text style={{ flexShrink: 1 }} variant="titleSmall" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{data.name} {chapter}</Text>
    </Pressable>
    {!valid ? <><Text variant="bodySmall" accessibilityRole="alert">{data.error ?? 'Chapter unavailable.'}</Text><Button compact onPress={onRetry}>Retry</Button></> : null}
  </View>;

  return <View style={{ borderRadius: primary ? 28 : 22, padding: primary ? 24 : 18, gap: 12, backgroundColor: theme.colors.surface, borderWidth: primary ? 0 : 1, borderColor: theme.colors.outlineVariant }}>
    {primary ? <Text variant="labelLarge" style={{ color: theme.colors.primary }}>CONTINUE READING</Text> : null}
    <Pressable accessibilityRole="button" accessibilityLabel={`${primary ? 'Continue reading' : 'Read'} ${data?.name ?? bookId} ${chapter}, ${translation.abbreviation}`} disabled={!valid} onPress={() => void onOpen(reference)} style={{ gap: 10 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon source="book-open-variant" size={primary ? 32 : 22} color={theme.colors.primary} /><View style={{ flex: 1, gap: 4 }}><Text variant={primary ? 'headlineMedium' : 'titleMedium'} style={primary ? { fontFamily: 'Figtree-800' } : undefined}>{data?.name ?? bookId} {chapter}</Text><Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>{translation.abbreviation} · {translation.language.toUpperCase()}</Text></View><Icon source="arrow-right" size={22} color={theme.colors.primary} /></View>{primary && data?.content ? <Text numberOfLines={4} style={{ fontFamily: 'Lora', lineHeight: 25 }}>{data.content.verses.slice(0, 2).map(verse => verse.text).join(' ')}</Text> : null}</Pressable>
    {!valid ? <View style={{ gap: 8 }}><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{data?.error ?? 'This chapter is no longer available in the installed Bible.'}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Button onPress={onRetry}>Retry</Button><Button onPress={onBrowse}>Browse Bible</Button></View></View> : primary ? <Button mode="contained" icon="play" onPress={() => void onOpen(reference)} contentStyle={{ minHeight: 48 }}>Continue Reading</Button> : null}
  </View>;
}
