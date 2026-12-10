import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ActivityIndicator, Button, Icon, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootParamList } from '@/navigation/types';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { MotionEntranceScope, MotionItem } from '@/components/animations/Motion';
import { useBible } from '@/src/bible/BibleProvider';
import { readerData } from '@/src/bible/readerData';
import type { Reference, Translation } from '@/src/bible/model';
import { useStudy } from '@/src/study/StudyProvider';
import { StudyItemEditor } from '@/src/study/StudyItemEditor';
import { studyReference, type StudyItem } from '@/src/study/model';
import { useHomePreviews } from '@/src/home/useHomePreviews';
import type { HomePreview } from '@/src/home/previews';
import { bookPresentation } from '@/src/bible/bookPresentation';
import { recentChapters, recentStudy } from '@/src/home/model';
export function HomeScreen({ onBrowseBible }: { onBrowseBible: () => void }) {
  const { personal, translations, ready, error, refresh } = useBible(), study = useStudy(), theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const [editing, setEditing] = React.useState<StudyItem | null>(null), [failure, setFailure] = React.useState('');
  const pending = React.useRef<StudyItem | null>(null);
  const resume = personal.lastRead && translations.some(item => item.id === personal.lastRead?.translationId) ? personal.lastRead : null;
  const chapters = recentChapters(personal.history, translations, 3, personal.defaultTranslation), saved = recentStudy(study.data.items);
  const previews = useHomePreviews([...(resume ? [resume] : []), ...chapters], ready && (study.ready || !!study.error));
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
  if (!previews.data) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator accessibilityLabel="Preparing Home content" /></View>;
  return <MotionEntranceScope><View style={{ flex: 1 }}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right, paddingBottom: 24, gap: 22, width: '100%', maxWidth: 840, alignSelf: 'center' }}>
    {failure ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{failure}</Text> : null}
    {error ? <View style={{ gap: 8 }}><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text><Button onPress={() => void refresh()}>Retry Library</Button></View> : null}
    {!ready ? <View style={{ padding: 24, flexDirection: 'row', gap: 12, alignItems: 'center' }}><ActivityIndicator size="small" /><Text>Preparing Your Bible…</Text></View> : resume ? <MotionItem index={0} active animateLayout={false}><ReadingCard preview={previews.get(resume)!} onRetry={previews.retry} reference={resume} translation={translations.find(item => item.id === resume.translationId)!} primary onOpen={open} onBrowse={browse} /></MotionItem> : <MotionItem index={0} active animateLayout={false}><View style={{ padding: 24, gap: 16, borderRadius: 28, backgroundColor: theme.colors.surface }}><Icon source="book-open-page-variant" size={38} color={theme.colors.primary} /><Text variant="headlineMedium" style={{ fontFamily: 'Figtree-800' }}>Start Reading</Text><Text style={{ color: theme.colors.onSurfaceVariant }}>{personal.lastRead ? 'Your previous translation is no longer installed. Choose a Bible to continue reading.' : 'Open a book and begin. Your place will be saved for the next visit.'}</Text><Button mode="contained" icon="book-open-variant" contentStyle={{ minHeight: 48 }} onPress={browse}>{translations.length ? 'Browse Bible' : 'Manage Bibles'}</Button><Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Tap a verse while reading to bookmark it, add a highlight or write a note.</Text></View></MotionItem>}
    {chapters.length ? <View style={{ gap: 12 }}><Text variant="titleLarge" accessibilityRole="header">Recent Chapters</Text><EqualColumnGrid items={chapters} columns={3} gap={10} keyExtractor={reference => JSON.stringify([reference.bookId, reference.chapter])} renderItem={(reference, index) => <MotionItem index={index + 1} animateLayout={false} style={{ flex: 1 }}><ReadingCard preview={previews.get(reference)!} onRetry={previews.retry} reference={reference} translation={translations.find(item => item.id === reference.translationId)!} onOpen={open} onBrowse={browse} /></MotionItem>} /></View> : null}
    {!study.ready && study.error ? <View><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{study.error}</Text><Button onPress={() => void study.reload()}>Retry Study</Button></View> : null}
    {saved.length ? <View style={{ gap: 12 }}><Text variant="titleLarge" accessibilityRole="header">Recent Study</Text>{saved.map((item, index) => {
      const available = translations.some(translation => translation.id === item.reference.translationId);
      return <MotionItem key={item.id} index={chapters.length + index + 1} animateLayout={false}><Pressable accessibilityRole="button" accessibilityLabel={`${item.kind === 'note' ? 'Edit note' : 'Open saved verse'}, ${studyReference(item)}`} disabled={!available && item.kind !== 'note'} onPress={() => { if (item.kind === 'note') setEditing(item); else void open({ ...item.reference, offset: 0 }); }} style={{ padding: 20, gap: 10, borderRadius: 24, borderWidth: 1, borderColor: theme.colors.outlineVariant, backgroundColor: theme.colors.surface }}><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Icon source={item.kind === 'note' ? 'note-text-outline' : item.kind === 'highlight' ? 'marker' : 'bookmark-outline'} size={22} color={item.kind === 'highlight' ? item.color : theme.colors.primary} /><Text variant="titleMedium" style={{ flex: 1 }}>{studyReference(item)}</Text></View>{!available ? <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>Passage unavailable</Text> : null}<Text numberOfLines={3}>{item.kind === 'note' ? item.note : item.text}</Text></Pressable></MotionItem>;
    })}</View> : null}
  </ScrollView><StudyItemEditor draft={editing} onDismiss={() => setEditing(null)} onOpenVerse={editing && translations.some(item => item.id === editing.reference.translationId) ? () => { pending.current = editing; setEditing(null); } : undefined} onHidden={() => { const item = pending.current; pending.current = null; if (item) void open({ ...item.reference, offset: 0 }); }} /></View></MotionEntranceScope>;
}
function ReadingCard({ reference, translation, preview: data, onRetry, primary = false, onOpen, onBrowse }: { reference: Reference; translation: Translation; preview: HomePreview; onRetry: () => void; primary?: boolean; onOpen: (reference: Reference) => Promise<void>; onBrowse: () => void }) {
  const theme = useTheme(), { chapter, bookId } = reference;
  const valid = !!data.content;
  if (!primary) return <View style={{ flex: 1, minHeight: 140, padding: 12, gap: 8, borderRadius: 22, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.outlineVariant }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Read ${data.name} ${chapter}`} disabled={!valid} onPress={() => void onOpen(reference)} style={{ flex: 1, gap: 7, alignItems: 'center', justifyContent: 'center' }}>
      <Icon source={bookPresentation(bookId).icon} size={22} color={theme.colors.primary} />
      <Text style={{ textAlign: 'center', width: '100%' }} variant="titleSmall" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>{data.name}</Text>
      <Text style={{ textAlign: 'center' }} variant="headlineSmall">{chapter}</Text>
    </Pressable>
    {!valid ? <><Text variant="bodySmall" accessibilityRole="alert">{data.error ?? 'Chapter unavailable.'}</Text><Button compact onPress={onRetry}>Retry</Button></> : null}
  </View>;

  return <View style={{ borderRadius: primary ? 28 : 22, padding: primary ? 24 : 18, gap: 12, backgroundColor: theme.colors.surface, borderWidth: primary ? 0 : 1, borderColor: theme.colors.outlineVariant }}>
    {primary ? <Text variant="labelLarge" style={{ color: theme.colors.primary }}>CONTINUE READING</Text> : null}
    <Pressable accessibilityRole="button" accessibilityLabel={`${primary ? 'Continue reading' : 'Read'} ${data?.name ?? bookId} ${chapter}, ${translation.abbreviation}`} disabled={!valid} onPress={() => void onOpen(reference)} style={{ gap: 10 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon source="book-open-variant" size={primary ? 32 : 22} color={theme.colors.primary} /><View style={{ flex: 1, gap: 4 }}><Text variant={primary ? 'headlineMedium' : 'titleMedium'} style={primary ? { fontFamily: 'Figtree-800' } : undefined}>{data?.name ?? bookId} {chapter}</Text><Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>{translation.abbreviation} · {translation.language.toUpperCase()}</Text></View><Icon source="arrow-right" size={22} color={theme.colors.primary} /></View>{primary && data?.content ? <Text numberOfLines={4} style={{ fontFamily: 'Lora', lineHeight: 25 }}>{data.content.verses.slice(0, 2).map(verse => verse.text).join(' ')}</Text> : null}</Pressable>
    {!valid ? <View style={{ gap: 8 }}><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{data?.error ?? 'This chapter is no longer available in the installed Bible.'}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Button onPress={onRetry}>Retry</Button><Button onPress={onBrowse}>Browse Bible</Button></View></View> : primary ? <Button mode="contained" icon="play" onPress={() => void onOpen(reference)} contentStyle={{ minHeight: 48 }}>Continue Reading</Button> : null}
  </View>;
}
