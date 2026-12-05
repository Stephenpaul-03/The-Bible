import React from 'react';
import { View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { LabelBox } from './LabelBox';
import { useStudy } from './StudyProvider';
import { LabelEditor, type LabelEditDraft } from './LabelEditor';
import { filterStudyLabels } from './model';
import type { LabelKind } from './model';
export function LabelPicker({ group, selected, onChange, disabled, query = '', onEditorChange }: { group: LabelKind; selected: string[]; onChange: (ids: string[]) => void; disabled?: boolean; query?: string; onEditorChange?: (open: boolean) => void }) {
  const { data } = useStudy();
  const [editing, setEditing] = React.useState<LabelEditDraft | null>(null);
  const labels = filterStudyLabels(data, query)[group];
  return <View style={{ gap: 8 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text variant="titleSmall">{group === 'collections' ? 'Collections' : 'Tags'}</Text><Button compact icon="plus" disabled={disabled} onPress={() => { onEditorChange?.(true); setEditing({ group }); }}>Create</Button></View>
    <LabelBox group={group} labels={labels} query={query} selected={selected} disabled={disabled} onPress={label => onChange(selected.includes(label.id) ? selected.filter(id => id !== label.id) : [...selected, label.id])} />
    <LabelEditor draft={editing} onDismiss={() => setEditing(null)} onSaved={id => onChange([...new Set([...selected, id])])} onHidden={() => onEditorChange?.(false)} />
  </View>;
}
