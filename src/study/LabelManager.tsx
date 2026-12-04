import React from 'react';
import { View } from 'react-native';
import { Button, IconButton, Text, TextInput, useTheme } from 'react-native-paper';
import { SettingsModal } from '@/src/settings/SettingsModal';
import { AlertModal } from '@/components/alert/AlertModal';
import { useStudy } from './StudyProvider';
import type { LabelKind, StudyLabel } from './model';
export function LabelManager({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const { removeLabel } = useStudy(), theme = useTheme();
  const [deleting, setDeleting] = React.useState<{ group: LabelKind; label: StudyLabel } | null>(null);
  const [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  return <>
    <SettingsModal keyboardAware visible={visible} title="Collections & Tags" dismissable={!deleting && !busy} onDismiss={onDismiss}>
      <LabelGroup group="collections" onDelete={label => { setError(''); setDeleting({ group: 'collections', label }); }} />
      <LabelGroup group="tags" onDelete={label => { setError(''); setDeleting({ group: 'tags', label }); }} />
    </SettingsModal>
    <AlertModal isOpen={!!deleting} title={deleting?.group === 'tags' ? 'Delete Tag?' : 'Delete Collection?'} message={`Remove “${deleting?.label.name ?? ''}”? Saved verses and notes will be kept.`} destructive confirmMode="slide" confirmLabel="Slide to Delete" confirmDisabled={busy} onCancel={() => { if (!busy) setDeleting(null); }} onConfirm={async () => {
      if (!deleting || busy) return false; setBusy(true); setError('');
      try { await removeLabel(deleting.group, deleting.label.id); setDeleting(null); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; } finally { setBusy(false); }
    }}>{error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}</AlertModal>
  </>;
}
function LabelGroup({ group, onDelete }: { group: LabelKind; onDelete: (label: StudyLabel) => void }) {
  const { data, label } = useStudy(), theme = useTheme();
  const [editing, setEditing] = React.useState<string | undefined>(), [name, setName] = React.useState(''), [error, setError] = React.useState(''), [busy, setBusy] = React.useState(false);
  const save = async () => {
    if (busy || !name.trim()) return; setBusy(true); setError('');
    try { await label(group, name, editing); setName(''); setEditing(undefined); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return <View style={{ gap: 10 }}>
    <Text variant="titleLarge">{group === 'tags' ? 'Tags' : 'Collections'}</Text>
    {!data[group].length ? <Text style={{ color: theme.colors.onSurfaceVariant }}>Create one to organise your saved material.</Text> : null}
    {data[group].map(l => <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}><Text>{l.name}</Text><Text variant="bodySmall">{data.items.filter(i => (group === 'tags' ? i.tagIds : i.collectionIds).includes(l.id)).length} saved items</Text></View>
      <IconButton icon="pencil-outline" accessibilityLabel={`Rename ${l.name}`} disabled={busy} onPress={() => { setEditing(l.id); setName(l.name); setError(''); }} />
      <IconButton icon="delete-outline" accessibilityLabel={`Delete ${l.name}`} disabled={busy} onPress={() => { if (editing === l.id) { setEditing(undefined); setName(''); } onDelete(l); }} />
    </View>)}
    <TextInput mode="outlined" label={editing ? 'Rename' : group === 'tags' ? 'New Tag' : 'New Collection'} value={name} maxLength={60} disabled={busy} onChangeText={setName} returnKeyType="done" onSubmitEditing={() => void save()} theme={{ roundness: 18 }} />
    {error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>{editing ? <Button disabled={busy} onPress={() => { setEditing(undefined); setName(''); }}>Cancel</Button> : null}<Button mode="contained" loading={busy} disabled={busy || !name.trim()} onPress={() => void save()}>{editing ? 'Save' : 'Create'}</Button></View>
  </View>;
}
