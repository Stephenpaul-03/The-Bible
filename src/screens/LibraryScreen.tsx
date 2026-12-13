import React from 'react';
import { Keyboard, Pressable, ScrollView, View } from 'react-native';
import { Icon, IconButton, useTheme } from 'react-native-paper';
import { AppButton as Button } from '@/src/i18n/controls';
import { DesignText as Text } from '@/components/DesignText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootParamList } from '@/navigation/types';
import { SettingsModal } from '../settings/SettingsModal';
import { SlideConfirmControl } from '@/components/alert/AlertModal';
import { OverflowMenu } from '@/components/OverflowMenu';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { bibleIconChoices, type BibleIcon } from '../bible/bibleIcons';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { SettingsPageHeader } from '@/components/layout/SettingsPageHeader';
import { EmptyState } from '@/components/EmptyStates';
import { toast } from '@/components/toast/ToastProvider';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import type { ExtendedMD3Theme } from '@/theme/buildPaperTheme';
import { useBible } from '../bible/BibleProvider';
import { repository } from '../bible/data/store';
import { hasFieldErrors, normalizeFields, TranslationFields } from '../bible/BibleImportFields';
import { BibleImportSheet } from '../bible/BibleImportSheet';
import type { Translation } from '../bible/model';
export function LibraryScreen({ navigation }: NativeStackScreenProps<RootParamList, 'Library'>) {
  const { t, language } = useAppLanguage();
  const theme = useTheme<ExtendedMD3Theme>(), insets = useSafeAreaInsets(), focused = useIsFocused();
  const { translations, personal, ready, error: storageError, refresh, select, remove, setTranslationIcon } = useBible();
  const [importOpen, setImportOpen] = React.useState(false);
  const [iconPickerOpen, setIconPickerOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<(Translation & { icon: BibleIcon }) | null>(null);
  const [deleting, setDeleting] = React.useState<Translation | null>(null);
  const [operation, setOperation] = React.useState<string | null>(null);
  const busy = operation !== null;
  const running = React.useRef(false);
  const [error, setError] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (focused && storageError) toast.error(storageError);
  }, [focused, storageError]);

  const run = async (key: string, work: () => Promise<void>) => {
    if (running.current) return false;
    running.current = true; setOperation(key); setError(null);
    try { await work(); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; }
    finally { running.current = false; setOperation(null); }
  };
  const saveMetadata = () => run('save', async () => {
    if (!editing || hasFieldErrors(editing)) return;
    await repository.update(editing.id, normalizeFields(editing));
    await refresh(); setTranslationIcon(editing.id, editing.icon); setEditing(null); toast.success(t('library.detailsSaved'));
  });
  const closeEdit = () => { setEditing(null); setError(null); };
  const closeDelete = () => { setDeleting(null); setError(null); };
  const deleteTranslation = () => run('delete', async () => {
    if (!deleting) return;
    await remove(deleting.id);
    closeDelete();
    toast.success(t('library.removed', { name: deleting.name }));
  });
  return <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top }}>
    <SettingsPageHeader title={t('settings.manageBibles')} disabled={busy} onBack={() => navigation.goBack()} />
    <ScrollView contentContainerStyle={{ paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right, paddingTop: 0, paddingBottom: 24, gap: 16, maxWidth: 840, width: '100%', alignSelf: 'center' }}>
      {ready && !translations.length ? <EmptyState icon="bookshelf" title={t('library.empty')} subtitle={t('library.emptyHint')} /> : null}
      {!ready ? <EmptyState icon="bookshelf" title={t('library.preparing')} subtitle={t('library.preparingHint')} /> : null}
      {translations.map((translation, index) => <StaggerItem key={translation.id} index={index}><View style={{ backgroundColor: theme.colors.surface, borderRadius: 28, padding: 20, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 56, height: 64, borderRadius: 18, backgroundColor: theme.colors.elevation.level2, alignItems: 'center', justifyContent: 'center' }}><Icon source={personal.translationIcons[translation.id] ?? 'book-cross'} size={30} color={theme.colors.primary} /></View>
          <View style={{ flex: 1, gap: 6 }}><Text variant="titleLarge">{translation.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <Text style={{ color: theme.colors.onSurfaceVariant }}>{translation.abbreviation} · {translation.language.toUpperCase()}</Text>
              {personal.defaultTranslation === translation.id ? <View accessibilityLabel={t('library.defaultBible')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon source="check-circle" size={14} color={theme.colors.primary} /><Text variant="labelSmall" style={{ color: theme.colors.primary }}>{t('library.default')}</Text></View> : null}
            </View>
          </View>
          <OverflowMenu label={t('common.actionsFor', { name: translation.name })} exitDirection="right" blockOutsidePress dismissLabel={t('library.dismissActions')} actions={[
            ...(personal.defaultTranslation !== translation.id ? [{ key: 'default', label: t('library.makeDefault'), icon: 'check-circle-outline', disabled: busy, onPress: () => select(translation.id) }] : []),
            { key: 'edit', label: t('common.editDetails'), icon: 'pencil-outline', disabled: busy, onPress: () => { setError(null); setEditing({ ...translation, icon: personal.translationIcons[translation.id] ?? 'book-cross' }); } },
            ...(translations.length > 1 ? [{ key: 'delete', label: t('common.delete'), icon: 'delete-outline', disabled: busy, onPress: () => { setError(null); setDeleting(translation); } }] : []),
          ]} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}><Text variant="bodySmall">{t(translation.bookCount === 1 ? 'library.bookCountOne' : 'library.bookCount', { count: translation.bookCount })}</Text><Text variant="bodySmall">{t(translation.chapterCount === 1 ? 'bible.chapterCountOne' : 'bible.chapterCount', { count: translation.chapterCount.toLocaleString(language) })}</Text><Text variant="bodySmall">{(translation.bytes / 1048576).toFixed(2)} MB</Text></View>
      </View></StaggerItem>)}
    </ScrollView>
    <View style={{ paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right, paddingTop: 12, paddingBottom: insets.bottom + 16, borderTopWidth: 1, borderColor: theme.colors.outlineVariant }}>
      <Button mode="contained" contentStyle={{ minHeight: 52 }} icon="file-import-outline" disabled={busy || !ready} onPress={() => { setError(null); setImportOpen(true); }}>{t('bible.importBible')}</Button>
    </View>
    <BibleImportSheet visible={importOpen} onDismiss={() => setImportOpen(false)} />
    <SettingsModal keyboardAware staggerHeader keyboardScrollEnabled={!iconPickerOpen} freezeLayout={iconPickerOpen} visible={!!editing} title={t('library.editTitle')} dismissable={!busy && !iconPickerOpen} onDismiss={closeEdit}
      headerRight={editing ? <IconButton icon={editing.icon} accessibilityLabel={t('library.chooseIcon')} disabled={busy || iconPickerOpen} onPress={() => { Keyboard.dismiss(); setIconPickerOpen(true); }} /> : null}>
      {editing ? <>
        <TranslationFields value={editing} disabled={busy || iconPickerOpen} onChange={(field, value) => setEditing(draft => draft ? { ...draft, [field]: value } : draft)} />
        {error ? <StaggerItem index={7}><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text></StaggerItem> : null}
        <StaggerItem index={7}><Button mode="contained" contentStyle={{ minHeight: 50 }} disabled={busy || iconPickerOpen || hasFieldErrors(editing)} onPress={saveMetadata}>{operation === 'save' ? t('library.saving') : t('common.save')}</Button></StaggerItem>
      </> : null}
    </SettingsModal>
    <SettingsModal staggerHeader visible={iconPickerOpen} title={t('library.icon')} zIndex={1100} onDismiss={() => setIconPickerOpen(false)}>
      <EqualColumnGrid items={bibleIconChoices} columns={4} keyExtractor={choice => choice.icon} renderItem={(choice, index) => {
        const selected = editing?.icon === choice.icon;
        return <StaggerItem index={index + 1}><Pressable accessibilityRole="radio" accessibilityLabel={choice.label} aria-checked={selected}
          onPress={() => {
            setEditing(draft => draft ? { ...draft, icon: choice.icon } : draft);
            setIconPickerOpen(false);
          }}
          style={{ aspectRatio: 1, width: '100%', borderRadius: 20, borderWidth: selected ? 2 : 1, borderColor: selected ? theme.colors.primary : theme.colors.outlineVariant, backgroundColor: theme.colors.surface, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon source={choice.icon} size={28} color={theme.colors.primary} />
          <Text variant="labelSmall" numberOfLines={1}>{choice.label}</Text>
        </Pressable></StaggerItem>;
      }} />
    </SettingsModal>
    <SettingsModal staggerHeader visible={!!deleting} title={t('library.deleteTitle')} dismissable={!busy} onDismiss={closeDelete}
      headerRight={<Icon source="delete-outline" size={24} color={theme.colors.error} />}>
      <StaggerItem index={1}><Text>{t('library.deleteBody', { name: deleting?.name ?? t('library.deletingBible') })}</Text></StaggerItem>
      {error ? <StaggerItem index={2}><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text></StaggerItem> : null}
      <StaggerItem index={3}>
        <SlideConfirmControl label={operation === 'delete' ? t('library.deleting') : t('common.swipeDelete')} disabled={busy} buttonColor={theme.colors.error} textColor={theme.colors.onError} expressive={theme.expressive} onConfirm={deleteTranslation} />
      </StaggerItem>
      <StaggerItem index={4}><Button mode="text" disabled={busy} onPress={closeDelete}>{t('common.cancel')}</Button></StaggerItem>
    </SettingsModal>
  </View>;
}
