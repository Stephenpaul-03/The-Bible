import React from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { Button, IconButton, Searchbar, Text, useTheme } from 'react-native-paper';
import { SettingsModal } from '@/src/settings/SettingsModal';
import { AlertModal } from '@/components/alert/AlertModal';
import { useStudy } from './StudyProvider';
import { LabelEditor, type LabelEditDraft } from './LabelEditor';
import { filterStudyLabels } from './model';
import type { LabelKind, StudyLabel } from './model';
export function LabelManager({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const { removeLabel } = useStudy(), theme = useTheme();
  const [query, setQuery] = React.useState(''), [editing, setEditing] = React.useState<LabelEditDraft | null>(null), [editorOpen, setEditorOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<{ group: LabelKind; label: StudyLabel } | null>(null);
  const [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  const edit = (draft: LabelEditDraft) => { setEditorOpen(true); setEditing(draft); };
  return <>
    <SettingsModal keyboardAware={!editorOpen} keyboardScroll={false} visible={visible} title="Collections & Tags" dismissable={!deleting && !busy && !editorOpen} onDismiss={onDismiss}>
      <Searchbar placeholder="Search Collections & Tags" accessibilityLabel="Search collections and tags" value={query} onChangeText={setQuery} />
      <LabelGroup group="collections" query={query} onEdit={edit} onDelete={label => { setError(''); setDeleting({ group: 'collections', label }); }} />
      <LabelGroup group="tags" query={query} onEdit={edit} onDelete={label => { setError(''); setDeleting({ group: 'tags', label }); }} />
    </SettingsModal>
    <LabelEditor draft={editing} onDismiss={() => setEditing(null)} onHidden={() => setEditorOpen(false)} />
    <AlertModal isOpen={!!deleting} title={deleting?.group === 'tags' ? 'Delete Tag?' : 'Delete Collection?'} message={`Remove “${deleting?.label.name ?? ''}”? Saved verses and notes will be kept.`} destructive confirmMode="slide" confirmLabel="Slide to Delete" confirmDisabled={busy} onCancel={() => { if (!busy) setDeleting(null); }} onConfirm={async () => {
      if (!deleting || busy) return false; setBusy(true); setError('');
      try { await removeLabel(deleting.group, deleting.label.id); setDeleting(null); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; } finally { setBusy(false); }
    }}>{error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}</AlertModal>
  </>;
}
function LabelGroup({ group, query, onEdit, onDelete }: { group: LabelKind; query: string; onEdit: (draft: LabelEditDraft) => void; onDelete: (label: StudyLabel) => void }) {
  const { data } = useStudy(), theme = useTheme(), { fontScale } = useWindowDimensions();
  const rowHeight = Math.max(64, Math.ceil(44 * fontScale));
  const labels = filterStudyLabels(data, query)[group];
  return <View style={{ gap: 8 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text variant="titleLarge">{group === 'tags' ? 'Tags' : 'Collections'}</Text><Button compact icon="plus" onPress={() => onEdit({ group })}>Create</Button></View>
    <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ height: rowHeight * 3 + 2, flexGrow: 0, borderRadius: 20, borderWidth: 1, borderColor: theme.colors.outlineVariant }}>
      {!labels.length ? <Text style={{ padding: 16, color: theme.colors.onSurfaceVariant }}>{query.trim() ? 'No matches.' : 'Create one to organise your saved material.'}</Text> : null}
      {labels.map(l => <View key={l.id} style={{ height: rowHeight, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 16, paddingRight: 4 }}>
        <View style={{ flex: 1 }}><Text numberOfLines={1}>{l.name}</Text><Text variant="bodySmall">{data.items.filter(i => (group === 'tags' ? i.tagIds : i.collectionIds).includes(l.id)).length} saved items</Text></View>
        <IconButton icon="pencil-outline" accessibilityLabel={`Edit ${l.name}`} onPress={() => onEdit({ group, label: l })} />
        <IconButton icon="delete-outline" accessibilityLabel={`Delete ${l.name}`} onPress={() => onDelete(l)} />
      </View>)}
    </ScrollView>
  </View>;
}
