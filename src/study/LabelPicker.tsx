import React from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Button, Icon, Text, useTheme } from 'react-native-paper';
import { useStudy } from './StudyProvider';
import { LabelEditor, type LabelEditDraft } from './LabelEditor';
import { filterStudyLabels } from './model';
import type { LabelKind } from './model';
export function LabelPicker({ group, selected, onChange, disabled, query = '', onEditorChange }: { group: LabelKind; selected: string[]; onChange: (ids: string[]) => void; disabled?: boolean; query?: string; onEditorChange?: (open: boolean) => void }) {
  const { data } = useStudy(), theme = useTheme(), { fontScale } = useWindowDimensions();
  const [editing, setEditing] = React.useState<LabelEditDraft | null>(null);
  const rowHeight = Math.max(48, Math.ceil(32 * fontScale));
  const labels = filterStudyLabels(data, query)[group];
  return <View style={{ gap: 8 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text variant="titleSmall">{group === 'collections' ? 'Collections' : 'Tags'}</Text><Button compact icon="plus" disabled={disabled} onPress={() => { onEditorChange?.(true); setEditing({ group }); }}>Create</Button></View>
    <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ height: rowHeight * 3 + 2, flexGrow: 0, borderWidth: 1, borderRadius: 18, borderColor: theme.colors.outlineVariant }}>
      {!labels.length ? <Text style={{ padding: 14, color: theme.colors.onSurfaceVariant }}>{query.trim() ? 'No matches.' : 'None yet.'}</Text> : null}
      {labels.map(l => <Pressable key={l.id} accessibilityRole="checkbox" accessibilityLabel={l.name} accessibilityState={{ checked: selected.includes(l.id) }} disabled={disabled} onPress={() => onChange(selected.includes(l.id) ? selected.filter(id => id !== l.id) : [...selected, l.id])} style={{ height: rowHeight, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon source={selected.includes(l.id) ? 'checkbox-marked' : 'checkbox-blank-outline'} color={selected.includes(l.id) ? theme.colors.primary : theme.colors.onSurfaceVariant} size={22} /><Text numberOfLines={1} style={{ flex: 1 }}>{l.name}</Text></Pressable>)}
    </ScrollView>
    <LabelEditor draft={editing} onDismiss={() => setEditing(null)} onSaved={id => onChange([...new Set([...selected, id])])} onHidden={() => onEditorChange?.(false)} />
  </View>;
}
