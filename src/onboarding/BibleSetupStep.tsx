import React from 'react';
import { Keyboard, View } from 'react-native';
import { ProgressBar, useTheme } from 'react-native-paper';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { DesignText as Text } from '@/components/DesignText';
import { EmptyState } from '@/components/EmptyStates';
import { AppButton as Button, AppSearchbar } from '@/src/i18n/controls';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import type { MessageKey } from '@/src/i18n/messages';
import { useBible } from '@/src/bible/BibleProvider';
import { hasFieldErrors, normalizeFields, ImportFileCard, ImportNotes, TranslationFields } from '@/src/bible/BibleImportFields';
import { bundledBible, finishBiblePreview, installBible, readBiblePreview } from '@/src/bible/importBible';
import { pickBibleFile, type BibleFileInfo } from '@/src/bible/files';
import type { ImportPreview } from '@/src/bible/model';
import { bundledBibleId, catalogBibleMetadata, downloadCatalogBible, searchBibleCatalog, type CatalogBible } from './bibleCatalog';

type Work = { title: MessageKey; name?: string; progress?: number };

export function BibleSetupStep({ onContinue, onBusyChange }: { onContinue: () => void; onBusyChange: (busy: boolean) => void }) {
  const { t } = useAppLanguage();
  const { colors } = useTheme();
  const { translations, personal, refresh } = useBible();
  const selected = translations.find(bible => bible.id === personal.defaultTranslation);
  const [searching, setSearching] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [review, setReview] = React.useState<{ file: BibleFileInfo; preview: ImportPreview } | null>(null);
  const [work, setWork] = React.useState<Work | null>(null);
  const [error, setError] = React.useState('');
  const busy = React.useRef(false);

  async function run(title: MessageKey, task: () => Promise<boolean>, name?: string) {
    if (busy.current) return;
    busy.current = true;
    setError('');
    setWork({ title, name });
    onBusyChange(true);
    let advance = false;
    try { advance = await task(); }
    catch (cause) { setError(cause instanceof Error && cause.message ? cause.message : t('onboarding.bibleError')); }
    finally {
      busy.current = false;
      onBusyChange(false);
      setWork(null);
    }
    if (advance) onContinue();
  }

  async function install(bible: Parameters<typeof installBible>[0], fingerprint?: string) {
    Keyboard.dismiss();
    setWork({ title: 'library.installing', name: bible.name, progress: 0 });
    const id = await installBible(bible, progress => setWork({ title: 'library.installing', name: bible.name, progress }), fingerprint);
    await refresh(id);
    return true;
  }

  function pickFile() {
    void run('library.chooseFile', async () => {
      const file = await pickBibleFile(info => setWork({ title: 'library.readingFile', name: info.name }));
      if (!file) return false;
      const parsed = await readBiblePreview(file.text, file.name, progress => setWork({ title: 'library.validating', name: file.name, progress }));
      setWork({ title: 'library.preparingReview', name: file.name });
      const preview = await finishBiblePreview(parsed);
      setReview({ file, preview });
      return false;
    });
  }

  function chooseCatalogBible(entry: CatalogBible) {
    const installed = translations.find(bible => bible.id === entry.code || (bible.abbreviation === entry.abbreviation && bible.language === entry.language));
    if (installed) {
      void run('bible.preparing', async () => { await refresh(installed.id); return true; });
      return;
    }
    if (entry.kind === 'bundled') {
      chooseBundled();
      return;
    }
    void run('onboarding.downloading', async () => {
      let source: string;
      try { source = await downloadCatalogBible(entry); }
      catch { throw new Error(t('onboarding.downloadError')); }
      const parsed = await readBiblePreview(source, entry.code + '.json', progress => setWork({ title: 'library.validating', name: entry.name, progress }));
      return install({ ...parsed.bible, ...catalogBibleMetadata(entry) });
    }, entry.name);
  }

  function chooseBundled() {
    void run('bible.installingStarter', async () => {
      await new Promise(resolve => setTimeout(resolve, 32));
      return install(bundledBible());
    });
  }

  if (work) return <EmptyState compact icon={work.title === 'library.validating' ? 'file-check-outline' : 'download-outline'}
    title={t(work.title)} subtitle={work.name ?? t('bible.preparingOffline')}>
    {work.progress !== undefined ? <View style={{ width: '100%', maxWidth: 300, gap: 8 }}>
      <ProgressBar progress={work.progress} accessibilityLabel={t('bible.setupProgress')} aria-valuenow={Math.round(work.progress * 100)} />
      <Text variant="labelMedium" style={{ textAlign: 'center', color: colors.onSurfaceVariant }}>{Math.round(work.progress * 100)}%</Text>
    </View> : null}
  </EmptyState>;

  const errorMessage = error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null;
  if (review) return <View style={{ gap: 14 }}>
    <ImportFileCard file={review.file} books={review.preview.bible.books} />
    <TranslationFields value={review.preview.bible} onChange={(field, value) => {
      setReview(previous => previous && { ...previous, preview: { ...previous.preview, bible: { ...previous.preview.bible, [field]: value } } });
    }} />
    <ImportNotes warnings={review.preview.warnings} />
    {errorMessage}
    <Button mode="contained" disabled={hasFieldErrors(review.preview.bible)} onPress={() => {
      void run('library.installing', () => install({ ...review.preview.bible, ...normalizeFields(review.preview.bible) }, review.preview.fingerprint));
    }}>{t('library.installOffline')}</Button>
    <Button onPress={() => { setReview(null); setError(''); }}>{t('onboarding.bibleChoices')}</Button>
  </View>;

  if (searching) {
    const options = searchBibleCatalog(query);
    return <View style={{ gap: 12 }}>
      <AppSearchbar placeholder={t('onboarding.searchPlaceholder')} accessibilityLabel={t('onboarding.searchPlaceholder')} value={query} onChangeText={setQuery} />
      {errorMessage}
      {options.length ? options.map((entry, index) => <StaggerItem key={entry.code} index={index + 1}>
        <View style={{ padding: 16, gap: 8, borderRadius: 20, backgroundColor: colors.surface }}>
          <Text variant="titleMedium">{entry.name}</Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{entry.abbreviation}{entry.kind === 'download' ? ' · CC BY-SA 4.0' : ''}</Text>
          <Button mode="outlined" icon="download-outline" accessibilityLabel={t('onboarding.installNamed', { name: entry.name })} onPress={() => chooseCatalogBible(entry)}>{t('library.installOffline')}</Button>
        </View>
      </StaggerItem>) : <EmptyState compact icon="magnify" title={t('onboarding.noMatches')} subtitle={t('onboarding.noMatchesHint')} />}
      <Button onPress={() => { setSearching(false); setQuery(''); setError(''); }}>{t('onboarding.bibleChoices')}</Button>
    </View>;
  }

  return <View style={{ gap: 10 }}>
    {errorMessage}
    {selected ? <StaggerItem><Button mode="contained" icon="check-circle-outline" onPress={onContinue}>
      {t('onboarding.useInstalled', { name: selected.abbreviation })}
    </Button></StaggerItem> : null}
    {!translations.some(bible => bible.id === bundledBibleId) ? <StaggerItem index={1}>
      <Button mode={selected ? 'outlined' : 'contained'} icon="book-open-variant" onPress={chooseBundled}>{t('onboarding.useWeb')}</Button>
    </StaggerItem> : null}
    <StaggerItem index={2}><Button mode="outlined" icon="file-import-outline" onPress={pickFile}>{t('onboarding.importFile')}</Button></StaggerItem>
    <StaggerItem index={3}><Button mode="text" icon="magnify" onPress={() => { setError(''); setSearching(true); }}>{t('onboarding.findLanguage')}</Button></StaggerItem>
  </View>;
}
