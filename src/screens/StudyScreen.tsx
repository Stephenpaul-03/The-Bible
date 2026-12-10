import React from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { Button, Chip, Icon, IconButton, Text, useTheme } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootParamList } from '@/navigation/types';
import { OverflowMenu } from '@/components/OverflowMenu';
import { AlertModal } from '@/components/alert/AlertModal';
import { EmptyState } from '@/components/EmptyStates';
import { StudyToolbar } from '../study/StudyToolbar';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { SettingsModal } from '../settings/SettingsModal';
import { useBible } from '../bible/BibleProvider';
import { readerData } from '../bible/readerData';
import { useStudy } from '../study/StudyProvider';
import { StudyItemEditor } from '../study/StudyItemEditor';
import { labelIcon, labelColor } from '../study/labelAppearance';
import { studySections } from '../study/StudyHeader';
import { highlightColors, selectStudy, studyReference, type StudyItem, type StudyKind, type StudySort } from '../study/model';
export function StudyScreen({ kind }: { kind: StudyKind }) {
  const { data, ready, error: storageError, reload, remove } = useStudy(), { translations } = useBible(), theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const [query, setQuery] = React.useState(''), [sort, setSort] = React.useState<StudySort>('newest');
  const [filters, setFilters] = React.useState(false), [collection, setCollection] = React.useState<string | null>(null), [tag, setTag] = React.useState<string | null>(null), [translation, setTranslation] = React.useState<string | null>(null), [book, setBook] = React.useState<string | null>(null);
  const [highlightColor, setHighlightColor] = React.useState<string | null>(null);
  const activeColor = kind === 'highlight' ? highlightColor : null;
  const [editing, setEditing] = React.useState<StudyItem | null>(null), [deleting, setDeleting] = React.useState<StudyItem | null>(null);
  const [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  const pendingVerse = React.useRef<StudyItem | null>(null);
  const selectedCollection = data.collections.some(l => l.id === collection) ? collection : null;
  const selectedTag = data.tags.some(l => l.id === tag) ? tag : null;
  const items = selectStudy(data, kind, query, sort, selectedCollection, selectedTag, translation, book, activeColor);
  const section = studySections.find(s => s.kind === kind)!;
  const open = async (item: StudyItem) => {
    setError('');
    try {
      if (!translations.some(t => t.id === item.reference.translationId)) throw new Error('Reimport this translation to open its scripture. Your saved entry is kept here.');
      const c = await readerData.chapter(item.reference);
      if (!c?.verses.some(v => v.number === item.reference.verse)) throw new Error('This verse is unavailable in the installed translation. Your saved entry is kept here.');
      navigation.navigate('Reader', { ...item.reference, offset: 0 });
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };
  return <View style={{ flex: 1, marginHorizontal: 20, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.outlineVariant, borderRadius: 24, borderTopLeftRadius: kind === 'bookmark' ? 0 : 24, minHeight: 0, overflow: 'hidden' }}>
    <StudyToolbar query={query} onQueryChange={setQuery} onFilter={() => setFilters(true)} sortActions={[
      { key: 'newest', label: 'Newest First', onPress: () => setSort('newest') }, { key: 'oldest', label: 'Oldest First', onPress: () => setSort('oldest') }, { key: 'biblical', label: 'Biblical Order', onPress: () => setSort('biblical') },
    ]} />
    {selectedCollection || selectedTag || translation || book || activeColor || sort !== 'newest' ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8, flexDirection: 'row', gap: 8 }}>
      {selectedCollection ? <SelectionPill onClose={() => setCollection(null)}>{data.collections.find(l => l.id === selectedCollection)?.name}</SelectionPill> : null}
      {selectedTag ? <SelectionPill onClose={() => setTag(null)}>{data.tags.find(l => l.id === selectedTag)?.name}</SelectionPill> : null}
      {book ? <SelectionPill onClose={() => setBook(null)}>{data.items.find(i => i.reference.bookId === book)?.bookName ?? book}</SelectionPill> : null}
      {translation ? <SelectionPill onClose={() => setTranslation(null)}>{data.items.find(i => i.reference.translationId === translation)?.translation ?? translation}</SelectionPill> : null}
      {activeColor ? <SelectionPill icon={props => <Icon source="circle" {...props} color={activeColor} />} onClose={() => setHighlightColor(null)}>{highlightNames[highlightColors.indexOf(activeColor as typeof highlightColors[number])]} Highlights</SelectionPill> : null}
      {sort !== 'newest' ? <SelectionPill icon="sort" onClose={() => setSort('newest')}>{sort === 'oldest' ? 'Oldest First' : 'Biblical Order'}</SelectionPill> : null}
    </ScrollView> : null}
    <FlatList key={kind} data={items} keyExtractor={item => item.id} keyboardShouldPersistTaps="handled" initialNumToRender={8} windowSize={7}
      contentContainerStyle={{ flexGrow: 1, justifyContent: items.length ? 'flex-start' : 'center', padding: 16, paddingTop: items.length ? 8 : 16, paddingBottom: items.length ? 24 : 16, width: '100%', maxWidth: 840, alignSelf: 'center' }}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      ListHeaderComponent={<View style={{ gap: 12 }}>
      {error || storageError ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error || storageError}</Text> : null}
      {!ready ? <View><Text>{storageError ? 'Your Study data has not been changed.' : 'Opening your study…'}</Text>{storageError ? <Button onPress={() => void reload()}>Retry</Button> : null}</View> : null}
      </View>}
      ListEmptyComponent={ready ? <EmptyState icon={section.icon} title={query || selectedCollection || selectedTag || translation || book || activeColor ? 'No Matching Items' : `No ${section.title} Yet`} subtitle={query || selectedCollection || selectedTag || translation || book || activeColor ? 'Try another search or clear your filters.' : `Tap a verse in the reader to ${kind === 'bookmark' ? 'bookmark it' : kind === 'highlight' ? 'highlight it' : 'add a note'}.`} /> : null}
      renderItem={({ item, index }) => {
        const available = translations.some(t => t.id === item.reference.translationId);
        return <StaggerItem key={item.id} index={index}><View style={{ borderRadius: 22, borderWidth: 1, borderColor: theme.colors.outlineVariant, backgroundColor: theme.colors.background, overflow: 'hidden' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${studyReference(item)}${item.kind === 'note' ? ', edit note' : ', open verse'}`} disabled={!available && item.kind !== 'note'} onPress={() => { if (item.kind === 'note') setEditing(item); else void open(item); }} style={{ padding: 18, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon source={section.icon} size={20} color={item.kind === 'highlight' ? item.color : theme.colors.primary} /><Text variant="titleMedium" style={{ flex: 1 }}>{studyReference(item)}</Text></View>
            <Text numberOfLines={3} style={{ fontFamily: 'Lora', lineHeight: 24 }}>{item.text}</Text>
            {item.kind === 'note' ? <Text numberOfLines={4}>{item.note}</Text> : null}
            {item.collectionIds.length || item.tagIds.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{data.collections.filter(l => item.collectionIds.includes(l.id)).map(l => <View key={l.id} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Icon source={labelIcon(l, 'collections')} size={14} color={labelColor(l)} /><Text variant="labelSmall">{l.name}</Text></View>)}{data.tags.filter(l => item.tagIds.includes(l.id)).map(l => <Chip key={l.id} compact icon={props => <Icon source={labelIcon(l, 'tags')} {...props} color={labelColor(l)} />} style={{ backgroundColor: `${labelColor(l)}22` }}>{l.name}</Chip>)}</View> : null}
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 4 }}><Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{new Date(item.createdAt).toLocaleDateString()} · {item.translation}{!available ? ' · Unavailable' : ''}</Text><OverflowMenu exitDirection="right" label={`Actions for ${studyReference(item)}`} actions={[
            { key: 'edit', label: item.kind === 'note' ? 'Edit Note' : 'Edit Details', icon: 'pencil-outline', onPress: () => setEditing(item) },
            { key: 'open', label: 'Open Verse', icon: 'book-open-variant', disabled: !available, onPress: () => void open(item) },
            { key: 'delete', label: 'Delete', icon: 'delete-outline', onPress: () => { setError(''); setDeleting(item); } },
          ]} /></View>
        </View></StaggerItem>;
      }}
    />
    <SettingsModal visible={filters} title="Filter Study" onDismiss={() => setFilters(false)} headerRight={<IconButton icon="refresh" accessibilityLabel="Clear filters" onPress={() => { setCollection(null); setTag(null); setTranslation(null); setBook(null); setHighlightColor(null); }} />}>
      {kind === 'highlight' ? <><Text variant="titleMedium">Highlight Colour</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FilterPill selected={!activeColor} onPress={() => setHighlightColor(null)}>All</FilterPill>{highlightColors.map((color, index) => <FilterPill key={color} swatch={color} selected={activeColor === color} onPress={() => setHighlightColor(color)}>{highlightNames[index]}</FilterPill>)}</View></> : null}
      <Text variant="titleMedium">Collections</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FilterPill selected={!selectedCollection} onPress={() => setCollection(null)}>All</FilterPill>{data.collections.map(l => <FilterPill key={l.id} icon={labelIcon(l, 'collections')} selected={selectedCollection === l.id} onPress={() => setCollection(l.id)}>{l.name}</FilterPill>)}</View>
      <Text variant="titleMedium">Tags</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FilterPill selected={!selectedTag} onPress={() => setTag(null)}>All</FilterPill>{data.tags.map(l => <FilterPill key={l.id} icon={labelIcon(l, 'tags')} selected={selectedTag === l.id} onPress={() => setTag(l.id)}>{l.name}</FilterPill>)}</View>
      <Text variant="titleMedium">Book</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FilterPill selected={!book} onPress={() => setBook(null)}>All</FilterPill>{[...new Set(data.items.map(i => i.reference.bookId))].map(id => <FilterPill key={id} selected={book === id} onPress={() => setBook(id)}>{data.items.find(i => i.reference.bookId === id)?.bookName}</FilterPill>)}</View>
      <Text variant="titleMedium">Translation</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><FilterPill selected={!translation} onPress={() => setTranslation(null)}>All</FilterPill>{[...new Set(data.items.map(i => i.reference.translationId))].map(id => <FilterPill key={id} selected={translation === id} onPress={() => setTranslation(id)}>{data.items.find(i => i.reference.translationId === id)?.translation}</FilterPill>)}</View>
    </SettingsModal>
    <StudyItemEditor draft={editing} onDismiss={() => setEditing(null)} onOpenVerse={editing && translations.some(t => t.id === editing.reference.translationId) ? () => { pendingVerse.current = editing; setEditing(null); } : undefined} onHidden={() => { const item = pendingVerse.current; pendingVerse.current = null; if (item) void open(item); }} />
    <AlertModal isOpen={!!deleting} title="Delete Saved Item?" message="Remove this item from Study? Scripture and your other saved items will be kept." destructive confirmMode="slide" confirmLabel="Slide to Delete" confirmDisabled={busy} onCancel={() => { if (!busy) setDeleting(null); }} onConfirm={async () => {
      if (!deleting || busy) return false; setBusy(true); setError('');
      try { await remove(deleting.id); setDeleting(null); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; } finally { setBusy(false); }
    }}>{error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}</AlertModal>
  </View>;
}

const highlightNames = ['Gold', 'Green', 'Blue', 'Purple', 'Rose'];
function FilterPill({ selected = false, children, icon, swatch, onPress }: { selected?: boolean; children: React.ReactNode; icon?: string; swatch?: string; onPress: () => void }) {
  const { colors } = useTheme();
  const foreground = selected ? colors.onPrimary : colors.onSurface;
  return <Chip selected={selected} showSelectedCheck={false} onPress={onPress} icon={swatch ? props => <Icon source="circle" {...props} color={swatch} /> : icon ? props => <Icon source={icon} {...props} color={foreground} /> : undefined} style={{ backgroundColor: selected ? colors.primary : colors.surface }} textStyle={{ color: foreground }}>{children}</Chip>;
}

function SelectionPill({ children, onClose, icon }: { children: React.ReactNode; onClose: () => void; icon?: React.ComponentProps<typeof Chip>['icon'] }) {
  const { colors } = useTheme();
  return <Chip icon={icon} onClose={onClose} closeIcon={props => <Icon source="close" {...props} color={colors.onPrimary} />} style={{ backgroundColor: colors.primary }} textStyle={{ color: colors.onPrimary }} theme={{ colors: { onSurfaceVariant: colors.onPrimary } }}>{children}</Chip>;
}
