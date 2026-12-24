import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Chip, Icon, useTheme } from 'react-native-paper';
import { DesignText as Text } from '@/components/DesignText';
import { EmptyState } from '@/components/EmptyStates';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { labelIcon, labelColor } from './labelAppearance';
import type { LabelKind, StudyLabel } from './model';
export function LabelBox({ group, labels, query = '', selected, disabled, counts, onPress, bounded = true }: { bounded?: boolean; group: LabelKind; labels: StudyLabel[]; query?: string; selected?: string[]; disabled?: boolean; counts?: Record<string, number>; onPress: (label: StudyLabel) => void }) {
  const theme = useTheme(), { fontScale } = useWindowDimensions();
  const { t } = useAppLanguage();
  const collections = group === 'collections';
  const rowHeight = Math.max(collections ? 104 : 48, Math.ceil((collections ? 72 : 32) * fontScale));
  return <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ height: bounded ? rowHeight * 3 + 18 : undefined, flex: bounded ? undefined : 1, flexGrow: bounded ? 0 : 1, borderRadius: 20, borderWidth: bounded ? 1 : 0, borderColor: theme.colors.outlineVariant }} contentContainerStyle={{ padding: 12, flexGrow: labels.length ? 0 : 1, justifyContent: labels.length ? 'flex-start' : 'center' }}>
    {!labels.length ? <EmptyState icon={collections ? 'folder-outline' : 'tag-outline'} title={query.trim() ? t('study.noLabelMatches') : collections ? t('study.noCollections') : t('study.noTags')} subtitle={query.trim() ? t('study.tryLabelName') : collections ? t('study.collectionsHint') : t('study.tagsHint')} /> : collections ? <EqualColumnGrid columns={2} gap={8} items={labels} keyExtractor={label => label.id} renderItem={label => {
      const checked = selected?.includes(label.id) ?? false;
      return <Pressable accessibilityRole={selected ? 'checkbox' : 'button'} accessibilityLabel={label.name} accessibilityState={selected ? { checked } : undefined} disabled={disabled} onPress={() => onPress(label)} style={{ minHeight: rowHeight - 8, borderRadius: 18, padding: 12, gap: 6, justifyContent: 'center', backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: checked ? theme.colors.primary : selected ? 'transparent' : theme.colors.outlineVariant }}><Icon source={checked ? 'check-circle-outline' : labelIcon(label, group)} size={24} color={labelColor(label)} /><Text numberOfLines={1} variant="titleSmall">{label.name}</Text>{counts ? <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{t('study.savedItems', { count: counts[label.id] ?? 0 })}</Text> : null}</Pressable>;
    }} /> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{labels.map(label => <Chip key={label.id} style={{ maxWidth: '100%', height: rowHeight - 8, justifyContent: 'center', backgroundColor: `${labelColor(label)}22`, borderWidth: 1, borderColor: selected ? selected.includes(label.id) ? theme.colors.primary : 'transparent' : `${labelColor(label)}88` }} textStyle={{ color: theme.colors.onSurface }} ellipsizeMode="tail" icon={props => <Icon source={labelIcon(label, group)} {...props} color={labelColor(label)} />} selected={selected?.includes(label.id)} disabled={disabled} accessibilityLabel={label.name} onPress={() => onPress(label)}>{label.name}</Chip>)}</View>}
  </ScrollView>;
}
