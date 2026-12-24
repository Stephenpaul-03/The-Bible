import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Chip, Icon, Text, useTheme } from 'react-native-paper';
import { scriptFontStyle } from '@/theme/scriptFonts';
import { DesignText } from '@/components/DesignText';
import { OverflowMenu } from '@/components/OverflowMenu';
import { AlertModal } from '@/components/alert/AlertModal';
import { useStudy } from './StudyProvider';
import { useStudyPassage } from './useStudyPassage';
import { StudyUnavailableModal } from './StudyUnavailableModal';
import { labelIcon, labelColor } from './labelAppearance';
import { studyReference, type StudyItem } from './model';
export function StudyItemCard({ item, onEdit, onOpen, showTranslation = true, cardSurface = false }: { item: StudyItem; onEdit: (item: StudyItem) => void; onOpen: (item: StudyItem) => void; showTranslation?: boolean; cardSurface?: boolean }) {
  const { data, remove } = useStudy(), theme = useTheme();
  const { t, language } = useAppLanguage();
  const [deleting, setDeleting] = React.useState(false), [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  const [unavailable, setUnavailable] = React.useState(false);
  const { loading, passage, displayed } = useStudyPassage(item);
  const open = () => {
    if (loading) return;
    if (passage?.issue) { setUnavailable(true); return; }
    onOpen(displayed);
  };
  const edit = () => onEdit(passage && !passage.issue ? displayed : item);
  const press = () => { if (!loading && passage?.issue) setUnavailable(true); else if (item.kind === 'note') edit(); else open(); };
  const section = { icon: item.kind === 'note' ? 'note-text-outline' : item.kind === 'highlight' ? 'marker' : 'bookmark-outline' };
  return <><View style={{ borderRadius: 22, borderWidth: 1, borderColor: theme.colors.outlineVariant, backgroundColor: cardSurface ? theme.colors.surface : theme.colors.background, overflow: 'hidden' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t(item.kind === 'note' ? 'study.cardEditNote' : 'study.cardOpenVerse', { reference: studyReference(displayed) })} disabled={loading} onPress={press} style={{ padding: 18, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon source={section.icon} size={20} color={item.kind === 'highlight' ? item.color : theme.colors.primary} /><Text variant="titleMedium" style={{ flex: 1, ...scriptFontStyle(studyReference(displayed), true) }}>{studyReference(displayed)}</Text></View>
            <Text numberOfLines={3} style={{ fontFamily: 'Lora', lineHeight: 24, ...scriptFontStyle(displayed.text) }}>{loading ? t('study.loadingVerse') : displayed.text}</Text>
            {item.kind === 'note' ? <Text numberOfLines={4} style={scriptFontStyle(item.note)}>{item.note}</Text> : null}
            {item.collectionIds.length || item.tagIds.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(['collections', 'tags'] as const).flatMap(group => data[group].filter(label => (group === 'collections' ? item.collectionIds : item.tagIds).includes(label.id)).map(label => <Chip key={`${group}:${label.id}`} compact textStyle={scriptFontStyle(label.name)} icon={props => <Icon source={labelIcon(label, group)} {...props} color={labelColor(label)} />} style={{ backgroundColor: `${labelColor(label)}22` }}>{label.name}</Chip>))}</View> : null}
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 4 }}><DesignText variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{new Date(item.createdAt).toLocaleDateString(language)}{showTranslation ? ` · ${displayed.translation}` : ''}{passage?.issue ? ' · ' + t('study.unavailable') : ''}</DesignText><OverflowMenu exitDirection="right" label={t('common.actionsFor', { name: studyReference(item) })} actions={[
            { key: 'edit', label: item.kind === 'note' ? t('study.editNote') : t('common.editDetails'), icon: 'pencil-outline', onPress: edit },
            { key: 'open', label: t('study.openVerse'), icon: 'book-open-variant', disabled: loading, onPress: open },
            { key: 'delete', label: t('common.delete'), icon: 'delete-outline', onPress: () => { setError(''); setDeleting(true); } },
          ]} /></View>
        </View>
    <StudyUnavailableModal visible={unavailable} source={item} passage={passage} onDismiss={() => setUnavailable(false)} onOpen={onOpen} onEdit={edit} />
    <AlertModal isOpen={deleting} title={t('study.deleteItem')} message={t('study.deleteItemBody')} destructive confirmMode="slide" confirmLabel={t('common.swipeDelete')} confirmDisabled={busy} onCancel={() => { if (!busy) setDeleting(false); }} onConfirm={async () => {
      if (!deleting || busy) return false; setBusy(true); setError('');
      try { await remove(item.id); setDeleting(false); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; } finally { setBusy(false); }
    }}>{error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}</AlertModal>
  </>;
}
