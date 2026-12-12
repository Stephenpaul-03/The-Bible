import React from 'react';
import { Pressable, View } from 'react-native';
import { Chip, Icon, Text, useTheme } from 'react-native-paper';
import { OverflowMenu } from '@/components/OverflowMenu';
import { AlertModal } from '@/components/alert/AlertModal';
import { useStudy } from './StudyProvider';
import { labelIcon, labelColor } from './labelAppearance';
import { studyReference, type StudyItem } from './model';
export function StudyItemCard({ item, available, onEdit, onOpen, showTranslation = true, cardSurface = false }: { item: StudyItem; available: boolean; onEdit: (item: StudyItem) => void; onOpen: (item: StudyItem) => void; showTranslation?: boolean; cardSurface?: boolean }) {
  const { data, remove } = useStudy(), theme = useTheme();
  const [deleting, setDeleting] = React.useState(false), [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  const section = { icon: item.kind === 'note' ? 'note-text-outline' : item.kind === 'highlight' ? 'marker' : 'bookmark-outline' };
  return <><View style={{ borderRadius: 22, borderWidth: 1, borderColor: theme.colors.outlineVariant, backgroundColor: cardSurface ? theme.colors.surface : theme.colors.background, overflow: 'hidden' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${studyReference(item)}${item.kind === 'note' ? ', edit note' : ', open verse'}`} disabled={!available && item.kind !== 'note'} onPress={() => { if (item.kind === 'note') onEdit(item); else onOpen(item); }} style={{ padding: 18, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon source={section.icon} size={20} color={item.kind === 'highlight' ? item.color : theme.colors.primary} /><Text variant="titleMedium" style={{ flex: 1 }}>{studyReference(item)}</Text></View>
            <Text numberOfLines={3} style={{ fontFamily: 'Lora', lineHeight: 24 }}>{item.text}</Text>
            {item.kind === 'note' ? <Text numberOfLines={4}>{item.note}</Text> : null}
            {item.collectionIds.length || item.tagIds.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{data.collections.filter(l => item.collectionIds.includes(l.id)).map(l => <View key={l.id} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Icon source={labelIcon(l, 'collections')} size={14} color={labelColor(l)} /><Text variant="labelSmall">{l.name}</Text></View>)}{data.tags.filter(l => item.tagIds.includes(l.id)).map(l => <Chip key={l.id} compact icon={props => <Icon source={labelIcon(l, 'tags')} {...props} color={labelColor(l)} />} style={{ backgroundColor: `${labelColor(l)}22` }}>{l.name}</Chip>)}</View> : null}
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 4 }}><Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{new Date(item.createdAt).toLocaleDateString()}{showTranslation ? ` · ${item.translation}` : ''}{!available ? ' · Unavailable' : ''}</Text><OverflowMenu exitDirection="right" label={`Actions for ${studyReference(item)}`} actions={[
            { key: 'edit', label: item.kind === 'note' ? 'Edit Note' : 'Edit Details', icon: 'pencil-outline', onPress: () => onEdit(item) },
            { key: 'open', label: 'Open Verse', icon: 'book-open-variant', disabled: !available, onPress: () => onOpen(item) },
            { key: 'delete', label: 'Delete', icon: 'delete-outline', onPress: () => { setError(''); setDeleting(true); } },
          ]} /></View>
        </View>
    <AlertModal isOpen={deleting} title="Delete Saved Item?" message="Remove this item from Study? Scripture and your other saved items will be kept." destructive confirmMode="slide" confirmLabel="Slide to Delete" confirmDisabled={busy} onCancel={() => { if (!busy) setDeleting(false); }} onConfirm={async () => {
      if (!deleting || busy) return false; setBusy(true); setError('');
      try { await remove(item.id); setDeleting(false); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; } finally { setBusy(false); }
    }}>{error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}</AlertModal>
  </>;
}
