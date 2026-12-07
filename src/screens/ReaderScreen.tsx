import React from 'react';
import { toast } from '@/components/toast/ToastProvider';
import * as Clipboard from 'expo-clipboard';
import { useStudy } from '@/src/study/StudyProvider';
import { StudyItemEditor } from '@/src/study/StudyItemEditor';
import { highlightColors, sameVerse, type StudyDraft, type StudyKind } from '@/src/study/model';
import { OverflowMenu } from '@/components/OverflowMenu';
import { ScrollView, View, useWindowDimensions, useColorScheme, Platform, Share, type GestureResponderEvent } from 'react-native';
import { Button, Chip, IconButton, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import type { RootParamList } from '@/navigation/types';
import { useBible } from '../bible/BibleProvider';
import { readerData } from '../bible/readerData';
import { ChapterLoading } from '../bible/ChapterLoading';
import { StaggerItem } from '@/components/animations/StaggerItem';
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
  const cacheKey = JSON.stringify([translationId, bookId, chapter]);
  const [catalog, setCatalog] = React.useState<{ id: string; books: BookSummary[] } | null>(null);
  const books = readerData.peekBooks(translationId) ?? (catalog?.id === translationId ? catalog.books : []);
  const [loaded, setLoaded] = React.useState<{ key: string; content: Chapter | null } | null>(null);
  const cached = readerData.peekChapter(reference);
  const content = cached !== undefined ? cached : loaded?.key === cacheKey ? loaded.content : null;
  const loading = cached === undefined && loaded?.key !== cacheKey;
  const [error, setError] = React.useState<string | null>(null);
  const [options, setOptions] = React.useState(false);
  const [chaptersOpen, setChaptersOpen] = React.useState(false);
  const [switching, setSwitching] = React.useState(false);
  const [quiet, setQuiet] = React.useState(false);
  const scroll = React.useRef<ScrollView>(null);
  const restoredKey = React.useRef<string | null>(null);
  const scriptureTop = React.useRef<number | null>(null), targetTop = React.useRef<number | null>(null), layoutKey = React.useRef(cacheKey);
  if (layoutKey.current !== cacheKey) { layoutKey.current = cacheKey; scriptureTop.current = null; targetTop.current = null; }
  const currentRecord = React.useRef(record); currentRecord.current = record;
  const book = books.find(b => b.id === bookId);
  const previous = adjacent(books, reference, -1), next = adjacent(books, reference, 1);
  const dark = p.theme === 'system' ? systemScheme === 'dark' : p.theme === 'dark';
  const bg = p.theme === 'sepia' ? '#F3EBDD' : dark ? '#171717' : '#FAFAF8';
  const fg = p.theme === 'sepia' ? '#443A2C' : dark ? '#EAEAEA' : '#222222';
  useReaderDevice(focused && p.keepAwake, focused ? p.brightness : null, setError);
  React.useEffect(() => {
    let alive = true; setError(null);
    void Promise.all([readerData.books(translationId), readerData.chapter(reference)]).then(([list, data]) => {
      if (!alive) return;
      setCatalog({ id: translationId, books: list }); setLoaded({ key: cacheKey, content: data });
      if (data) {
        currentRecord.current({ translationId, bookId, chapter, offset: route.params.offset ?? 0, verse: route.params.verse });
        const previous = adjacent(list, reference, -1), next = adjacent(list, reference, 1);
        if (previous) readerData.prefetch(previous);
        if (next) readerData.prefetch(next);
      }
    }, e => { if (alive) { setLoaded({ key: cacheKey, content: null }); setError(e instanceof Error ? e.message : String(e)); } });
    return () => { alive = false; };
    // Scroll offsets are restored once per chapter, not on every persisted scroll event.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [translationId, bookId, chapter]);
  const move = (target: Reference | null) => { if (target) navigation.setParams({ ...target, offset: 0, verse: undefined }); };
  const swipe = (direction: number) => move(direction === 1 ? next : previous);
  const gesture = Gesture.Pan().activeOffsetX([-40, 40]).failOffsetY([-20, 20]).onEnd(event => { if (Math.abs(event.translationX) > 70 && Math.abs(event.translationX) > Math.abs(event.translationY) * 2) runOnJS(swipe)(event.translationX < 0 ? 1 : -1); });
  const switchTranslation = async (id: string) => {
    try {
      const target = mapReference(await readerData.books(id), reference, id);
      if (!target) { setError('This chapter is unavailable in that translation. Choose another chapter from Bible.'); return; }
      select(id); move(target);
    } catch { setError('Could not switch translation.'); }
  };
  const restoreOffset = () => {
    if (layoutKey.current !== cacheKey || restoredKey.current === cacheKey || !content) return;
    if (reference.verse && (scriptureTop.current === null || targetTop.current === null)) return;
    restoredKey.current = cacheKey;
    const saved = reference.verse ? Math.max(0, scriptureTop.current! + targetTop.current! - 12) : reference.offset ?? 0;
    if (saved > 0) requestAnimationFrame(() => { if (layoutKey.current === cacheKey) scroll.current?.scrollTo({ y: saved, animated: false }); });
  };
  return <View style={{ flex: 1, backgroundColor: bg, paddingTop: quiet ? 0 : insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}>
    {focused ? <StatusBar hidden={quiet} style={dark ? 'light' : 'dark'} /> : null}
    {!quiet ? <View style={{ flexDirection: 'row', alignItems: 'center', padding: 4 }}>
      <IconButton icon="arrow-left" iconColor={fg} accessibilityLabel="Back to books" onPress={() => navigation.goBack()} />
      <View style={{ flex: 1 }} />
      <Button compact textColor={fg} accessibilityLabel="Select translation" onPress={() => setSwitching(true)}>{translation?.abbreviation ?? 'Bible'}</Button>
      <IconButton icon="format-font" iconColor={fg} accessibilityLabel="Reading appearance" onPress={() => setOptions(true)} />
      <IconButton icon="fullscreen" iconColor={fg} accessibilityLabel="Distraction-free reading" onPress={() => setQuiet(true)} />
    </View> : <View style={{ alignItems: 'flex-end' }}><IconButton icon="fullscreen-exit" iconColor={fg} accessibilityLabel="Show reading controls" onPress={() => setQuiet(false)} /></View>}
    {error ? <View style={{ padding: 12 }}><Text accessibilityRole="alert" style={{ color: fg }}>{error}</Text><Button onPress={() => setError(null)}>Dismiss</Button></View> : null}
    {loading ? <ChapterLoading color={fg} /> : !content ? <View style={{ flex: 1, padding: 24, justifyContent: 'center' }}><Text style={{ color: fg }}>This chapter is unavailable. Choose another chapter or import the missing scripture in Settings.</Text><Button onPress={() => navigation.goBack()}>Back to books</Button></View> : <GestureDetector gesture={gesture}>
      <ScrollView ref={scroll} key={`${translationId}:${bookId}:${chapter}`} onContentSizeChange={restoreOffset} scrollEventThrottle={200} onScroll={event => {
        if (restoredKey.current === cacheKey && focused) record({ translationId, bookId, chapter, offset: event.nativeEvent.contentOffset.y });
      }} contentContainerStyle={{ paddingHorizontal: width < 380 ? 16 : 24, paddingTop: 8, width: '100%', maxWidth: 760, alignSelf: 'center', paddingBottom: 48 }}>
        <Text accessibilityRole="header" style={{ fontFamily: 'Lora', fontSize: 30, color: fg, textAlign: 'center', marginTop: 8, marginBottom: 36 }}>{book?.name} {chapter}</Text>
        <View onLayout={e => { scriptureTop.current = e.nativeEvent.layout.y; restoreOffset(); }}>
          <Scripture key={`${translationId}:${bookId}:${chapter}`} chapter={content} preferences={p} color={fg} reference={reference} bookName={book?.name ?? bookId} bookOrder={Math.max(0, books.findIndex(b => b.id === bookId))} translation={translation?.abbreviation ?? translationId} onTargetLayout={y => { targetTop.current = y; restoreOffset(); }} />
        </View>
      </ScrollView>
    </GestureDetector>}
    {!quiet ? <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 }}><IconButton icon="chevron-left" iconColor={fg} disabled={!previous || loading} accessibilityLabel="Previous chapter" onPress={() => move(previous)} /><Button textColor={fg} accessibilityLabel="Choose chapter" onPress={() => setChaptersOpen(true)}>{book?.name} {chapter}</Button><IconButton icon="chevron-right" iconColor={fg} disabled={!next || loading} accessibilityLabel="Next chapter" onPress={() => move(next)} /></View>
    </> : null}
    <ReaderAppearance visible={options} onDismiss={() => setOptions(false)} />
    <ChapterPicker book={chaptersOpen ? book ?? null : null} lastRead={reference} onDismiss={() => setChaptersOpen(false)} onSelect={number => { setChaptersOpen(false); move({ translationId, bookId, chapter: number }); }} />
    <TranslationPicker visible={switching} selected={translationId} onDismiss={() => setSwitching(false)} onSelect={id => void switchTranslation(id)} />
  </View>;
}
function Scripture({ chapter, preferences: p, color, reference, bookName, bookOrder, translation, onTargetLayout }: { chapter: Chapter; preferences: ReaderPreferences; color: string; reference: Reference; bookName: string; bookOrder: number; translation: string; onTargetLayout: (y: number) => void }) {
  const { data, save, ready } = useStudy();
  const [editing, setEditing] = React.useState<StudyDraft | null>(null);
  const chapterItems = data.items.filter(i => i.reference.translationId === reference.translationId && i.reference.bookId === reference.bookId && i.reference.chapter === reference.chapter);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [anchor, setAnchor] = React.useState<{ x: number; y: number } | null>(null);
  const [systemSelection, setSystemSelection] = React.useState(false);
  const open = (number: string, event: GestureResponderEvent) => {
    setSelected(number);
    setAnchor({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
  };
  const closeSelection = () => { setAnchor(null); setSelected(null); setSystemSelection(false); };
  const draftFor = (kind: StudyKind, verse = selected): StudyDraft | null => {
    if (!verse) return null;
    const target = { translationId: reference.translationId, bookId: reference.bookId, chapter: reference.chapter, verse };
    const existing = chapterItems.find(i => i.kind === kind && sameVerse(i.reference, target));
    return existing ?? { kind, reference: target, bookName, bookOrder, translation, text: chapter.verses.find(v => v.number === verse)?.text ?? '', note: '', color: highlightColors[0], collectionIds: [], tagIds: [] };
  };
  const edit = (kind: StudyKind) => { const draft = draftFor(kind); if (draft) setEditing(draft); };
  const bookmark = async () => {
    const draft = draftFor('bookmark'); if (!draft) return;
    if (draft.id) { setEditing(draft); return; }
    try { await save(draft); toast.success('Bookmark saved.'); } catch (e) { toast.error(e instanceof Error ? e.message : String(e)); }
  };
  const verseText = selected ? `${chapter.verses.find(v => v.number === selected)?.text ?? ''}\n— ${bookName} ${reference.chapter}:${selected} (${translation})` : '';
  const existing = (kind: StudyKind) => chapterItems.some(i => i.kind === kind && i.reference.verse === selected);
  return <View style={{ gap: p.paragraphSpacing }}>
    {systemSelection ? <View style={{ gap: 4 }}><Text style={{ color }}>Hold the scripture text to open your device’s selection menu.</Text><Button textColor={color} onPress={closeSelection}>Done Selecting</Button></View> : null}
    {paragraphs(chapter.verses, p.layout === 'verse').map((group, i) => <StaggerItem key={i} index={i} onLayout={event => { if (reference.verse && group.some(v => v.number === reference.verse)) onTargetLayout(event.nativeEvent.layout.y); }}><View style={{ gap: 10 }}>
      {group[0].heading ? <Text accessibilityRole="header" style={{ color, fontSize: p.size + 2, fontFamily: 'Figtree-600', marginTop: 12 }}>{group[0].heading}</Text> : null}
      <Text selectable={systemSelection} style={{ color, fontFamily: p.font === 'serif' ? 'Lora' : 'Figtree-400', fontSize: p.size, lineHeight: p.size * p.lineSpacing }}>
        {group.map((v, j) => <Text key={v.number} accessibilityLabel={`Verse ${v.number}: ${v.text}`} accessibilityHint={systemSelection ? 'Hold to select text' : 'Open verse actions'} onPress={systemSelection ? undefined : event => open(v.number, event)} onLongPress={systemSelection ? undefined : event => open(v.number, event)} style={{ color, backgroundColor: selected === v.number || reference.verse === v.number ? '#C9B77D66' : chapterItems.find(item => item.kind === 'highlight' && item.reference.verse === v.number)?.color ? `${chapterItems.find(item => item.kind === 'highlight' && item.reference.verse === v.number)!.color}55` : undefined, fontFamily: p.font === 'serif' ? 'Lora' : 'Figtree-400' }}>{j ? ' ' : ''}{p.verseNumbers ? <Text style={{ color, fontSize: p.size * 0.65 }}>{v.number} </Text> : null}{v.text}</Text>)}
      </Text>
      {chapterItems.some(item => item.kind !== 'highlight' && group.some(v => v.number === item.reference.verse)) ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{chapterItems.filter(item => item.kind !== 'highlight' && group.some(v => v.number === item.reference.verse)).map(item => <Chip key={item.id} icon={item.kind === 'note' ? 'note-text-outline' : 'bookmark-outline'} onPress={() => setEditing(item)}>{item.kind === 'note' ? 'Note' : 'Bookmark'} · {item.reference.verse}</Chip>)}</View> : null}
      {group.flatMap(v => v.annotations?.map((a, j) => <Text selectable={systemSelection} key={`${v.number}:${j}`} style={{ color, opacity: 0.8, fontSize: p.size * 0.75, lineHeight: p.size * 1.2 }}>{v.number} · {a.kind === 'footnote' ? 'Note' : 'Cross-reference'}: {a.text}</Text>) ?? [])}
    </View></StaggerItem>)}
    <OverflowMenu align="left" externalAnchor={anchor} onDismiss={closeSelection} actions={[
      { key: 'copy', label: 'Copy', icon: 'content-copy', onPress: () => { void Clipboard.setStringAsync(verseText).then(() => toast.success('Verse copied.'), () => toast.error('Could not copy this verse.')); } },
      { key: 'highlight', label: existing('highlight') ? 'Edit Highlight' : 'Highlight', icon: 'marker', disabled: !ready, onPress: () => edit('highlight') },
      { key: 'bookmark', label: existing('bookmark') ? 'Edit Bookmark' : 'Bookmark', icon: 'bookmark-outline', disabled: !ready, onPress: () => void bookmark() },
      { key: 'note', label: existing('note') ? 'Edit Note' : 'Add Note', icon: 'note-text-outline', disabled: !ready, onPress: () => edit('note') },
      { key: 'share', label: 'Share', icon: 'share-variant', onPress: () => { void Share.share({ message: verseText }).catch(() => toast.error('Sharing is unavailable on this device. You can copy the verse instead.')); } },
      { key: 'system', label: Platform.OS === 'web' ? 'Browser Text Selection' : 'System Text Selection', icon: 'select-all', onPress: () => setSystemSelection(true) },
    ]} />
    <StudyItemEditor draft={editing} onDismiss={() => setEditing(null)} />
  </View>;
}
