import React from 'react';
import { View } from 'react-native';
import { Chip, IconButton, Text, TextInput, useTheme } from 'react-native-paper';
import { useStudy } from './StudyProvider';
import type { LabelKind } from './model';
export function LabelPicker({ group, selected, onChange, disabled }: { group: LabelKind; selected: string[]; onChange: (ids: string[]) => void; disabled?: boolean }) {
  const { data, label } = useStudy(), theme = useTheme();
  const [name, setName] = React.useState(''), [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  const add = async () => {
    if (busy || !name.trim()) return;
    setBusy(true); setError('');
    try { const id = await label(group, name); onChange([...selected, id]); setName(''); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  return <View style={{ gap: 10 }}>
    <Text variant="titleSmall">{group === 'collections' ? 'Collections' : 'Tags'}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{data[group].map(l => <Chip key={l.id} selected={selected.includes(l.id)} disabled={disabled || busy} accessibilityLabel={l.name} onPress={() => onChange(selected.includes(l.id) ? selected.filter(id => id !== l.id) : [...selected, l.id])}>{l.name}</Chip>)}</View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <TextInput mode="outlined" placeholder={group === 'collections' ? 'New Collection' : 'New Tag'} value={name} maxLength={60} disabled={disabled || busy} onChangeText={setName} onSubmitEditing={() => void add()} returnKeyType="done" theme={{ roundness: 18 }} style={{ flex: 1 }} />
      <IconButton icon="plus" accessibilityLabel={group === 'collections' ? 'Create collection' : 'Create tag'} loading={busy} disabled={disabled || busy || !name.trim()} onPress={() => void add()} />
    </View>
    {error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}
  </View>;
}
