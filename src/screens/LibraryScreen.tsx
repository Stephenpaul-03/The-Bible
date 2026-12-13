import React from 'react';
import { Keyboard, Linking, Pressable, ScrollView, View } from 'react-native';
import { Icon, IconButton, ProgressBar, useTheme } from 'react-native-paper';
import { AppButton as Button, AppTextInput as TextInput } from '@/src/i18n/controls';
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
import { pickBibleFile, type BibleFileInfo } from '../bible/files';
import * as Crypto from 'expo-crypto';
import { FlowDisclosure } from '@/components/animations/FlowDisclosure';
import { SheetCard } from '@/components/SheetCard';
import { parseBibleWithProgress } from '../bible/parsers';
import { completenessNotice, scriptureIdentity, validateBibleMetadata } from '../bible/validation';
import type { Bible, ImportPreview, Translation } from '../bible/model';
const fields = ['name', 'abbreviation', 'language', 'canon', 'versification', 'license'] as const;
type Field = typeof fields[number];
type TranslationMetadata = Pick<Bible, Field>;
const requiredFields = new Set<Field>(['name', 'abbreviation', 'language', 'canon']);

function fieldError(field: Field, value: string | undefined) {
  const text = value?.trim() ?? '';
  if (requiredFields.has(field) && !text) return 'library.required' as const;
  if (text.length > 2000) return 'library.fieldLength' as const;
}

function hasFieldErrors(value: TranslationMetadata) {
  return fields.some(field => fieldError(field, value[field]));
}

function normalizeFields(value: TranslationMetadata): TranslationMetadata {
  return {
    name: value.name.trim(), abbreviation: value.abbreviation.trim(), language: value.language.trim(), canon: value.canon.trim(),
    versification: value.versification.trim() || 'source', license: value.license?.trim() || undefined,
  };
}

const bibleSources = [
  { name: 'eBible.org · USFM', url: 'https://ebible.org/asv/' },
  { name: 'Berean Bible · USX and USFM', url: 'https://berean.bible/downloads.htm' },
  { name: 'Zefania Bible library · XML', url: 'https://sourceforge.net/projects/zefania-sharp/files/Bibles/' },
  { name: 'thiagobodruk Bible · JSON and XML', url: 'https://github.com/thiagobodruk/bible' },
];
export function LibraryScreen({ navigation }: NativeStackScreenProps<RootParamList, 'Library'>) {
  const { t, language } = useAppLanguage();
  const theme = useTheme<ExtendedMD3Theme>(), insets = useSafeAreaInsets(), focused = useIsFocused();
  const { translations, personal, ready, error: storageError, refresh, select, remove, setTranslationIcon } = useBible();
  const [importOpen, setImportOpen] = React.useState(false);
  const [iconPickerOpen, setIconPickerOpen] = React.useState(false);
  const [preview, setPreview] = React.useState<ImportPreview | null>(null);
  const [editing, setEditing] = React.useState<(Translation & { icon: BibleIcon }) | null>(null);
  const [deleting, setDeleting] = React.useState<Translation | null>(null);
  const [operation, setOperation] = React.useState<string | null>(null);
  const busy = operation !== null;
  const running = React.useRef(false);
  const [status, setStatus] = React.useState('');
  const [fileInfo, setFileInfo] = React.useState<BibleFileInfo | null>(null);
  const [progress, setProgress] = React.useState(0);
  const [validationProgress, setValidationProgress] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const importing = operation === 'pick' || operation === 'install';
  const importStage = operation === 'install' ? 'install' : validationProgress !== null ? 'validate' : 'read';
  const importProgress = operation === 'install' ? progress : validationProgress;
  const importPercent = importProgress === null ? null : Math.round(importProgress * 100);
  React.useEffect(() => {
    if (focused && storageError) toast.error(storageError);
  }, [focused, storageError]);

  const run = async (key: string, work: () => Promise<void>) => {
    if (running.current) return false;
    running.current = true; setOperation(key); setError(null);
    try { await work(); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; }
    finally { running.current = false; setOperation(null); setStatus(''); setValidationProgress(null); }
  };
  const review = async (source: string, name: string) => {
    const result = await parseBibleWithProgress(source, name.replace(/\.[^.]+$/, ''), value => {
      setStatus(t('library.validating')); setValidationProgress(value);
    });
    setStatus(t('library.preparingReview'));
    const fingerprint = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, scriptureIdentity(result.bible));
    setPreview({ ...result, fingerprint });
  };
  const closeImport = () => { setImportOpen(false); setFileInfo(null); setPreview(null); setError(null); };
  const pick = () => run('pick', async () => {
    Keyboard.dismiss();
    const file = await pickBibleFile(info => {
      setPreview(null); setFileInfo(info); setStatus(t('library.readingFile'));
    });
    if (file) await review(file.text, file.name);
  });
  const importBible = () => run('install', async () => {
    if (!preview || hasFieldErrors(preview.bible)) return;
    Keyboard.dismiss(); setProgress(0);
    await new Promise(resolve => setTimeout(resolve, 20));
    const candidate = { ...preview.bible, ...normalizeFields(preview.bible) };
    validateBibleMetadata(candidate);
    await repository.install(candidate, preview.fingerprint, (done, total) => setProgress(done / total));
    await refresh(); closeImport(); toast.success(t('library.installed', { name: candidate.name }));
  });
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
    <SettingsModal keyboardAware animateResize staggerHeader visible={importOpen} title={t('bible.importBible')} dismissable={!importing} onDismiss={closeImport}>
      {importing ? (
        <EmptyState
          key={importStage}
          compact
          icon={operation === 'install' ? 'download-outline' : validationProgress !== null ? 'file-check-outline' : 'file-document-outline'}
          title={operation === 'install' ? t('library.installing') : status || t('library.chooseFile')}
          subtitle={(operation === 'install' || status ? fileInfo?.name : null) ?? t('library.selectFileHint')}
        >
          {importPercent !== null ? <View style={{ width: '100%', maxWidth: 280, gap: 8 }}>
            <ProgressBar progress={importProgress ?? 0} accessibilityLabel={t('library.importProgress')} aria-valuenow={importPercent} />
            <Text accessible={false} variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>{importPercent}%</Text>
          </View> : null}
        </EmptyState>
      ) : <>
        {error ? <StaggerItem index={1}><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text></StaggerItem> : null}
        {preview ? <>
          {fileInfo ? <ImportFileCard file={fileInfo} books={preview.bible.books} /> : null}
          <TranslationFields startIndex={2} value={preview.bible} onChange={(field, value) => setPreview(p => p ? { ...p, bible: { ...p.bible, [field]: value } } : p)} />
          {preview.warnings.length > 0 ? <ImportNotes warnings={preview.warnings} /> : null}
          <StaggerItem index={8}><Button mode="contained" contentStyle={{ minHeight: 52 }} disabled={hasFieldErrors(preview.bible)} onPress={importBible}>{t('library.installOffline')}</Button></StaggerItem>
          <StaggerItem index={8}><Button onPress={pick}>{t('library.anotherFile')}</Button></StaggerItem>
        </> : <>
          <EmptyState compact icon="file-import-outline" title={t('library.bringYourOwn')} subtitle={t('library.bringYourOwnHint')} />
          <StaggerItem index={4} style={{ padding: 16, gap: 8, borderRadius: 20, backgroundColor: theme.colors.surface }}>
            <StaggerItem index={5}><Text variant="titleSmall">{t('library.findFiles')}</Text></StaggerItem>
            {bibleSources.map((source, index) => <StaggerItem index={6 + index} key={source.url}>
              <Pressable accessibilityRole="link" onPress={() => {
                void Linking.openURL(source.url).catch(() => setError(t('library.downloadPageError')));
              }} style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, opacity: pressed ? 0.6 : 1 })}>
                <Text variant="labelLarge" style={{ flex: 1, color: theme.colors.primary }}>{source.name}</Text>
                <Icon source="open-in-new" size={18} color={theme.colors.onSurfaceVariant} />
              </Pressable>
            </StaggerItem>)}
            <StaggerItem index={8}><Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{t('library.extractZip')}</Text></StaggerItem>
          </StaggerItem>
          <StaggerItem index={8}><Button mode="contained" icon="folder-open-outline" contentStyle={{ minHeight: 52 }} onPress={pick}>{t('library.chooseFile')}</Button></StaggerItem>
        </>}
      </>}
    </SettingsModal>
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

function ImportFileCard({ file, books }: { file: BibleFileInfo; books: Bible['books'] }) {
  const { t, language } = useAppLanguage();
  const { colors } = useTheme();
  const { chapters, verses } = React.useMemo(() => {
    let chapters = 0, verses = 0;
    for (const book of books) {
      chapters += book.chapters.length;
      for (const chapter of book.chapters) verses += chapter.verses.length;
    }
    return { chapters, verses };
  }, [books]);
  const format = file.name.includes('.') ? file.name.split('.').pop()?.toUpperCase() : null;
  const counts = [
    { count: books.length, one: 'library.bookCountOne', many: 'library.bookCount' },
    { count: chapters, one: 'bible.chapterCountOne', many: 'bible.chapterCount' },
    { count: verses, one: 'library.verseCountOne', many: 'library.verseCount' },
  ] as const;
  return <StaggerItem index={1} style={{ padding: 16, borderRadius: 18, backgroundColor: colors.surface, gap: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryContainer }}>
        <Icon source="file-document-outline" size={24} color={colors.onPrimaryContainer} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text variant="titleMedium">{file.name}</Text>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{[(file.size / 1048576).toFixed(2) + ' MB', format].filter(Boolean).join(' · ')}</Text>
      </View>
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {counts.map(({ count, one, many }) => <Text key={many} variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>{t(count === 1 ? one : many, { count: count.toLocaleString(language) })}</Text>)}
    </View>
  </StaggerItem>;
}

function ImportNotes({ warnings }: { warnings: string[] }) {
  const { t } = useAppLanguage();
  const theme = useTheme();
  const [expanded, setExpanded] = React.useState(false);
  const issues = warnings.filter(warning => warning !== completenessNotice);
  return <StaggerItem index={7}>
    <SheetCard theme={theme} animate={false} style={{ marginHorizontal: 0, marginBottom: 0, padding: 12 }}>
      <Pressable accessibilityRole="button" aria-expanded={expanded} onPress={() => setExpanded(value => !value)}
        style={{ minHeight: 44, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Icon source="information-outline" size={22} color={theme.colors.onSurfaceVariant} />
        <Text variant="titleSmall" style={{ flex: 1 }}>{t('library.importNotes')}</Text>
        {issues.length ? <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>{t(issues.length === 1 ? 'library.issueCountOne' : 'library.issueCount', { count: issues.length })}</Text> : null}
        <Icon source={expanded ? 'chevron-up' : 'chevron-down'} size={22} color={theme.colors.onSurfaceVariant} />
      </Pressable>
      <FlowDisclosure open={expanded}>
        <View aria-hidden={!expanded} style={{ gap: 8, paddingTop: 8, paddingBottom: 4 }}>
          {issues.slice(0, 10).map((issue, index) => <Text variant="bodyMedium" key={index}>{issue}</Text>)}
          {issues.length > 10 ? <Text variant="bodyMedium">{t('library.moreIssues', { count: issues.length - 10 })}</Text> : null}
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{t('library.completeness')}</Text>
        </View>
      </FlowDisclosure>
    </SheetCard>
  </StaggerItem>;
}

function TranslationFields({ value, disabled = false, startIndex = 1, onChange }: { value: TranslationMetadata; disabled?: boolean; startIndex?: number; onChange: (field: Field, text: string) => void }) {
  const theme = useTheme();
  const inputs = React.useRef<Partial<Record<Field, React.ElementRef<typeof TextInput>>>>({});
  const { t } = useAppLanguage();
  const input = (field: Field, inRow = false) => {
    const index = fields.indexOf(field);
    const required = requiredFields.has(field);
    const error = fieldError(field, value[field]);
    const label = t(`library.field.${field}`);
    return <StaggerItem index={startIndex + index} style={inRow ? { flex: 1, minWidth: 0 } : undefined}>
      <TextInput
        ref={(node: React.ElementRef<typeof TextInput> | null) => { inputs.current[field] = node ?? undefined; }}
        mode="outlined" label={required ? `${label} *` : label} placeholder={label}
        accessibilityLabel={label} aria-required={required || undefined} aria-invalid={!!error}
        value={value[field] ?? ''} disabled={disabled} error={!!error} theme={{ roundness: 18 }} style={{ backgroundColor: theme.colors.surface }}
        autoCapitalize={field === 'language' ? 'none' : 'sentences'} autoCorrect={false}
        returnKeyType={field === 'license' ? 'done' : 'next'} blurOnSubmit={field === 'license'}
        onSubmitEditing={() => inputs.current[fields[index + 1]]?.focus()} onChangeText={text => onChange(field, text)}
      />
      {error ? <Text variant="bodySmall" style={{ color: theme.colors.error, marginTop: 4 }}>{t(error)}</Text> : null}
    </StaggerItem>;
  };
  return <View style={{ gap: 14 }}>
    {input('name')}
    <View style={{ flexDirection: 'row', gap: 8 }}>{input('abbreviation', true)}{input('language', true)}</View>
    <View style={{ flexDirection: 'row', gap: 8 }}>{input('canon', true)}{input('versification', true)}</View>
    {input('license')}
  </View>;
}
