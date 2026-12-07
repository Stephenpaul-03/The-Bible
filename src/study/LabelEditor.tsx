import React from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { Icon, IconButton, Text, TextInput, useTheme } from 'react-native-paper';
import { EntityEditLayout } from '@/components/EntityEditLayout';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { labelIcons, labelColors, labelIcon, labelColor, type LabelIcon } from './labelAppearance';
import { AlertModal } from '@/components/alert/AlertModal';
import { useStudy } from './StudyProvider';
import type { LabelKind, StudyLabel } from './model';
export type LabelEditDraft = { group: LabelKind; label?: StudyLabel };
export function LabelEditor({ draft, onDismiss, onSaved, onHidden }: { draft: LabelEditDraft | null; onDismiss: () => void; onSaved?: (id: string) => void; onHidden?: () => void }) {
  const { label, removeLabel, data, ready } = useStudy(), theme = useTheme();
  const input = React.useRef<React.ElementRef<typeof TextInput>>(null);
  const [name, setName] = React.useState(''), [busy, setBusy] = React.useState(false), [error, setError] = React.useState(''), [confirmDelete, setConfirmDelete] = React.useState(false);
  const [icon, setIcon] = React.useState<LabelIcon>('folder-outline'), [color, setColor] = React.useState<string>(labelColors[0]);
  const retained = React.useRef(draft); if (draft) retained.current = draft;
  const shown = draft ?? retained.current;
  React.useLayoutEffect(() => { if (draft) { Keyboard.dismiss(); setName(draft.label?.name ?? ''); setIcon(labelIcon(draft.label ?? {}, draft.group)); setColor(labelColor(draft.label ?? {})); setConfirmDelete(false); setError(''); } }, [draft]);
  const close = () => { if (!busy) { Keyboard.dismiss(); onDismiss(); } };
  const save = async () => {
    if (!draft || busy) return; setBusy(true); setError('');
    try { const id = await label(draft.group, name, draft.label?.id, { icon, ...(draft.group === 'tags' ? { color } : {}) }); Keyboard.dismiss(); onSaved?.(id); onDismiss(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  const noun = shown?.group === 'tags' ? 'Tag' : 'Collection';
  return <><EntityEditLayout visible={!!draft} title={`${shown?.label ? 'Edit' : 'Create'} ${noun}`} name={name} nameLabel={`${noun} Name`} inputRef={input} onNameChange={setName} onSave={() => void save()} onDismiss={close} canSave={ready && !!name.trim()} busy={busy} saveLabel={shown?.label ? 'Save' : 'Create'} dismissable={!confirmDelete} onShown={() => { if (!draft?.label) input.current?.focus(); }} onHidden={onHidden}
    headerActions={shown?.label ? <IconButton icon="delete-outline" iconColor={theme.colors.error} accessibilityLabel={`Delete ${noun.toLowerCase()}`} disabled={busy} onPress={() => { Keyboard.dismiss(); setError(''); setConfirmDelete(true); }} /> : null}
    description={shown?.label ? <Text variant="bodySmall">{data.items.filter(item => (shown.group === 'tags' ? item.tagIds : item.collectionIds).includes(shown.label!.id)).length} saved items</Text> : null}>
    <View style={{ alignItems: 'center', gap: 8 }}><View style={{ width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: shown?.group === 'tags' ? `${color}22` : theme.colors.surface }}><Icon source={icon} size={32} color={shown?.group === 'tags' ? color : theme.colors.primary} /></View><Text numberOfLines={1} variant="titleMedium">{name || noun}</Text></View>
    <Text variant="titleSmall">Icon</Text>
    <EqualColumnGrid items={labelIcons} columns={4} gap={8} keyExtractor={value => value} renderItem={value => <Pressable accessibilityRole="radio" accessibilityLabel={value.replace(/-outline$/, '').replace(/-/g, ' ')} accessibilityState={{ checked: value === icon }} disabled={busy} onPress={() => setIcon(value)} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: value === icon ? theme.colors.primary : theme.colors.outlineVariant, backgroundColor: value === icon ? theme.colors.primaryContainer : theme.colors.surface }}><Icon source={value} size={24} color={value === icon ? theme.colors.onPrimaryContainer : theme.colors.onSurfaceVariant} /></Pressable>} />
    {shown?.group === 'tags' ? <><Text variant="titleSmall">Colour</Text><View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{labelColors.map((value, index) => <Pressable key={value} accessibilityRole="radio" accessibilityLabel={['Blue', 'Purple', 'Terracotta', 'Green', 'Gold', 'Rose', 'Teal', 'Slate'][index]} accessibilityState={{ checked: value === color }} disabled={busy} onPress={() => setColor(value)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: value, borderWidth: value === color ? 3 : 0, borderColor: theme.colors.onSurface, alignItems: 'center', justifyContent: 'center' }}>{value === color ? <Icon source="check" size={22} color="#171717" /> : null}</Pressable>)}</View></> : null}
    {error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}
  </EntityEditLayout>
  <AlertModal zIndex={1800} isOpen={confirmDelete} title={`Delete ${noun}?`} message="Saved verses and notes will be kept. Only this grouping will be removed." destructive confirmMode="slide" confirmLabel="Slide to Delete" confirmDisabled={busy} onCancel={() => { if (!busy) setConfirmDelete(false); }} onConfirm={async () => {
    if (!shown?.label || busy) return false; setBusy(true); setError('');
    try { await removeLabel(shown.group, shown.label.id); setConfirmDelete(false); onDismiss(); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; } finally { setBusy(false); }
  }}>{error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}</AlertModal>
  </>;
}
