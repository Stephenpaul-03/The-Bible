import React from 'react';
import { Keyboard, View } from 'react-native';
import { Button, Text, TextInput, useTheme } from 'react-native-paper';
import { AnimatedPaperModal } from '@/components/modal/modal';
import { useStudy } from './StudyProvider';
import type { LabelKind, StudyLabel } from './model';
export type LabelEditDraft = { group: LabelKind; label?: StudyLabel };
export function LabelEditor({ draft, onDismiss, onSaved, onHidden }: { draft: LabelEditDraft | null; onDismiss: () => void; onSaved?: (id: string) => void; onHidden?: () => void }) {
  const { label, ready } = useStudy(), theme = useTheme();
  const input = React.useRef<React.ElementRef<typeof TextInput>>(null);
  const [name, setName] = React.useState(''), [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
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
  return <AnimatedPaperModal visible={!!draft} presentation="modal" animationDuration={180} dismissDuration={160} keyboardAware dismissable={!busy} onDismiss={close} onShown={() => input.current?.focus()} onHidden={onHidden} zIndex={1600} contentContainerStyle={{ backgroundColor: theme.colors.background, borderRadius: 28, padding: 24, width: '100%', maxWidth: 480 }}>
    <View style={{ gap: 18 }}>
      <Text variant="headlineSmall" accessibilityRole="header">{shown?.label ? 'Edit' : 'Create'} {noun}</Text>
      <TextInput ref={(node: React.ElementRef<typeof TextInput> | null) => { input.current = node; }} mode="outlined" label={`${noun} Name`} placeholder={`${noun} Name`} value={name} maxLength={60} disabled={busy} onChangeText={setName} returnKeyType="done" onSubmitEditing={() => void save()} theme={{ roundness: 18 }} />
      {error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}><Button disabled={busy} onPress={close}>Cancel</Button><Button mode="contained" loading={busy} disabled={!ready || busy || !name.trim()} onPress={() => void save()}>{shown?.label ? 'Save' : 'Create'}</Button></View>
    </View>
  </AnimatedPaperModal>;
}
