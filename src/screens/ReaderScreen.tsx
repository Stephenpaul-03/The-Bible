import React from 'react';
import { ScrollView, View, useWindowDimensions, useColorScheme } from 'react-native';
import { ActivityIndicator, Button, IconButton, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import type { RootParamList } from '@/navigation/types';
import { SettingsModal } from '../settings/SettingsModal';
import { useBible } from '../bible/BibleProvider';
import { repository } from '../bible/data/store';
import { ChapterPicker } from '../bible/ChapterPicker';
import { TranslationPicker } from '../bible/TranslationPicker';
import { ReaderAppearance } from '../bible/ReaderAppearance';
import { useReaderDevice } from '../bible/readerDevice';
import { adjacent, mapReference, type BookSummary, type Chapter, type Reference } from '../bible/model';
import { paragraphs } from '../bible/reading';
import type { ReaderPreferences } from '../bible/personal';
export function ReaderScreen({ route, navigation }: NativeStackScreenProps<RootParamList, 'Reader'>) {
  const insets = useSafeAreaInsets(), focused = useIsFocused();
  const systemScheme = useColorScheme();
  const { width } = useWindowDimensions();
  const { translations, personal, record, select } = useBible();
  const p = personal.preferences;
  const reference = route.params;
  const { translationId, bookId, chapter } = reference;
  const translation = translations.find(t => t.id === translationId);
  const [books, setBooks] = React.useState<BookSummary[]>([]);
  const [content, setContent] = React.useState<Chapter | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [options, setOptions] = React.useState(false);
  const [chaptersOpen, setChaptersOpen] = React.useState(false);
  const [switching, setSwitching] = React.useState(false);
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [quiet, setQuiet] = React.useState(false);
  const [compareOpen, setCompareOpen] = React.useState(false);
  const [compareId, setCompareId] = React.useState<string | null>(null);
  const [parallel, setParallel] = React.useState<Chapter | null>(null);
  const [parallelLoading, setParallelLoading] = React.useState(false);
  const scroll = React.useRef<ScrollView>(null);
  const restored = React.useRef(false);
  const currentRecord = React.useRef(record); currentRecord.current = record;
  const book = books.find(b => b.id === bookId);
  const previous = adjacent(books, reference, -1), next = adjacent(books, reference, 1);
  const dark = p.theme === 'system' ? systemScheme === 'dark' : p.theme === 'dark';
  const bg = p.theme === 'sepia' ? '#F3EBDD' : dark ? '#171717' : '#FAFAF8';
  const fg = p.theme === 'sepia' ? '#443A2C' : dark ? '#EAEAEA' : '#222222';
  useReaderDevice(focused && p.keepAwake, focused ? p.brightness : null, setError);
  React.useEffect(() => {
    let alive = true; restored.current = false; setLoading(true); setContent(null); setError(null);
    void Promise.all([repository.books(translationId), repository.chapter(translationId, bookId, chapter)]).then(([list, data]) => {
      if (!alive) return;
      setBooks(list); setContent(data);
      if (data) currentRecord.current({ translationId, bookId, chapter, offset: route.params.offset ?? 0, verse: route.params.verse });
    }, e => { if (alive) setError(e instanceof Error ? e.message : String(e)); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // Offset is restored once on entry; scroll events persist subsequent positions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [translationId, bookId, chapter]);
  React.useEffect(() => {
    let alive = true; setParallel(null);
    if (!compareId) return;
    setParallelLoading(true);
    void repository.chapter(compareId, bookId, chapter).then(value => { if (alive) setParallel(value); }, () => { if (alive) setError('Could not load the comparison translation.'); }).finally(() => { if (alive) setParallelLoading(false); });
    return () => { alive = false; };
  }, [compareId, bookId, chapter]);
  const move = (target: Reference | null) => { if (target) navigation.setParams({ ...target, offset: 0, verse: undefined }); };
  const swipe = (direction: number) => move(direction === 1 ? next : previous);
  const gesture = Gesture.Pan().activeOffsetX([-40, 40]).failOffsetY([-20, 20]).onEnd(event => { if (Math.abs(event.translationX) > 70 && Math.abs(event.translationX) > Math.abs(event.translationY) * 2) runOnJS(swipe)(event.translationX < 0 ? 1 : -1); });
  const switchTranslation = async (id: string) => {
    try {
      const target = mapReference(await repository.books(id), reference, id);
      if (!target) { setError('This chapter is unavailable in that translation. Choose another chapter from Bible.'); return; }
      select(id); move(target);
    } catch { setError('Could not switch translation.'); }
  };
  const restoreOffset = () => {
    if (restored.current || !content) return;
    restored.current = true;
    const saved = reference.offset ?? 0;
    if (saved > 0) requestAnimationFrame(() => scroll.current?.scrollTo({ y: saved, animated: false }));
  };
  return <View style={{ flex: 1, backgroundColor: bg, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}>
    {focused ? <StatusBar style={dark ? 'light' : 'dark'} /> : null}
    {!quiet ? <View style={{ flexDirection: 'row', alignItems: 'center', padding: 4 }}>
      <IconButton icon="arrow-left" iconColor={fg} accessibilityLabel="Back to books" onPress={() => navigation.goBack()} />
      <View style={{ flex: 1, minWidth: 0 }}><Button textColor={fg} onPress={() => setChaptersOpen(true)}>{book?.name ?? bookId} {chapter}</Button><Button compact textColor={fg} onPress={() => setSwitching(true)}>{translation?.abbreviation ?? 'Translation unavailable'} ▾</Button></View>
      <IconButton icon="format-font" iconColor={fg} accessibilityLabel="Reading appearance" onPress={() => setOptions(true)} />
      <IconButton icon="fullscreen" iconColor={fg} accessibilityLabel="Distraction-free reading" onPress={() => setQuiet(true)} />
    </View> : <View style={{ alignItems: 'flex-end' }}><IconButton icon="fullscreen-exit" iconColor={fg} accessibilityLabel="Show reading controls" onPress={() => setQuiet(false)} /></View>}
    {error ? <View style={{ padding: 12 }}><Text accessibilityRole="alert" style={{ color: fg }}>{error}</Text><Button onPress={() => setError(null)}>Dismiss</Button></View> : null}
    {loading ? <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View> : !content ? <View style={{ flex: 1, padding: 24, justifyContent: 'center' }}><Text style={{ color: fg }}>This chapter is unavailable. Choose another chapter or import the missing scripture in Settings.</Text><Button onPress={() => navigation.goBack()}>Back to books</Button></View> : <GestureDetector gesture={gesture}>
      <ScrollView ref={scroll} key={`${translationId}:${bookId}:${chapter}`} onContentSizeChange={restoreOffset} scrollEventThrottle={200} onScroll={event => {
        if (restored.current && focused) record({ translationId, bookId, chapter, offset: event.nativeEvent.contentOffset.y });
      }} contentContainerStyle={{ padding: width < 380 ? 16 : 24, width: '100%', maxWidth: compareId && width >= 700 ? 1180 : 760, alignSelf: 'center', paddingBottom: 48 }}>
        <Text accessibilityRole="header" style={{ fontFamily: 'Lora', fontSize: 30, color: fg, textAlign: 'center', marginVertical: 24 }}>{book?.name} {chapter}</Text>
        <View style={{ flexDirection: compareId && width >= 700 ? 'row' : 'column', gap: 28 }}>
          <View style={{ flex: 1, minWidth: 0 }}>{compareId ? <Text style={{ color: fg, marginBottom: 20 }}>{translation?.name}</Text> : null}<Scripture chapter={content} preferences={p} color={fg} /></View>
          {compareId ? <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: fg, marginBottom: 20 }}>{translations.find(t => t.id === compareId)?.name}</Text>{parallelLoading ? <ActivityIndicator /> : parallel ? <Scripture chapter={parallel} preferences={p} color={fg} /> : <Text style={{ color: fg }}>This chapter is unavailable in this translation. Verse numbering may differ between translations.</Text>}</View> : null}
        </View>
      </ScrollView>
    </GestureDetector>}
    {!quiet ? <>
      <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' }}><Button compact textColor={fg} icon="history" onPress={() => setHistoryOpen(true)}>History</Button><Button compact textColor={fg} icon="compare" onPress={() => compareId ? setCompareId(null) : setCompareOpen(true)}>{compareId ? 'Close comparison' : 'Compare'}</Button></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 }}><IconButton icon="chevron-left" iconColor={fg} disabled={!previous || loading} accessibilityLabel="Previous chapter" onPress={() => move(previous)} /><Text style={{ color: fg }}>{book?.name} {chapter}</Text><IconButton icon="chevron-right" iconColor={fg} disabled={!next || loading} accessibilityLabel="Next chapter" onPress={() => move(next)} /></View>
    </> : null}
    <ReaderAppearance visible={options} onDismiss={() => setOptions(false)} />
    <ChapterPicker book={chaptersOpen ? book ?? null : null} lastRead={reference} onDismiss={() => setChaptersOpen(false)} onSelect={number => { setChaptersOpen(false); move({ translationId, bookId, chapter: number }); }} />
    <TranslationPicker visible={switching} selected={translationId} onDismiss={() => setSwitching(false)} onSelect={id => void switchTranslation(id)} />
    <TranslationPicker visible={compareOpen} selected={compareId} onDismiss={() => setCompareOpen(false)} onSelect={setCompareId} />
    <SettingsModal visible={historyOpen} title="Reading history" onDismiss={() => setHistoryOpen(false)}>
      {personal.history.length ? personal.history.map((h, i) => <Button key={`${h.translationId}:${h.bookId}:${h.chapter}:${i}`} disabled={!translations.some(t => t.id === h.translationId)} onPress={() => { setHistoryOpen(false); navigation.setParams({ ...h, offset: h.offset ?? 0 }); }}>{h.bookId} {h.chapter} · {translations.find(t => t.id === h.translationId)?.abbreviation ?? 'Bible removed'} · {new Date(h.at).toLocaleDateString()}</Button>) : <Text>No reading history yet.</Text>}
    </SettingsModal>
  </View>;
}
function Scripture({ chapter, preferences: p, color }: { chapter: Chapter; preferences: ReaderPreferences; color: string }) {
  return <View style={{ gap: p.paragraphSpacing }}>
    {paragraphs(chapter.verses, p.layout === 'verse').map((group, i) => <View key={i} style={{ gap: 10 }}>
      {group[0].heading ? <Text accessibilityRole="header" style={{ color, fontSize: p.size + 2, fontFamily: 'Figtree-600', marginTop: 12 }}>{group[0].heading}</Text> : null}
      <Text selectable style={{ color, fontFamily: p.font === 'serif' ? 'Lora' : 'Figtree-400', fontSize: p.size, lineHeight: p.size * p.lineSpacing }}>
        {group.map((v, j) => <Text key={v.number} style={{ color, fontFamily: p.font === 'serif' ? 'Lora' : 'Figtree-400' }}>{j ? ' ' : ''}{p.verseNumbers ? <Text style={{ color, fontSize: p.size * 0.65 }}>{v.number} </Text> : null}{v.text}</Text>)}
      </Text>
      {group.flatMap(v => v.annotations?.map((a, j) => <Text selectable key={`${v.number}:${j}`} style={{ color, opacity: 0.8, fontSize: p.size * 0.75, lineHeight: p.size * 1.2 }}>{v.number} · {a.kind === 'footnote' ? 'Note' : 'Cross-reference'}: {a.text}</Text>) ?? [])}
    </View>)}
  </View>;
}
