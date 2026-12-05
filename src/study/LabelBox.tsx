import React from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Chip, Icon, Text, useTheme } from 'react-native-paper';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import type { LabelKind, StudyLabel } from './model';
export function LabelBox({ group, labels, query = '', selected, disabled, counts, onPress }: { group: LabelKind; labels: StudyLabel[]; query?: string; selected?: string[]; disabled?: boolean; counts?: Record<string, number>; onPress: (label: StudyLabel) => void }) {
  const theme = useTheme(), { fontScale } = useWindowDimensions();
  const collections = group === 'collections';
  const rowHeight = Math.max(collections ? 104 : 48, Math.ceil((collections ? 72 : 32) * fontScale));
  return <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ height: rowHeight * 3 + 18, flexGrow: 0, borderRadius: 20, borderWidth: 1, borderColor: theme.colors.outlineVariant }} contentContainerStyle={{ padding: 12, flexGrow: labels.length ? 0 : 1, justifyContent: labels.length ? 'flex-start' : 'center' }}>
    {!labels.length ? <View style={{ alignItems: 'center', gap: 8, padding: 8 }}><Icon source={collections ? 'folder-outline' : 'tag-outline'} size={32} color={theme.colors.onSurfaceVariant} /><Text variant="titleSmall" style={{ textAlign: 'center' }}>{query.trim() ? 'No Matches' : collections ? 'No Collections Yet' : 'No Tags Yet'}</Text><Text variant="bodySmall" style={{ textAlign: 'center', color: theme.colors.onSurfaceVariant }}>{query.trim() ? 'Try another name.' : collections ? 'Create a collection to group saved material.' : 'Create a tag to label saved material.'}</Text></View> : collections ? <EqualColumnGrid columns={2} gap={8} items={labels} keyExtractor={label => label.id} renderItem={label => {
      const checked = selected?.includes(label.id) ?? false;
      return <Pressable accessibilityRole={selected ? 'checkbox' : 'button'} accessibilityLabel={label.name} accessibilityState={selected ? { checked } : undefined} disabled={disabled} onPress={() => onPress(label)} style={{ minHeight: rowHeight - 8, borderRadius: 18, padding: 12, gap: 6, justifyContent: 'center', backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: checked ? theme.colors.primary : theme.colors.outlineVariant }}><Icon source={checked ? 'folder-check-outline' : 'folder-outline'} size={24} color={checked ? theme.colors.primary : theme.colors.onSurfaceVariant} /><Text numberOfLines={1} variant="titleSmall">{label.name}</Text>{counts ? <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{counts[label.id] ?? 0} saved items</Text> : null}</Pressable>;
    }} /> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{labels.map(label => <Chip key={label.id} style={{ maxWidth: '100%', height: rowHeight - 8, justifyContent: 'center' }} ellipsizeMode="tail" icon="tag-outline" selected={selected?.includes(label.id)} disabled={disabled} accessibilityLabel={label.name} onPress={() => onPress(label)}>{label.name}</Chip>)}</View>}
  </ScrollView>;
}
