import React from 'react';
import { Button, Searchbar, Text } from 'react-native-paper';
import { SettingsModal } from '@/src/settings/SettingsModal';
import { LabelBox } from './LabelBox';
import { useStudy } from './StudyProvider';
import { filterStudyLabels, type LabelKind } from './model';
/** Selection changes belong to the unsaved note/highlight until its Save action. */
export function LabelPicker({ group, visible, selected, onChange, onDismiss, onHidden }: { group: LabelKind; visible: boolean; selected: string[]; onChange: (ids: string[]) => void; onDismiss: () => void; onHidden: () => void }) {
  const { data } = useStudy();
  const [query, setQuery] = React.useState('');
  React.useEffect(() => { if (visible) setQuery(''); }, [visible, group]);
  const labels = filterStudyLabels(data, query)[group];
  const title = group === 'collections' ? 'Collections' : 'Tags';
  return <SettingsModal forceSheet keyboardAware keyboardScroll={false} zIndex={1400} visible={visible} title={title} onDismiss={onDismiss} onHidden={onHidden}>
    <Searchbar placeholder={`Search ${title}`} accessibilityLabel={`Search ${title.toLowerCase()}`} value={query} onChangeText={setQuery} />
    <LabelBox group={group} labels={labels} query={query} selected={selected} onPress={label => onChange(selected.includes(label.id) ? selected.filter(id => id !== label.id) : [...selected, label.id])} />
    <Text variant="bodySmall">Create and manage collections and tags in Settings.</Text>
    <Button disabled={!selected.length} onPress={() => onChange([])}>Clear Selection</Button>
    <Button mode="contained" onPress={onDismiss}>Done</Button>
  </SettingsModal>;
}
