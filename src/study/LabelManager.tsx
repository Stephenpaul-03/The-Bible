import React from 'react';
import { View } from 'react-native';
import { Button, Searchbar, Text } from 'react-native-paper';
import { SettingsModal } from '@/src/settings/SettingsModal';
import { useStudy } from './StudyProvider';
import { LabelEditor, type LabelEditDraft } from './LabelEditor';
import { LabelBox } from './LabelBox';
import { filterStudyLabels, type LabelKind } from './model';
export function LabelManager({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const { data } = useStudy();
  const [query, setQuery] = React.useState(''), [editing, setEditing] = React.useState<LabelEditDraft | null>(null), [editorOpen, setEditorOpen] = React.useState(false);
  const edit = (draft: LabelEditDraft) => { setEditorOpen(true); setEditing(draft); };
  const filtered = filterStudyLabels(data, query);
  return <>
    <SettingsModal keyboardAware={!editorOpen} keyboardScroll={false} visible={visible} title="Collections & Tags" dismissable={!editorOpen} onDismiss={onDismiss}>
      <Searchbar placeholder="Search Collections & Tags" accessibilityLabel="Search collections and tags" value={query} onChangeText={setQuery} />
      {(['collections', 'tags'] as LabelKind[]).map(group => <View key={group} style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text variant="titleLarge">{group === 'collections' ? 'Collections' : 'Tags'}</Text><Button compact icon="plus" onPress={() => edit({ group })}>Create</Button></View>
        <LabelBox group={group} labels={filtered[group]} query={query} counts={Object.fromEntries(data[group].map(label => [label.id, data.items.filter(item => (group === 'collections' ? item.collectionIds : item.tagIds).includes(label.id)).length]))} onPress={label => edit({ group, label })} />
      </View>)}
    </SettingsModal>
    <LabelEditor draft={editing} onDismiss={() => setEditing(null)} onHidden={() => setEditorOpen(false)} />
  </>;
}
