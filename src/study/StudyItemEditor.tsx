import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { scriptFontStyle } from '@/theme/scriptFonts';
import { Keyboard, Pressable, View } from 'react-native';
import { Icon, IconButton, Text, useTheme } from 'react-native-paper';
import { AppButton as Button, AppTextInput as TextInput } from '@/src/i18n/controls';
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
  const { t } = useAppLanguage();
  const [picker, setPicker] = React.useState<LabelKind | null>(null), [pickerOpen, setPickerOpen] = React.useState(false);
  const retainedGroup = React.useRef<LabelKind>('collections'); if (picker) retainedGroup.current = picker;
  const group = picker ?? retainedGroup.current;
  const [value, setValue] = React.useState(draft), [busy, setBusy] = React.useState(false), [error, setError] = React.useState(''), [confirmDelete, setConfirmDelete] = React.useState(false);
  const pick = (group: LabelKind) => { Keyboard.dismiss(); setPickerOpen(true); setPicker(group); };
  const submit = async () => {
    if (busy) return; setBusy(true); setError('');
    try { await save(value); onDismiss(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return <><SettingsModal keyboardAware keyboardScrollEnabled={!pickerOpen} freezeLayout={pickerOpen} visible={visible} title={value.kind === 'note' ? t('study.verseNote') : value.kind === 'highlight' ? t('study.highlight') : t('study.bookmark')} dismissable={!busy && !pickerOpen && !confirmDelete} onDismiss={onDismiss} onHidden={onHidden} headerRight={value.id ? <IconButton icon="delete-outline" iconColor={colors.error} accessibilityLabel={t(`study.delete.${value.kind}`)} disabled={busy || pickerOpen} onPress={() => { Keyboard.dismiss(); setError(''); setConfirmDelete(true); }} /> : null} headerActions={<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    <Button compact mode="outlined" icon="folder-outline" disabled={busy} accessibilityLabel={t('study.chooseCollections', { count: value.collectionIds.length })} onPress={() => pick('collections')}>{t('study.collections')}{value.collectionIds.length ? ` · ${value.collectionIds.length}` : ''}</Button>
    <Button compact mode="outlined" icon="tag-outline" disabled={busy} accessibilityLabel={t('study.chooseTags', { count: value.tagIds.length })} onPress={() => pick('tags')}>{t('study.tags')}{value.tagIds.length ? ` · ${value.tagIds.length}` : ''}</Button>
  </View>}><View style={{ gap: 18 }}>
    <View style={{ gap: 6 }}><Text variant="titleLarge" style={scriptFontStyle(studyReference(value), true)}>{studyReference(value)}</Text><Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>{value.translation}</Text><Text style={{ fontFamily: 'Lora', lineHeight: 24, ...scriptFontStyle(value.text) }}>{value.text}</Text></View>
    {value.kind === 'note' ? <TextInput mode="outlined" label={t('study.yourNote')} placeholder={t('study.writeNote')} multiline value={value.note} maxLength={10000} disabled={busy} onChangeText={note => setValue(v => ({ ...v, note }))} theme={{ roundness: 18 }} style={{ minHeight: 140 }} /> : null}
    {value.kind === 'highlight' ? <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{highlightColors.map((color, i) => <Pressable key={color} accessibilityRole="radio" accessibilityLabel={t((['study.color.gold', 'study.color.green', 'study.color.blue', 'study.color.purple', 'study.color.rose'] as const)[i])} accessibilityState={{ checked: value.color === color }} disabled={busy} onPress={() => setValue(v => ({ ...v, color }))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color, borderWidth: value.color === color ? 3 : 0, borderColor: colors.onSurface, alignItems: 'center', justifyContent: 'center' }}>{value.color === color ? <Icon source="check" color="#222222" size={22} /> : null}</Pressable>)}</View> : null}
    {error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}
    <Button mode="contained" loading={busy} disabled={!ready || busy || (value.kind === 'note' && !value.note.trim())} onPress={() => void submit()}>{t('common.save')}</Button>
    {onOpenVerse ? <Button disabled={busy} icon="book-open-variant" onPress={onOpenVerse}>{t('study.openVerse')}</Button> : null}
  </View></SettingsModal>
  <LabelPicker group={group} visible={!!picker} selected={group === 'collections' ? value.collectionIds : value.tagIds} onChange={ids => setValue(v => group === 'collections' ? { ...v, collectionIds: ids } : { ...v, tagIds: ids })} onDismiss={() => { Keyboard.dismiss(); setPicker(null); }} onHidden={() => setPickerOpen(false)} />
  <AlertModal zIndex={1800} isOpen={confirmDelete} title={t(`study.delete.${value.kind}`)} message={t('study.deleteItemBody')} destructive confirmMode="slide" confirmLabel={t('common.swipeDelete')} confirmDisabled={busy} onCancel={() => { if (!busy) setConfirmDelete(false); }} onConfirm={async () => {
    if (!value.id || busy) return false;
    setBusy(true); setError('');
    try { await remove(value.id); setConfirmDelete(false); onDismiss(); return true; }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; }
    finally { setBusy(false); }
  }}>{error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}</AlertModal>
  </>;
}
