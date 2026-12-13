import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { Keyboard } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { EntityEditLayout } from '@/components/EntityEditLayout';
import { labelIcons, labelColors, labelIcon, labelColor, type LabelIcon } from './labelAppearance';
import { AlertModal } from '@/components/alert/AlertModal';
import { useStudy } from './StudyProvider';
import type { LabelKind, StudyLabel } from './model';
export type LabelEditDraft = { group: LabelKind; label?: StudyLabel };
export function LabelEditor({ draft, onDismiss, onSaved, onHidden }: { draft: LabelEditDraft | null; onDismiss: () => void; onSaved?: (id: string) => void; onHidden?: () => void }) {
  const { label, removeLabel, data, ready } = useStudy(), theme = useTheme();
  const { t } = useAppLanguage();
  const [name, setName] = React.useState(''), [busy, setBusy] = React.useState(false), [error, setError] = React.useState(''), [confirmDelete, setConfirmDelete] = React.useState(false);
  const [icon, setIcon] = React.useState<LabelIcon>('folder-outline'), [color, setColor] = React.useState<string>(labelColors[0]);
  const retained = React.useRef(draft); if (draft) retained.current = draft;
  const shown = draft ?? retained.current;
  React.useLayoutEffect(() => { if (draft) { Keyboard.dismiss(); setName(draft.label?.name ?? ''); setIcon(labelIcon(draft.label ?? {}, draft.group)); setColor(draft.label ? labelColor(draft.label) : labelColors[0]); setConfirmDelete(false); setError(''); } }, [draft]);
  const close = () => { if (!busy) { Keyboard.dismiss(); onDismiss(); } };
  const save = async () => {
    if (!draft || busy) return; setBusy(true); setError('');
    try { const id = await label(draft.group, name, draft.label?.id, { icon, color }); Keyboard.dismiss(); onSaved?.(id); onDismiss(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  const group = shown?.group ?? 'collections';
  const noun = t(`study.label.${group}`);
  const create = t(`study.create.${group}`);
  return <><EntityEditLayout visible={!!draft} localName={name} nameLabel={t(`study.labelName.${group}`)} namePlaceholder={t(`study.labelPlaceholder.${group}`)} onChangeName={setName} onSubmit={() => void save()} onBack={close} canSubmit={ready && !!name.trim() && !busy} disabled={busy} isEditing={!!shown?.label} submitLabelCreate={create} submitLabelEdit={t('common.save')} dismissable={!confirmDelete} onHidden={onHidden}
    localIcon={icon} localColor={color} onChangeIcon={value => setIcon(value as LabelIcon)} onChangeColor={setColor}
    allIcons={labelIcons} allColors={labelColors} iconGrid={{ columns: 6, itemSize: 44, iconSize: 22, spacing: 10, edgeInset: 20 }}
    theme={theme} background={theme.colors.background} emptyPreviewLabel={noun} headerSubtitle={shown?.label ? t('study.savedItems', { count: data.items.filter(item => (group === 'tags' ? item.tagIds : item.collectionIds).includes(shown.label!.id)).length }) : create}
    deleteAccessory={shown?.label ? <IconButton icon="delete-outline" iconColor={theme.colors.error} accessibilityLabel={t(`study.deleteLabel.${group}`)} disabled={busy} onPress={() => { Keyboard.dismiss(); setError(''); setConfirmDelete(true); }} /> : undefined}
    additionalFields={error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : undefined} />
  <AlertModal zIndex={1800} isOpen={confirmDelete} title={t(`study.deleteLabel.${group}`)} message={t('study.deleteLabelBody')} destructive confirmMode="slide" confirmLabel={t('common.swipeDelete')} confirmDisabled={busy} onCancel={() => { if (!busy) setConfirmDelete(false); }} onConfirm={async () => {
    if (!shown?.label || busy) return false; setBusy(true); setError('');
    try { await removeLabel(shown.group, shown.label.id); setConfirmDelete(false); onDismiss(); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; } finally { setBusy(false); }
  }}>{error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}</AlertModal>
  </>;
}
