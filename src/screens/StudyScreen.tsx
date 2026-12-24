import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { Chip, Icon, IconButton, useTheme } from 'react-native-paper';
import { AppButton as Button } from '@/src/i18n/controls';
import { DesignText as Text } from '@/components/DesignText';
import { scriptFontStyle } from '@/theme/scriptFonts';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootParamList } from '@/navigation/types';
import { EmptyState } from '@/components/EmptyStates';
import { StudyToolbar } from '../study/StudyToolbar';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { SettingsModal } from '../settings/SettingsModal';
import { useBible } from '../bible/BibleProvider';
import { readerData } from '../bible/readerData';
import { useStudy } from '../study/StudyProvider';
import { StudyUnavailableModal } from '../study/StudyUnavailableModal';
import { resolveStudyPassage, type StudyPassage } from '../study/passage';
import { StudyItemCard } from '../study/StudyItemCard';
import { StudyItemEditor } from '../study/StudyItemEditor';
import { labelIcon } from '../study/labelAppearance';
import { studySections } from '../study/StudyHeader';
import { highlightColors, selectStudy, type StudyItem, type StudyKind, type StudySort } from '../study/model';
export function StudyScreen({ kind }: { kind: StudyKind }) {
  const { t } = useAppLanguage();
  const { data, ready, error: storageError, reload } = useStudy(), { translations } = useBible(), theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const [query, setQuery] = React.useState(''), [sort, setSort] = React.useState<StudySort>('newest');
  const [filters, setFilters] = React.useState(false), [collection, setCollection] = React.useState<string | null>(null), [tag, setTag] = React.useState<string | null>(null), [translation, setTranslation] = React.useState<string | null>(null), [book, setBook] = React.useState<string | null>(null);
  const [highlightColor, setHighlightColor] = React.useState<string | null>(null);
  const activeColor = kind === 'highlight' ? highlightColor : null;
  const [editing, setEditing] = React.useState<StudyItem | null>(null);
  const [recoveryOpen, setRecoveryOpen] = React.useState(false);
  const [unavailable, setUnavailable] = React.useState<{ item: StudyItem; passage: StudyPassage } | null>(null);
  const pendingVerse = React.useRef<StudyItem | null>(null);
  const selectedCollection = data.collections.some(l => l.id === collection) ? collection : null;
  const selectedTag = data.tags.some(l => l.id === tag) ? tag : null;
  const items = selectStudy(data, kind, query, sort, selectedCollection, selectedTag, translation, book, activeColor);
  const hasFilters = !!(query.trim() || selectedCollection || selectedTag || translation || book || activeColor);
  const section = studySections.find(s => s.kind === kind)!;
  const open = async (item: StudyItem) => {
    try {
      if (!translations.some(t => t.id === item.reference.translationId)) throw new Error(t('study.reimport'));
      const c = await readerData.chapter(item.reference);
      if (!c?.verses.some(v => v.number === item.reference.verse)) throw new Error(t('study.verseUnavailable'));
      navigation.navigate('Reader', { ...item.reference, offset: 0 });
    } catch {
      const passage = await resolveStudyPassage(item, translations.find(bible => bible.id === item.reference.translationId), { books: readerData.books, chapter: (translationId, bookId, chapter) => readerData.chapter({ translationId, bookId, chapter }) });
      if (passage.issue) { setUnavailable({ item, passage }); setRecoveryOpen(true); }
      else navigation.navigate('Reader', { ...passage.item.reference, offset: 0 });
    }
  };
  return <View style={{ flex: 1, marginHorizontal: 20, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.outlineVariant, borderRadius: 24, borderTopLeftRadius: kind === 'bookmark' ? 0 : 24, minHeight: 0, overflow: 'hidden' }}>
    <StudyToolbar query={query} onQueryChange={setQuery} onFilter={() => setFilters(true)} sortActions={[
      { key: 'newest', label: t('study.newest'), onPress: () => setSort('newest') }, { key: 'oldest', label: t('study.oldest'), onPress: () => setSort('oldest') }, { key: 'biblical', label: t('study.biblical'), onPress: () => setSort('biblical') },
    ]} />
    {selectedCollection || selectedTag || translation || book || activeColor || sort !== 'newest' ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8, flexDirection: 'row', gap: 8 }}>
      {selectedCollection ? <SelectionPill onClose={() => setCollection(null)}>{data.collections.find(l => l.id === selectedCollection)?.name}</SelectionPill> : null}
      {selectedTag ? <SelectionPill onClose={() => setTag(null)}>{data.tags.find(l => l.id === selectedTag)?.name}</SelectionPill> : null}
      {book ? <SelectionPill onClose={() => setBook(null)}>{data.items.find(i => i.reference.bookId === book)?.bookName ?? book}</SelectionPill> : null}
      {translation ? <SelectionPill onClose={() => setTranslation(null)}>{data.items.find(i => i.reference.translationId === translation)?.translation ?? translation}</SelectionPill> : null}
      {activeColor ? <SelectionPill icon={props => <Icon source="circle" {...props} color={activeColor} />} onClose={() => setHighlightColor(null)}>{t('study.highlightFilter', { color: t(highlightNames[highlightColors.indexOf(activeColor as typeof highlightColors[number])]) })}</SelectionPill> : null}
      {sort !== 'newest' ? <SelectionPill icon="sort" onClose={() => setSort('newest')}>{sort === 'oldest' ? t('study.oldest') : t('study.biblical')}</SelectionPill> : null}
    </ScrollView> : null}
    <FlatList key={kind} data={items} keyExtractor={item => item.id} keyboardShouldPersistTaps="handled" initialNumToRender={8} windowSize={7}
      contentContainerStyle={{ flexGrow: 1, justifyContent: items.length ? 'flex-start' : 'center', padding: 16, paddingTop: items.length ? 8 : 16, paddingBottom: items.length ? 24 : 16, width: '100%', maxWidth: 840, alignSelf: 'center' }}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      ListHeaderComponent={<View style={{ gap: 12 }}>
      {storageError ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{storageError}</Text> : null}
      {!ready ? <View><Text>{storageError ? t('study.dataKept') : t('study.opening')}</Text>{storageError ? <Button onPress={() => void reload()}>{t('common.retry')}</Button> : null}</View> : null}
      </View>}
      ListEmptyComponent={ready ? <EmptyState icon={section.icon} title={hasFilters ? t('study.noMatches') : t(`study.empty.${kind}`)} subtitle={hasFilters ? t('study.noMatchesHint') : t(`study.hint.${kind}`)} /> : null}
      renderItem={({ item, index }) => {
        return <StaggerItem key={item.id} index={index}><StudyItemCard item={item} onEdit={setEditing} onOpen={item => void open(item)} /></StaggerItem>;
      }}
    />
    <SettingsModal visible={filters} title={t('study.filter')} onDismiss={() => setFilters(false)} headerRight={<IconButton icon="refresh" accessibilityLabel={t('study.clearFilters')} onPress={() => { setCollection(null); setTag(null); setTranslation(null); setBook(null); setHighlightColor(null); }} />}>
      {kind === 'highlight' ? <><Text variant="titleMedium">{t('study.highlightColor')}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FilterPill selected={!activeColor} onPress={() => setHighlightColor(null)}>{t('common.all')}</FilterPill>{highlightColors.map((color, index) => <FilterPill key={color} swatch={color} selected={activeColor === color} onPress={() => setHighlightColor(color)}>{t(highlightNames[index])}</FilterPill>)}</View></> : null}
      <Text variant="titleMedium">{t('study.collections')}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FilterPill selected={!selectedCollection} onPress={() => setCollection(null)}>{t('common.all')}</FilterPill>{data.collections.map(l => <FilterPill key={l.id} icon={labelIcon(l, 'collections')} selected={selectedCollection === l.id} onPress={() => setCollection(l.id)}>{l.name}</FilterPill>)}</View>
      <Text variant="titleMedium">{t('study.tags')}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FilterPill selected={!selectedTag} onPress={() => setTag(null)}>{t('common.all')}</FilterPill>{data.tags.map(l => <FilterPill key={l.id} icon={labelIcon(l, 'tags')} selected={selectedTag === l.id} onPress={() => setTag(l.id)}>{l.name}</FilterPill>)}</View>
      <Text variant="titleMedium">{t('study.book')}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FilterPill selected={!book} onPress={() => setBook(null)}>{t('common.all')}</FilterPill>{[...new Set(data.items.map(i => i.reference.bookId))].map(id => <FilterPill key={id} selected={book === id} onPress={() => setBook(id)}>{data.items.find(i => i.reference.bookId === id)?.bookName}</FilterPill>)}</View>
      <Text variant="titleMedium">{t('study.translation')}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FilterPill selected={!translation} onPress={() => setTranslation(null)}>{t('common.all')}</FilterPill>{[...new Set(data.items.map(i => i.reference.translationId))].map(id => <FilterPill key={id} selected={translation === id} onPress={() => setTranslation(id)}>{data.items.find(i => i.reference.translationId === id)?.translation}</FilterPill>)}</View>
    </SettingsModal>
    {unavailable ? <StudyUnavailableModal visible={recoveryOpen} source={unavailable.item} passage={unavailable.passage} onDismiss={() => setRecoveryOpen(false)} onOpen={item => void open(item)} onEdit={() => setEditing(unavailable.item)} /> : null}
    <StudyItemEditor draft={editing} onDismiss={() => setEditing(null)} onOpenVerse={editing && translations.some(t => t.id === editing.reference.translationId) ? () => { pendingVerse.current = editing; setEditing(null); } : undefined} onHidden={() => { const item = pendingVerse.current; pendingVerse.current = null; if (item) void open(item); }} />

  </View>;
}

const highlightNames = ['study.color.gold', 'study.color.green', 'study.color.blue', 'study.color.purple', 'study.color.rose'] as const;
function FilterPill({ selected = false, children, icon, swatch, onPress }: { selected?: boolean; children: React.ReactNode; icon?: string; swatch?: string; onPress: () => void }) {
  const { colors } = useTheme();
  const foreground = selected ? colors.onPrimary : colors.onSurface;
  return <Chip selected={selected} showSelectedCheck={false} onPress={onPress} icon={swatch ? props => <Icon source="circle" {...props} color={swatch} /> : icon ? props => <Icon source={icon} {...props} color={foreground} /> : undefined} style={{ backgroundColor: selected ? colors.primary : colors.surface }} textStyle={{ color: foreground, ...scriptFontStyle(typeof children === 'string' ? children : '') }}>{children}</Chip>;
}

function SelectionPill({ children, onClose, icon }: { children: React.ReactNode; onClose: () => void; icon?: React.ComponentProps<typeof Chip>['icon'] }) {
  const { colors } = useTheme();
  return <Chip icon={icon} onClose={onClose} closeIcon={props => <Icon source="close" {...props} color={colors.onPrimary} />} style={{ backgroundColor: colors.primary }} textStyle={{ color: colors.onPrimary, ...scriptFontStyle(typeof children === 'string' ? children : '') }} theme={{ colors: { onSurfaceVariant: colors.onPrimary } }}>{children}</Chip>;
}
