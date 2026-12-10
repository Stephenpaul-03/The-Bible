import React from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { Button, Icon, IconButton, Text, TextInput, useTheme } from 'react-native-paper';
import { SettingsModal } from '@/src/settings/SettingsModal';
import { useStudy } from './StudyProvider';
import { highlightColors, studyReference, type LabelKind, type StudyDraft } from './model';
import { AlertModal } from '@/components/alert/AlertModal';
import { LabelPicker } from './LabelPicker';
export function StudyItemEditor({ draft, onDismiss, onOpenVerse, onHidden }: { draft: StudyDraft | null; onDismiss: () => void; onOpenVerse?: () => void; onHidden?: () => void }) {
  const [keepContent, setKeepContent] = React.useState(false);
  React.useEffect(() => { if (draft) setKeepContent(true); }, [draft]);
  const retained = React.useRef(draft); if (draft) retained.current = draft;
  const shown = draft ?? retained.current;
  return shown && (draft || keepContent) ? <EditorForm key={`${shown.kind}:${shown.reference.translationId}:${shown.reference.bookId}:${shown.reference.chapter}:${shown.reference.verse}:${shown.id ?? 'new'}`} draft={shown} visible={!!draft} onHidden={() => { setKeepContent(false); onHidden?.(); }} onDismiss={onDismiss} onOpenVerse={onOpenVerse} /> : null;
}
function EditorForm({ draft, visible, onHidden, onDismiss, onOpenVerse }: { draft: StudyDraft; visible: boolean; onHidden: () => void; onDismiss: () => void; onOpenVerse?: () => void }) {
  const { save, remove, ready } = useStudy(), { colors } = useTheme();
  const [picker, setPicker] = React.useState<LabelKind | null>(null), [pickerOpen, setPickerOpen] = React.useState(false);
  const retainedGroup = React.useRef<LabelKind>('collections'); if (picker) retainedGroup.current = picker;
  const group = picker ?? retainedGroup.current;
  const [value, setValue] = React.useState(draft), [busy, setBusy] = React.useState(false), [error, setError] = React.useState(''), [confirmDelete, setConfirmDelete] = React.useState(false);
  const pick = (group: LabelKind) => { Keyboard.dismiss(); setPickerOpen(true); setPicker(group); };
  const submit = async () => {
    if (busy) return; setBusy(true); setError('');
    try { await save(value); onDismiss(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return <><SettingsModal keyboardAware keyboardScrollEnabled={!pickerOpen} freezeLayout={pickerOpen} visible={visible} title={value.kind === 'note' ? 'Verse Note' : value.kind === 'highlight' ? 'Highlight' : 'Bookmark'} dismissable={!busy && !pickerOpen && !confirmDelete} onDismiss={onDismiss} onHidden={onHidden} headerRight={value.id ? <IconButton icon="delete-outline" iconColor={colors.error} accessibilityLabel={`Delete ${value.kind}`} disabled={busy || pickerOpen} onPress={() => { Keyboard.dismiss(); setError(''); setConfirmDelete(true); }} /> : null} headerActions={<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    <Button compact mode="outlined" icon="folder-outline" disabled={busy} accessibilityLabel={`Choose collections, ${value.collectionIds.length} selected`} onPress={() => pick('collections')}>Collections{value.collectionIds.length ? ` · ${value.collectionIds.length}` : ''}</Button>
    <Button compact mode="outlined" icon="tag-outline" disabled={busy} accessibilityLabel={`Choose tags, ${value.tagIds.length} selected`} onPress={() => pick('tags')}>Tags{value.tagIds.length ? ` · ${value.tagIds.length}` : ''}</Button>
  </View>}><View style={{ gap: 18 }}>
    <View style={{ gap: 6 }}><Text variant="titleLarge">{studyReference(value)}</Text><Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>{value.translation}</Text><Text style={{ fontFamily: 'Lora', lineHeight: 24 }}>{value.text}</Text></View>
    {value.kind === 'note' ? <TextInput mode="outlined" label="Your Note" placeholder="Write Your Note" multiline value={value.note} maxLength={10000} disabled={busy} onChangeText={note => setValue(v => ({ ...v, note }))} theme={{ roundness: 18 }} style={{ minHeight: 140 }} /> : null}
    {value.kind === 'highlight' ? <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{highlightColors.map((color, i) => <Pressable key={color} accessibilityRole="radio" accessibilityLabel={['Gold', 'Green', 'Blue', 'Purple', 'Rose'][i]} accessibilityState={{ checked: value.color === color }} disabled={busy} onPress={() => setValue(v => ({ ...v, color }))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color, borderWidth: value.color === color ? 3 : 0, borderColor: colors.onSurface, alignItems: 'center', justifyContent: 'center' }}>{value.color === color ? <Icon source="check" color="#222222" size={22} /> : null}</Pressable>)}</View> : null}
    {error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}
    <Button mode="contained" loading={busy} disabled={!ready || busy || (value.kind === 'note' && !value.note.trim())} onPress={() => void submit()}>Save</Button>
    {onOpenVerse ? <Button disabled={busy} icon="book-open-variant" onPress={onOpenVerse}>Open Verse</Button> : null}
  </View></SettingsModal>
  <LabelPicker group={group} visible={!!picker} selected={group === 'collections' ? value.collectionIds : value.tagIds} onChange={ids => setValue(v => group === 'collections' ? { ...v, collectionIds: ids } : { ...v, tagIds: ids })} onDismiss={() => { Keyboard.dismiss(); setPicker(null); }} onHidden={() => setPickerOpen(false)} />
  <AlertModal zIndex={1800} isOpen={confirmDelete} title={`Delete ${value.kind === 'note' ? 'Note' : value.kind === 'highlight' ? 'Highlight' : 'Bookmark'}?`} message="Remove this saved item? Scripture and your other study items will be kept." destructive confirmMode="slide" confirmLabel="Slide to Delete" confirmDisabled={busy} onCancel={() => { if (!busy) setConfirmDelete(false); }} onConfirm={async () => {
    if (!value.id || busy) return false;
    setBusy(true); setError('');
    try { await remove(value.id); setConfirmDelete(false); onDismiss(); return true; }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; }
    finally { setBusy(false); }
  }}>{error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}</AlertModal>
  </>;
}
