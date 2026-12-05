import React from 'react';
import { Pressable, View } from 'react-native';
import { Button, Icon, Searchbar, Text, TextInput, useTheme } from 'react-native-paper';
import { SettingsModal } from '@/src/settings/SettingsModal';
import { useStudy } from './StudyProvider';
import { highlightColors, studyReference, type StudyDraft } from './model';
import { LabelPicker } from './LabelPicker';
export function StudyItemEditor({ draft, onDismiss, onOpenVerse, onHidden }: { draft: StudyDraft | null; onDismiss: () => void; onOpenVerse?: () => void; onHidden?: () => void }) {
  const [keepContent, setKeepContent] = React.useState(false), [busy, setBusy] = React.useState(false), [labelEditorOpen, setLabelEditorOpen] = React.useState(false);
  React.useEffect(() => { if (draft) setKeepContent(true); }, [draft]);
  const retained = React.useRef(draft); if (draft) retained.current = draft;
  const shown = draft ?? retained.current;
  return <SettingsModal keyboardAware={!labelEditorOpen} visible={!!draft} title={shown?.kind === 'note' ? 'Verse Note' : shown?.kind === 'highlight' ? 'Highlight' : 'Bookmark'} dismissable={!busy && !labelEditorOpen} onDismiss={onDismiss} onHidden={() => { setKeepContent(false); onHidden?.(); }}>
    {shown && (draft || keepContent) ? <EditorForm key={`${shown.kind}:${shown.reference.translationId}:${shown.reference.bookId}:${shown.reference.chapter}:${shown.reference.verse}:${shown.id ?? 'new'}`} draft={shown} onBusyChange={setBusy} onLabelEditorChange={setLabelEditorOpen} onDismiss={onDismiss} onOpenVerse={onOpenVerse} /> : null}
  </SettingsModal>;
}
function EditorForm({ draft, onDismiss, onOpenVerse, onBusyChange, onLabelEditorChange }: { onLabelEditorChange: (open: boolean) => void; draft: StudyDraft; onBusyChange: (busy: boolean) => void; onDismiss: () => void; onOpenVerse?: () => void }) {
  const { save, ready } = useStudy(), { colors } = useTheme();
  const [labelQuery, setLabelQuery] = React.useState('');
  const [value, setValue] = React.useState(draft), [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  const submit = async () => {
    if (busy) return; setBusy(true); onBusyChange(true); setError('');
    try { await save(value); onDismiss(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); onBusyChange(false); }
  };
  return <View style={{ gap: 18 }}>
    <View style={{ gap: 6 }}><Text variant="titleLarge">{studyReference(value)}</Text><Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>{value.translation}</Text><Text style={{ fontFamily: 'Lora', lineHeight: 24 }}>{value.text}</Text></View>
    {value.kind === 'note' ? <TextInput mode="outlined" label="Your Note" placeholder="Write Your Note" multiline value={value.note} maxLength={10000} disabled={busy} onChangeText={note => setValue(v => ({ ...v, note }))} theme={{ roundness: 18 }} style={{ minHeight: 140 }} /> : null}
    {value.kind === 'highlight' ? <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{highlightColors.map((color, i) => <Pressable key={color} accessibilityRole="radio" accessibilityLabel={['Gold', 'Green', 'Blue', 'Purple', 'Rose'][i]} accessibilityState={{ checked: value.color === color }} disabled={busy} onPress={() => setValue(v => ({ ...v, color }))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color, borderWidth: value.color === color ? 3 : 0, borderColor: colors.onSurface, alignItems: 'center', justifyContent: 'center' }}>{value.color === color ? <Icon source="check" color="#222222" size={22} /> : null}</Pressable>)}</View> : null}
    <Searchbar placeholder="Search Collections & Tags" accessibilityLabel="Search collections and tags" value={labelQuery} onChangeText={setLabelQuery} />
    <LabelPicker group="collections" query={labelQuery} onEditorChange={onLabelEditorChange} selected={value.collectionIds} disabled={busy} onChange={collectionIds => setValue(v => ({ ...v, collectionIds }))} />
    <LabelPicker group="tags" query={labelQuery} onEditorChange={onLabelEditorChange} selected={value.tagIds} disabled={busy} onChange={tagIds => setValue(v => ({ ...v, tagIds }))} />
    {error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}
    <Button mode="contained" loading={busy} disabled={!ready || busy || (value.kind === 'note' && !value.note.trim())} onPress={() => void submit()}>Save</Button>
    {onOpenVerse ? <Button disabled={busy} icon="book-open-variant" onPress={onOpenVerse}>Open Verse</Button> : null}
  </View>;
}
