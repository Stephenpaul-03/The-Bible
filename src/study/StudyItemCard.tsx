import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Chip, Icon, Text, useTheme } from 'react-native-paper';
import { DesignText } from '@/components/DesignText';
import { OverflowMenu } from '@/components/OverflowMenu';
import { AlertModal } from '@/components/alert/AlertModal';
import { useStudy } from './StudyProvider';
import { readerData } from '../bible/readerData';
import { labelIcon, labelColor } from './labelAppearance';
import { studyReference, type StudyItem } from './model';
export function StudyItemCard({ item, available, onEdit, onOpen, showTranslation = true, cardSurface = false }: { item: StudyItem; available: boolean; onEdit: (item: StudyItem) => void; onOpen: (item: StudyItem) => void; showTranslation?: boolean; cardSurface?: boolean }) {
  const { data, remove } = useStudy(), theme = useTheme();
  const { t, language } = useAppLanguage();
  const [deleting, setDeleting] = React.useState(false), [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  const [resolvedText, setResolvedText] = React.useState('');
  React.useEffect(() => {
    let alive = true; setResolvedText('');
    if (!item.text && available) void readerData.chapter(item.reference).then(chapter => {
      if (alive) setResolvedText(chapter?.verses.find(verse => verse.number === item.reference.verse)?.text ?? '');
    }).catch(() => {});
    return () => { alive = false; };
  }, [item.text, item.reference, available]);
  const section = { icon: item.kind === 'note' ? 'note-text-outline' : item.kind === 'highlight' ? 'marker' : 'bookmark-outline' };
  return <><View style={{ borderRadius: 22, borderWidth: 1, borderColor: theme.colors.outlineVariant, backgroundColor: cardSurface ? theme.colors.surface : theme.colors.background, overflow: 'hidden' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t(item.kind === 'note' ? 'study.cardEditNote' : 'study.cardOpenVerse', { reference: studyReference(item) })} disabled={!available && item.kind !== 'note'} onPress={() => { if (item.kind === 'note') onEdit(item); else onOpen(item); }} style={{ padding: 18, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon source={section.icon} size={20} color={item.kind === 'highlight' ? item.color : theme.colors.primary} /><Text variant="titleMedium" style={{ flex: 1 }}>{studyReference(item)}</Text></View>
            <Text numberOfLines={3} style={{ fontFamily: 'Lora', lineHeight: 24 }}>{item.text || resolvedText}</Text>
            {item.kind === 'note' ? <Text numberOfLines={4}>{item.note}</Text> : null}
            {item.collectionIds.length || item.tagIds.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{data.collections.filter(l => item.collectionIds.includes(l.id)).map(l => <View key={l.id} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Icon source={labelIcon(l, 'collections')} size={14} color={labelColor(l)} /><Text variant="labelSmall">{l.name}</Text></View>)}{data.tags.filter(l => item.tagIds.includes(l.id)).map(l => <Chip key={l.id} compact icon={props => <Icon source={labelIcon(l, 'tags')} {...props} color={labelColor(l)} />} style={{ backgroundColor: `${labelColor(l)}22` }}>{l.name}</Chip>)}</View> : null}
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 4 }}><DesignText variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{new Date(item.createdAt).toLocaleDateString(language)}{showTranslation ? ` · ${item.translation}` : ''}{!available ? ' · ' + t('study.unavailable') : ''}</DesignText><OverflowMenu exitDirection="right" label={t('common.actionsFor', { name: studyReference(item) })} actions={[
            { key: 'edit', label: item.kind === 'note' ? t('study.editNote') : t('common.editDetails'), icon: 'pencil-outline', onPress: () => onEdit(item) },
            { key: 'open', label: t('study.openVerse'), icon: 'book-open-variant', disabled: !available, onPress: () => onOpen(item) },
            { key: 'delete', label: t('common.delete'), icon: 'delete-outline', onPress: () => { setError(''); setDeleting(true); } },
          ]} /></View>
        </View>
    <AlertModal isOpen={deleting} title={t('study.deleteItem')} message={t('study.deleteItemBody')} destructive confirmMode="slide" confirmLabel={t('common.swipeDelete')} confirmDisabled={busy} onCancel={() => { if (!busy) setDeleting(false); }} onConfirm={async () => {
      if (!deleting || busy) return false; setBusy(true); setError('');
      try { await remove(item.id); setDeleting(false); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; } finally { setBusy(false); }
    }}>{error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}</AlertModal>
  </>;
}
