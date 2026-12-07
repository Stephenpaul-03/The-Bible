import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Button, Chip, Icon, IconButton, Searchbar, Text, useTheme } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootParamList } from '@/navigation/types';
import { OverflowMenu } from '@/components/OverflowMenu';
import { AlertModal } from '@/components/alert/AlertModal';
import { EmptyState } from '@/components/EmptyStates';
import { FlowDisclosure } from '@/components/animations/FlowDisclosure';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { SettingsModal } from '../settings/SettingsModal';
import { useBible } from '../bible/BibleProvider';
import { readerData } from '../bible/readerData';
import { useStudy } from '../study/StudyProvider';
import { StudyItemEditor } from '../study/StudyItemEditor';
import { labelIcon, labelColor } from '../study/labelAppearance';
import { studySections } from '../study/StudyHeader';
import { selectStudy, studyReference, type StudyItem, type StudyKind, type StudySort } from '../study/model';
export function StudyScreen({ kind }: { kind: StudyKind }) {
  const { data, ready, error: storageError, reload, remove } = useStudy(), { translations } = useBible(), theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const [query, setQuery] = React.useState(''), [search, setSearch] = React.useState(false), [sort, setSort] = React.useState<StudySort>('newest');
  const [filters, setFilters] = React.useState(false), [collection, setCollection] = React.useState<string | null>(null), [tag, setTag] = React.useState<string | null>(null), [translation, setTranslation] = React.useState<string | null>(null), [book, setBook] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<StudyItem | null>(null), [deleting, setDeleting] = React.useState<StudyItem | null>(null);
  const [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  const pendingVerse = React.useRef<StudyItem | null>(null);
  const selectedCollection = data.collections.some(l => l.id === collection) ? collection : null;
  const selectedTag = data.tags.some(l => l.id === tag) ? tag : null;
  const items = selectStudy(data, kind, search ? query : '', sort, selectedCollection, selectedTag, translation, book);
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
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: 8 }}>
      <Text variant="labelLarge" style={{ paddingLeft: 8 }}>{ready ? `${items.length} saved` : 'Study'}</Text>
      <View style={{ flexDirection: 'row' }}><IconButton icon={search ? 'close' : 'magnify'} accessibilityLabel={search ? 'Close study search' : 'Search study'} onPress={() => setSearch(s => !s)} />
        <IconButton icon="filter-variant" accessibilityLabel="Filter study" onPress={() => setFilters(true)} />
        <OverflowMenu icon="sort" label="Sort study" actions={[
          { key: 'newest', label: 'Newest First', onPress: () => setSort('newest') }, { key: 'oldest', label: 'Oldest First', onPress: () => setSort('oldest') }, { key: 'biblical', label: 'Biblical Order', onPress: () => setSort('biblical') },
        ]} />
      </View>
    </View>
    <FlowDisclosure open={search}><View style={{ paddingHorizontal: 12, paddingBottom: 12 }}><Searchbar placeholder="Search Study" accessibilityLabel="Search saved study" value={query} onChangeText={setQuery} /></View></FlowDisclosure>
    {selectedCollection || selectedTag || translation || book ? <View style={{ paddingHorizontal: 16, paddingBottom: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {selectedCollection ? <Chip onClose={() => setCollection(null)}>{data.collections.find(l => l.id === selectedCollection)?.name}</Chip> : null}
      {selectedTag ? <Chip onClose={() => setTag(null)}>{data.tags.find(l => l.id === selectedTag)?.name}</Chip> : null}
      {book ? <Chip onClose={() => setBook(null)}>{data.items.find(i => i.reference.bookId === book)?.bookName ?? book}</Chip> : null}
      {translation ? <Chip onClose={() => setTranslation(null)}>{data.items.find(i => i.reference.translationId === translation)?.translation ?? translation}</Chip> : null}
    </View> : null}
    <FlatList key={kind} data={items} keyExtractor={item => item.id} keyboardShouldPersistTaps="handled" initialNumToRender={8} windowSize={7}
      contentContainerStyle={{ flexGrow: 1, justifyContent: items.length ? 'flex-start' : 'center', padding: 16, paddingTop: items.length ? 8 : 16, paddingBottom: items.length ? 24 : 16, width: '100%', maxWidth: 840, alignSelf: 'center' }}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      ListHeaderComponent={<View style={{ gap: 12 }}>
      {error || storageError ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error || storageError}</Text> : null}
      {!ready ? <View><Text>{storageError ? 'Your Study data has not been changed.' : 'Opening your study…'}</Text>{storageError ? <Button onPress={() => void reload()}>Retry</Button> : null}</View> : null}
      </View>}
      ListEmptyComponent={ready ? <EmptyState icon={section.icon} title={search && query || selectedCollection || selectedTag || translation || book ? 'No Matching Items' : `No ${section.title} Yet`} subtitle={search && query || selectedCollection || selectedTag || translation || book ? 'Try another search or clear your filters.' : `Tap a verse in the reader to ${kind === 'bookmark' ? 'bookmark it' : kind === 'highlight' ? 'highlight it' : 'add a note'}.`} /> : null}
      renderItem={({ item, index }) => {
        const available = translations.some(t => t.id === item.reference.translationId);
        return <StaggerItem key={item.id} index={index}><View style={{ borderRadius: 22, borderWidth: 1, borderColor: theme.colors.outlineVariant, backgroundColor: theme.colors.background, overflow: 'hidden' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${studyReference(item)}${item.kind === 'note' ? ', edit note' : ', open verse'}`} disabled={!available && item.kind !== 'note'} onPress={() => { if (item.kind === 'note') setEditing(item); else void open(item); }} style={{ padding: 18, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon source={section.icon} size={20} color={item.kind === 'highlight' ? item.color : theme.colors.primary} /><Text variant="titleMedium" style={{ flex: 1 }}>{studyReference(item)}</Text></View>
            <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>{item.translation}{!available ? ' · Translation Unavailable' : ''}</Text>
            <Text numberOfLines={3} style={{ fontFamily: 'Lora', lineHeight: 24 }}>{item.text}</Text>
            {item.kind === 'note' ? <Text numberOfLines={4}>{item.note}</Text> : null}
            {item.collectionIds.length || item.tagIds.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{data.collections.filter(l => item.collectionIds.includes(l.id)).map(l => <View key={l.id} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Icon source={labelIcon(l, 'collections')} size={14} color={theme.colors.onSurfaceVariant} /><Text variant="labelSmall">{l.name}</Text></View>)}{data.tags.filter(l => item.tagIds.includes(l.id)).map(l => <Chip key={l.id} compact icon={props => <Icon source={labelIcon(l, 'tags')} {...props} color={labelColor(l)} />} style={{ backgroundColor: `${labelColor(l)}22` }}>{l.name}</Chip>)}</View> : null}
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 4 }}><Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{new Date(item.createdAt).toLocaleDateString()}</Text><OverflowMenu label={`Actions for ${studyReference(item)}`} actions={[
            { key: 'edit', label: item.kind === 'note' ? 'Edit Note' : 'Edit Details', icon: 'pencil-outline', onPress: () => setEditing(item) },
            { key: 'open', label: 'Open Verse', icon: 'book-open-variant', disabled: !available, onPress: () => void open(item) },
            { key: 'delete', label: 'Delete', icon: 'delete-outline', onPress: () => { setError(''); setDeleting(item); } },
          ]} /></View>
        </View></StaggerItem>;
      }}
    />
    <SettingsModal visible={filters} title="Filter Study" onDismiss={() => setFilters(false)}>
      <Text variant="titleMedium">Collections</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip selected={!selectedCollection} onPress={() => setCollection(null)}>All</Chip>{data.collections.map(l => <Chip key={l.id} icon={labelIcon(l, 'collections')} selected={selectedCollection === l.id} onPress={() => setCollection(l.id)}>{l.name}</Chip>)}</View>
      <Text variant="titleMedium">Tags</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip selected={!selectedTag} onPress={() => setTag(null)}>All</Chip>{data.tags.map(l => <Chip key={l.id} icon={props => <Icon source={labelIcon(l, 'tags')} {...props} color={labelColor(l)} />} style={{ backgroundColor: `${labelColor(l)}22` }} selected={selectedTag === l.id} onPress={() => setTag(l.id)}>{l.name}</Chip>)}</View>
      <Text variant="titleMedium">Book</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip selected={!book} onPress={() => setBook(null)}>All</Chip>{[...new Set(data.items.map(i => i.reference.bookId))].map(id => <Chip key={id} selected={book === id} onPress={() => setBook(id)}>{data.items.find(i => i.reference.bookId === id)?.bookName}</Chip>)}</View>
      <Text variant="titleMedium">Translation</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip selected={!translation} onPress={() => setTranslation(null)}>All</Chip>{[...new Set(data.items.map(i => i.reference.translationId))].map(id => <Chip key={id} selected={translation === id} onPress={() => setTranslation(id)}>{data.items.find(i => i.reference.translationId === id)?.translation}</Chip>)}</View>
      <Button onPress={() => { setCollection(null); setTag(null); setTranslation(null); setBook(null); }}>Clear Filters</Button><Button mode="contained" onPress={() => setFilters(false)}>Done</Button>
    </SettingsModal>
    <StudyItemEditor draft={editing} onDismiss={() => setEditing(null)} onOpenVerse={editing && translations.some(t => t.id === editing.reference.translationId) ? () => { pendingVerse.current = editing; setEditing(null); } : undefined} onHidden={() => { const item = pendingVerse.current; pendingVerse.current = null; if (item) void open(item); }} />
    <AlertModal isOpen={!!deleting} title="Delete Saved Item?" message="Remove this item from Study? Scripture and your other saved items will be kept." destructive confirmMode="slide" confirmLabel="Slide to Delete" confirmDisabled={busy} onCancel={() => { if (!busy) setDeleting(null); }} onConfirm={async () => {
      if (!deleting || busy) return false; setBusy(true); setError('');
      try { await remove(deleting.id); setDeleting(null); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; } finally { setBusy(false); }
    }}>{error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}</AlertModal>
  </View>;
}
