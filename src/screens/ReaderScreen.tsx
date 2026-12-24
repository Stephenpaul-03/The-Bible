import { readerColors } from '../bible/readerColors';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { toast } from '@/components/toast/ToastProvider';
import * as Clipboard from 'expo-clipboard';
import { useStudy } from '@/src/study/StudyProvider';
import { StudyItemEditor } from '@/src/study/StudyItemEditor';
import { highlightColors, samePassage, type StudyDraft, type StudyKind } from '@/src/study/model';
import { OverflowMenu } from '@/components/OverflowMenu';
import { ScrollView, View, useWindowDimensions, useColorScheme, Share, type GestureResponderEvent } from 'react-native';
import { Chip, IconButton, Text, useTheme, type MD3Theme } from 'react-native-paper';
import { AppButton as Button } from '@/src/i18n/controls';
import { DesignText } from '@/components/DesignText';
import { scriptFontStyle } from '@/theme/scriptFonts';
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
import { SettingsModal } from '../settings/SettingsModal';
import { ReaderAppearance } from '../bible/ReaderAppearance';
import { useReaderImmersive } from '../bible/readerImmersive';
import { useReaderDevice } from '../bible/readerDevice';
import { adjacent, mapReference, type BookSummary, type Chapter, type Reference } from '../bible/model';
import { paragraphs } from '../bible/reading';
import { readerFontFamily } from '../bible/readerFonts';
import type { ReaderPreferences } from '../bible/personal';
export function ReaderScreen({ route, navigation }: NativeStackScreenProps<RootParamList, 'Reader'>) {
  const { t } = useAppLanguage();
  const insets = useSafeAreaInsets(), focused = useIsFocused();
  const systemScheme = useColorScheme();
  const baseTheme = useTheme();
  const { width } = useWindowDimensions();
  const readingPadding = width < 380 ? 16 : 24;
  const readingWidth = 760;
  const readingGutter = readingPadding + Math.max(0, (width - insets.left - insets.right - readingWidth) / 2);
  const { translations, personal, record, select, clearResume } = useBible();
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
  const pendingTranslation = React.useRef<string | null>(null);
  const [switchNotice, setSwitchNotice] = React.useState<{ title: string; message: string } | null>(null);
  const [quiet, setQuiet] = React.useState(false);
  const immersiveUnavailable = React.useCallback((reason: 'missing' | 'failed') => { setQuiet(false); setError(t(reason === 'missing' ? 'reader.immersiveUnavailable' : 'reader.immersiveFailed')); }, [t]);
  useReaderImmersive(quiet && focused, immersiveUnavailable);
  const scroll = React.useRef<ScrollView>(null);
  const restoredKey = React.useRef<string | null>(null);
  const translationSwitch = React.useRef<{ from: string; to: string } | null>(null);
  const scriptureTop = React.useRef<number | null>(null), targetTop = React.useRef<number | null>(null), layoutKey = React.useRef(cacheKey);
  if (layoutKey.current !== cacheKey) {
    if (translationSwitch.current?.to === layoutKey.current) translationSwitch.current = null;
    layoutKey.current = cacheKey; scriptureTop.current = null; targetTop.current = null;
  }
  const currentRecord = React.useRef(record); currentRecord.current = record;
  const book = books.find(b => b.id === bookId);
  const previous = adjacent(books, reference, -1), next = adjacent(books, reference, 1);
  const { dark, ...readingColors } = readerColors(p.theme, systemScheme);
  const bg = readingColors.background, fg = readingColors.onSurface;
  const menuTheme: MD3Theme = { ...baseTheme, dark, colors: { ...baseTheme.colors, ...readingColors, onBackground: fg, elevation: { ...baseTheme.colors.elevation, level3: readingColors.surface } } };
  useReaderDevice(focused && p.keepAwake, focused ? p.brightness : null, setError);
  React.useEffect(() => {
    let alive = true; setError(null);
    void Promise.all([readerData.books(translationId), readerData.chapter(reference)]).then(([list, data]) => {
      if (!alive || layoutKey.current !== cacheKey) return;
      setCatalog({ id: translationId, books: list }); setLoaded({ key: cacheKey, content: data });
      if (data) {
        if (translationSwitch.current?.to !== cacheKey && translationSwitch.current?.from !== cacheKey) {
          currentRecord.current({ translationId, bookId, chapter, offset: route.params.offset ?? 0, verse: route.params.verse });
        }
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
    if (id === translationId) return;
    try {
      const target = mapReference(await readerData.books(id), reference, id);
      const available = target && await readerData.chapter(target);
      if (layoutKey.current !== cacheKey || !navigation.isFocused()) return;
      if (!available) {
        const name = translations.find(item => item.id === id)?.name ?? t('reader.translationFallback');
        setSwitchNotice({ title: t('bible.chapterUnavailable'), message: t('reader.missingInTranslation', { translation: name, book: book?.name ?? bookId, chapter }) });
        return;
      }
      // Opening the equivalent chapter during a switch does not carry over the old resume.
      translationSwitch.current = { from: cacheKey, to: JSON.stringify([target.translationId, target.bookId, target.chapter]) };
      if (id === personal.defaultTranslation) clearResume();
      else select(id);
      move(target);
    } catch {
      if (layoutKey.current === cacheKey) setSwitchNotice({ title: t('reader.switchFailed'), message: t('reader.switchRetry') });
    }
  };
  const restoreOffset = () => {
    if (layoutKey.current !== cacheKey || restoredKey.current === cacheKey || !content) return;
    if (reference.verse && (scriptureTop.current === null || targetTop.current === null)) return;
    restoredKey.current = cacheKey;
    const saved = reference.verse ? Math.max(0, scriptureTop.current! + targetTop.current! - 12) : reference.offset ?? 0;
    if (saved > 0) requestAnimationFrame(() => { if (layoutKey.current === cacheKey) scroll.current?.scrollTo({ y: saved, animated: false }); });
  };
  return <View style={{ flex: 1, backgroundColor: bg, paddingTop: quiet ? 0 : insets.top, paddingBottom: quiet ? 0 : insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}>
    {focused ? <StatusBar hidden={quiet} style={dark ? 'light' : 'dark'} /> : null}
    {!quiet ? <View style={{ flexDirection: 'row', alignItems: 'center', padding: 4 }}>
      <IconButton icon="arrow-left" iconColor={fg} accessibilityLabel={t('reader.backToBooks')} onPress={() => navigation.goBack()} />
      <View style={{ flex: 1 }} />
      <Button compact textColor={fg} accessibilityLabel={t('bible.selectTranslation')} onPress={() => setSwitching(true)}>{translation?.abbreviation ?? t('navigation.bible')}</Button>
      <IconButton icon="format-font" iconColor={fg} accessibilityLabel={t('reader.appearance')} onPress={() => setOptions(true)} />
      <IconButton icon="fullscreen" iconColor={fg} accessibilityLabel={t('reader.distractionFree')} onPress={() => setQuiet(true)} />
    </View> : <View style={{ alignItems: 'flex-end' }}><IconButton icon="fullscreen-exit" iconColor={fg} accessibilityLabel={t('reader.showControls')} onPress={() => setQuiet(false)} /></View>}
    {error ? <View style={{ padding: 12 }}><Text accessibilityRole="alert" style={{ color: fg }}>{error}</Text><Button onPress={() => setError(null)}>{t('common.dismiss')}</Button></View> : null}
    {loading ? <ChapterLoading color={fg} /> : !content ? <View style={{ flex: 1, padding: 24, justifyContent: 'center' }}><DesignText style={{ color: fg }}>{t('reader.unavailableHelp')}</DesignText><Button onPress={() => navigation.goBack()}>{t('reader.backToBooks')}</Button></View> : <GestureDetector gesture={gesture}>
      <ScrollView ref={scroll} key={`${translationId}:${bookId}:${chapter}`} onContentSizeChange={restoreOffset} scrollEventThrottle={200} onScroll={event => {
        const offset = event.nativeEvent.contentOffset.y;
        if (!focused || layoutKey.current !== cacheKey || restoredKey.current !== cacheKey || translationSwitch.current?.from === cacheKey) return;
        if (translationSwitch.current?.to === cacheKey) {
          if (offset <= 0) return;
          translationSwitch.current = null;
        }
        record({ translationId, bookId, chapter, offset });
      }} contentContainerStyle={{ paddingHorizontal: readingPadding, paddingTop: 8, width: '100%', maxWidth: readingWidth, alignSelf: 'center', paddingBottom: 48 }}>
        <Text accessibilityRole="header" style={{ fontFamily: 'Lora', fontSize: 30, color: fg, textAlign: 'center', marginTop: 8, marginBottom: 36 }}>{book?.name} {chapter}</Text>
        <View onLayout={e => { scriptureTop.current = e.nativeEvent.layout.y; restoreOffset(); }}>
          <Scripture menuTheme={menuTheme} gutter={readingGutter} key={`${translationId}:${bookId}:${chapter}`} chapter={content} preferences={p} color={fg} reference={reference} bookName={book?.name ?? bookId} bookOrder={Math.max(0, books.findIndex(b => b.id === bookId))} translation={translation?.abbreviation ?? translationId} onTargetLayout={y => { targetTop.current = y; restoreOffset(); }} />
        </View>
      </ScrollView>
    </GestureDetector>}
    {!quiet ? <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 }}><IconButton icon="chevron-left" iconColor={fg} disabled={!previous || loading} accessibilityLabel={t('reader.previousChapter')} onPress={() => move(previous)} /><Button textColor={fg} accessibilityLabel={t('bible.chooseChapter')} onPress={() => setChaptersOpen(true)}>{book?.name} {chapter}</Button><IconButton icon="chevron-right" iconColor={fg} disabled={!next || loading} accessibilityLabel={t('reader.nextChapter')} onPress={() => move(next)} /></View>
    </> : null}
    <ReaderAppearance visible={options} onDismiss={() => setOptions(false)} />
    <ChapterPicker book={chaptersOpen ? book ?? null : null} lastRead={reference} onDismiss={() => setChaptersOpen(false)} onSelect={number => { setChaptersOpen(false); move({ translationId, bookId, chapter: number }); }} />
    <TranslationPicker visible={switching} selected={translationId} onDismiss={() => setSwitching(false)} onSelect={id => { pendingTranslation.current = id; }} onHidden={() => {
      const id = pendingTranslation.current;
      pendingTranslation.current = null;
      if (id) void switchTranslation(id);
    }} />
    <SettingsModal visible={!!switchNotice} title={switchNotice?.title ?? ''} onDismiss={() => setSwitchNotice(null)}>
      <DesignText>{switchNotice?.message}</DesignText>
      <Button mode="contained" onPress={() => setSwitchNotice(null)}>{t('home.continueReading')}</Button>
    </SettingsModal>
  </View>;
}
function Scripture({ menuTheme, gutter, chapter, preferences: p, color, reference, bookName, bookOrder, translation, onTargetLayout }: { menuTheme: MD3Theme; gutter: number; chapter: Chapter; preferences: ReaderPreferences; color: string; reference: Reference; bookName: string; bookOrder: number; translation: string; onTargetLayout: (y: number) => void }) {
  const { data, save, ready } = useStudy();
  const { t } = useAppLanguage();
  const [editing, setEditing] = React.useState<StudyDraft | null>(null);
  const chapterItems = data.items.filter(i => i.reference.bookId === reference.bookId && i.reference.chapter === reference.chapter).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const [selected, setSelected] = React.useState<string | null>(null);
  const [anchor, setAnchor] = React.useState<{ x: number; y: number } | null>(null);
  const pressedAt = React.useRef(0);
  const open = (number: string, event: GestureResponderEvent) => {
    // Leave a held press to the native text selector, including its release.
    if (pressedAt.current && Date.now() - pressedAt.current >= 350) return;
    setSelected(number);
    setAnchor({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
  };
  const closeSelection = () => { setAnchor(null); setSelected(null); };
  const draftFor = (kind: StudyKind, verse = selected): StudyDraft | null => {
    if (!verse) return null;
    const target = { translationId: reference.translationId, bookId: reference.bookId, chapter: reference.chapter, verse };
    const existing = chapterItems.find(i => i.kind === kind && samePassage(i.reference, target));
    return existing ? { ...existing, reference: target, bookName, bookOrder, translation, text: chapter.verses.find(v => v.number === verse)?.text ?? '' } : { kind, reference: target, bookName, bookOrder, translation, text: chapter.verses.find(v => v.number === verse)?.text ?? '', note: '', color: highlightColors[0], collectionIds: [], tagIds: [] };
  };
  const edit = (kind: StudyKind) => { const draft = draftFor(kind); if (draft) setEditing(draft); };
  const bookmark = async () => {
    const draft = draftFor('bookmark'); if (!draft) return;
    if (draft.id) { setEditing(draft); return; }
    try { await save(draft); toast.success(t('reader.bookmarkSaved')); } catch (e) { toast.error(e instanceof Error ? e.message : String(e)); }
  };
  const verseText = selected ? `${chapter.verses.find(v => v.number === selected)?.text ?? ''}\n— ${bookName} ${reference.chapter}:${selected} (${translation})` : '';
  const existing = (kind: StudyKind) => chapterItems.some(i => i.kind === kind && i.reference.verse === selected);
  return <View style={{ gap: p.paragraphSpacing }}>
    {paragraphs(chapter.verses, p.layout === 'verse').map((group, i) => <StaggerItem key={i} index={i} onLayout={event => { if (reference.verse && group.some(v => v.number === reference.verse)) onTargetLayout(event.nativeEvent.layout.y); }}><View style={{ gap: 10 }}>
      {group[0].heading ? <Text accessibilityRole="header" style={{ color, fontSize: p.size + 2, fontFamily: 'Figtree-600', marginTop: 12 }}>{group[0].heading}</Text> : null}
      <Text selectable style={{ color, fontFamily: readerFontFamily(p.font), fontSize: p.size, lineHeight: p.size * p.lineSpacing }}>
        {group.map((v, j) => <Text key={v.number} accessibilityLabel={t('reader.verseLabel', { number: v.number, text: v.text })} selectable accessibilityHint={t('reader.verseHint')} onPressIn={() => { pressedAt.current = Date.now(); }} onPress={event => open(v.number, event)} style={{ color, backgroundColor: selected === v.number || reference.verse === v.number ? '#C9B77D66' : chapterItems.find(item => item.kind === 'highlight' && item.reference.verse === v.number)?.color ? `${chapterItems.find(item => item.kind === 'highlight' && item.reference.verse === v.number)!.color}55` : undefined, fontFamily: readerFontFamily(p.font) }}>{j ? ' ' : ''}{p.verseNumbers ? <Text style={{ color, fontSize: p.size * 0.65 }}>{v.number} </Text> : null}{v.text}</Text>)}
      </Text>
      {chapterItems.some(item => item.kind !== 'highlight' && group.some(v => v.number === item.reference.verse)) ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{chapterItems.filter(item => item.kind !== 'highlight' && group.some(v => v.number === item.reference.verse)).map(item => <Chip key={item.id} icon={item.kind === 'note' ? 'note-text-outline' : 'bookmark-outline'} textStyle={scriptFontStyle(t(item.kind === 'note' ? 'study.note' : 'study.bookmark'))} onPress={() => setEditing({ ...item, reference: { ...item.reference, translationId: reference.translationId, offset: 0 }, bookName, bookOrder, translation, text: chapter.verses.find(verse => verse.number === item.reference.verse)?.text ?? '' })}>{item.kind === 'note' ? t('study.note') : t('study.bookmark')} · {item.reference.verse}</Chip>)}</View> : null}
      {group.flatMap(v => v.annotations?.map((a, j) => <Text selectable key={`${v.number}:${j}`} style={{ color, opacity: 0.8, fontSize: p.size * 0.75, lineHeight: p.size * 1.2 }}>{v.number} · {a.kind === 'footnote' ? t('study.note') : t('reader.crossReference')}: {a.text}</Text>) ?? [])}
    </View></StaggerItem>)}
    <OverflowMenu blockOutsidePress menuWidth={240} horizontalGutter={gutter} dismissLabel={t('reader.dismissActions')} theme={menuTheme} itemBorderWidth={2} align="left" externalAnchor={anchor} onDismiss={closeSelection} actions={[
      { key: 'copy', label: t('reader.copy'), icon: 'content-copy', onPress: () => { void Clipboard.setStringAsync(verseText).then(() => toast.success(t('reader.copied')), () => toast.error(t('reader.copyFailed'))); } },
      { key: 'highlight', label: existing('highlight') ? t('study.editHighlight') : t('study.highlight'), icon: 'marker', disabled: !ready, onPress: () => edit('highlight') },
      { key: 'bookmark', label: existing('bookmark') ? t('study.editBookmark') : t('study.bookmark'), icon: 'bookmark-outline', disabled: !ready, onPress: () => void bookmark() },
      { key: 'note', label: existing('note') ? t('study.editNote') : t('reader.addNote'), icon: 'note-text-outline', disabled: !ready, onPress: () => edit('note') },
      { key: 'share', label: t('reader.share'), icon: 'share-variant', onPress: () => { void Share.share({ message: verseText }).catch(() => toast.error(t('reader.shareFailed'))); } },
    ]} />
    <StudyItemEditor draft={editing} onDismiss={() => setEditing(null)} />
  </View>;
}
