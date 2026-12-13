import React from 'react';
import { Keyboard, Linking, Pressable, View } from 'react-native';
import { Icon, ProgressBar, useTheme } from 'react-native-paper';
import { AppButton as Button } from '@/src/i18n/controls';
import { DesignText as Text } from '@/components/DesignText';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { EmptyState } from '@/components/EmptyStates';
import { toast } from '@/components/toast/ToastProvider';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import { SettingsModal } from '../settings/SettingsModal';
import { useBible } from './BibleProvider';
import { pickBibleFile, type BibleFileInfo } from './files';
import { hasFieldErrors, normalizeFields, ImportFileCard, ImportNotes, TranslationFields } from './BibleImportFields';
import { finishBiblePreview, installBible, readBiblePreview } from './importBible';
import type { ImportPreview } from './model';

const bibleSources = [
  { name: 'eBible.org · USFM', url: 'https://ebible.org/asv/' },
  { name: 'Berean Bible · USX and USFM', url: 'https://berean.bible/downloads.htm' },
  { name: 'Zefania Bible library · XML', url: 'https://sourceforge.net/projects/zefania-sharp/files/Bibles/' },
  { name: 'thiagobodruk Bible · JSON and XML', url: 'https://github.com/thiagobodruk/bible' },
];

export function BibleImportSheet({ visible, onDismiss, onInstalled, makeDefault = false }: {
  visible: boolean; onDismiss: () => void; onInstalled?: () => void; makeDefault?: boolean;
}) {
  const { t } = useAppLanguage();
  const theme = useTheme();
  const { refresh } = useBible();
  const [preview, setPreview] = React.useState<ImportPreview | null>(null);
  const [operation, setOperation] = React.useState<string | null>(null);
  const running = React.useRef(false);
  const [status, setStatus] = React.useState('');
  const [fileInfo, setFileInfo] = React.useState<BibleFileInfo | null>(null);
  const [progress, setProgress] = React.useState(0);
  const [validationProgress, setValidationProgress] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const importing = operation !== null;
  const importStage = operation === 'install' ? 'install' : validationProgress !== null ? 'validate' : 'read';
  const importProgress = operation === 'install' ? progress : validationProgress;
  const importPercent = importProgress === null ? null : Math.round(importProgress * 100);

  const run = async (key: string, work: () => Promise<void>) => {
    if (running.current) return;
    running.current = true; setOperation(key); setError(null);
    try { await work(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { running.current = false; setOperation(null); setStatus(''); setValidationProgress(null); }
  };
  const review = async (source: string, name: string) => {
    const result = await readBiblePreview(source, name, value => {
      setStatus(t('library.validating')); setValidationProgress(value);
    });
    setStatus(t('library.preparingReview'));
    setPreview(await finishBiblePreview(result));
  };
  const closeImport = () => { onDismiss(); setFileInfo(null); setPreview(null); setError(null); };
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
    await installBible(candidate, setProgress, preview.fingerprint);
    await refresh(makeDefault ? candidate.id : undefined);
    onInstalled?.();
    closeImport();
    toast.success(t('library.installed', { name: candidate.name }));
  });
  return <SettingsModal keyboardAware animateResize staggerHeader visible={visible} title={t('bible.importBible')} dismissable={!importing} onDismiss={closeImport}>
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
    </SettingsModal>;
}
