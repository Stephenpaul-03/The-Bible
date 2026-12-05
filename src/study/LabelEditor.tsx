import React from 'react';
import { Keyboard, ScrollView, View } from 'react-native';
import { Button, IconButton, Text, TextInput, useTheme } from 'react-native-paper';
import { AnimatedPaperModal } from '@/components/modal/modal';
import { AlertModal } from '@/components/alert/AlertModal';
import { SettingsSheetHandle } from '@/components/modal/SheetHandle';
import { useStudy } from './StudyProvider';
import type { LabelKind, StudyLabel } from './model';
export type LabelEditDraft = { group: LabelKind; label?: StudyLabel };
export function LabelEditor({ draft, onDismiss, onSaved, onHidden }: { draft: LabelEditDraft | null; onDismiss: () => void; onSaved?: (id: string) => void; onHidden?: () => void }) {
  const { label, removeLabel, data, ready } = useStudy(), theme = useTheme();
  const input = React.useRef<React.ElementRef<typeof TextInput>>(null);
  const [name, setName] = React.useState(''), [busy, setBusy] = React.useState(false), [error, setError] = React.useState(''), [confirmDelete, setConfirmDelete] = React.useState(false);
  const retained = React.useRef(draft); if (draft) retained.current = draft;
  const shown = draft ?? retained.current;
  React.useLayoutEffect(() => { if (draft) { Keyboard.dismiss(); setName(draft.label?.name ?? ''); setError(''); } }, [draft]);
  const close = () => { if (!busy) { Keyboard.dismiss(); onDismiss(); } };
  const save = async () => {
    if (!draft || busy) return; setBusy(true); setError('');
    try { const id = await label(draft.group, name, draft.label?.id); Keyboard.dismiss(); onSaved?.(id); onDismiss(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  const noun = shown?.group === 'tags' ? 'Tag' : 'Collection';
  return <><AnimatedPaperModal visible={!!draft} presentation="sheet" forceSheet animationDuration={180} dismissDuration={160} keyboardAware dismissable={!busy && !confirmDelete} onDismiss={close} onShown={() => { if (!draft?.label) input.current?.focus(); }} onHidden={onHidden} zIndex={1600} contentContainerStyle={{ backgroundColor: theme.colors.background, borderTopLeftRadius: 32, borderTopRightRadius: 32, width: '100%', maxHeight: '90%' }}>
    <SettingsSheetHandle />
    <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 24, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text variant="headlineSmall" accessibilityRole="header" style={{ flex: 1 }}>{shown?.label ? 'Edit' : 'Create'} {noun}</Text>
        {shown?.label ? <IconButton icon="delete-outline" iconColor={theme.colors.error} accessibilityLabel={`Delete ${noun.toLowerCase()}`} disabled={busy} onPress={() => { Keyboard.dismiss(); setError(''); setConfirmDelete(true); }} /> : null}
        <IconButton icon="close" accessibilityLabel={`Close ${noun.toLowerCase()}`} disabled={busy} onPress={close} />
      </View>
      {shown?.label ? <Text variant="bodySmall">{data.items.filter(item => (shown.group === 'tags' ? item.tagIds : item.collectionIds).includes(shown.label!.id)).length} saved items</Text> : null}
      <TextInput ref={(node: React.ElementRef<typeof TextInput> | null) => { input.current = node; }} mode="outlined" label={`${noun} Name`} placeholder={`${noun} Name`} value={name} maxLength={60} disabled={busy} onChangeText={setName} returnKeyType="done" onSubmitEditing={() => void save()} theme={{ roundness: 18 }} />
      {error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}><Button disabled={busy} onPress={close}>Cancel</Button><Button mode="contained" loading={busy} disabled={!ready || busy || !name.trim()} onPress={() => void save()}>{shown?.label ? 'Save' : 'Create'}</Button></View>
    </ScrollView>
  </AnimatedPaperModal>
  <AlertModal zIndex={1800} isOpen={confirmDelete} title={`Delete ${noun}?`} message="Saved verses and notes will be kept. Only this grouping will be removed." destructive confirmMode="slide" confirmLabel="Slide to Delete" confirmDisabled={busy} onCancel={() => { if (!busy) setConfirmDelete(false); }} onConfirm={async () => {
    if (!shown?.label || busy) return false; setBusy(true); setError('');
    try { await removeLabel(shown.group, shown.label.id); setConfirmDelete(false); onDismiss(); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; } finally { setBusy(false); }
  }}>{error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}</AlertModal>
  </>;
}
