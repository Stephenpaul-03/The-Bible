import React from 'react';
import { Pressable, View } from 'react-native';
import { ActivityIndicator, Icon, ProgressBar, useTheme } from 'react-native-paper';
import * as Crypto from 'expo-crypto';
import { DesignText as Text } from '@/components/DesignText';
import { AppButton as Button } from '@/src/i18n/controls';
import { SettingsModal } from '@/src/settings/SettingsModal';
import { SlideConfirmControl } from '@/components/alert/AlertModal';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import { useStudy } from '@/src/study/StudyProvider';
import { useBible } from '@/src/bible/BibleProvider';
import { repository } from '@/src/bible/data/store';
import { sections, studyKinds, combineBackups, type Backup, type BackupSection } from './model';
import { collectBackup, restoreBackup } from './service';
import { decodeBackup, encodeBackup } from './archive';
import { pickBackupFiles, saveBackupFile } from './files';

const icons = { bookmarks: 'bookmark-outline', highlights: 'marker', notes: 'note-text-outline', bibles: 'bookshelf' };
export function BackupSheet({ mode, visible, onDismiss }: { mode: 'export' | 'restore'; visible: boolean; onDismiss: () => void }) {
  const { t, language } = useAppLanguage(), theme = useTheme();
  const study = useStudy(), bible = useBible();
  const [selected, setSelected] = React.useState<BackupSection[]>([...sections]);
  const [separate, setSeparate] = React.useState(false);
  const [preview, setPreview] = React.useState<Backup | null>(null);
  const [fileNames, setFileNames] = React.useState<string[]>([]);
  const [fileSize, setFileSize] = React.useState(0);
  const [busy, setBusy] = React.useState(false), [progress, setProgress] = React.useState(0);
  const [error, setError] = React.useState(''), [result, setResult] = React.useState('');
  const running = React.useRef(false);
  React.useEffect(() => {
    if (!visible && !running.current) { setPreview(null); setFileNames([]); setError(''); setResult(''); setSelected([...sections]); setProgress(0); }
  }, [visible]);
  const label = (section: BackupSection) => section === 'bibles' ? t('backup.bibles') : t(`study.tabs.${studyKinds[section]}`);
  const available = mode === 'restore' ? preview?.sections ?? [] : sections;
  const count = (section: BackupSection) => mode === 'restore' ? preview?.[section]?.length ?? 0 : section === 'bibles' ? bible.translations.length : study.data.items.filter(item => item.kind === studyKinds[section]).length;
  const enabled = study.ready && bible.ready && !busy;
  async function run(action: () => Promise<void>) {
    if (running.current) return;
    running.current = true; setBusy(true); setError(''); setResult(''); setProgress(0);
    try { await new Promise(resolve => setTimeout(resolve, 32)); await action(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { running.current = false; setBusy(false); }
  }
  async function pick() {
    await run(async () => {
      // Never leave an older valid preview actionable after a replacement fails to read.
      setPreview(null); setFileNames([]); setSelected([]);
      const files = await pickBackupFiles(); if (!files) return;
      const inputs: Backup[] = [];
      for (const [index, file] of files.entries()) { inputs.push(await decodeBackup(file)); setProgress((index + 1) / files.length); }
      const combined = combineBackups(inputs);
      setPreview(combined); setSelected(combined.sections); setFileNames(files.map(file => file.name)); setFileSize(files.reduce((size, file) => size + file.bytes.length, 0));
    });
  }
  async function restore() {
    if (!preview || !selected.length || running.current) return false;
    let succeeded = false;
    await run(async () => {
      const outcome = await restoreBackup(preview, selected, { repository,
        hash: text => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text),
        newId: () => Crypto.randomUUID(), mergeStudy: study.restore }, setProgress);
      let message = t('backup.restored');
      // Restore is committed at this point. A refresh failure must not report data loss.
      try { await bible.refresh(); } catch { message += ' ' + t('backup.refresh'); }
      if (outcome.missingTranslations.length) message += ' ' + t('backup.missing');
      setResult(message); setPreview(null); setFileNames([]); succeeded = true;
    });
    return succeeded;
  }
  const selectedStudy = selected.some(section => section !== 'bibles');
  return <SettingsModal visible={visible} title={t(mode === 'export' ? 'backup.create' : 'backup.restore')} onDismiss={onDismiss} dismissable={!busy}>
    <Text style={{ color: theme.colors.onSurfaceVariant }}>{t(mode === 'export' ? 'backup.choose' : 'backup.reviewHelp')}</Text>
    {mode === 'restore' ? <Button mode={preview ? 'outlined' : 'contained'} icon="file-import-outline" disabled={!enabled} onPress={() => void pick()}>{t(preview ? 'backup.changeFiles' : 'backup.chooseFiles')}</Button> : null}
    {preview ? <View style={{ padding: 16, gap: 8, borderRadius: 20, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.primary }}>
      <Icon source="file-check-outline" size={24} color={theme.colors.primary} />
      {fileNames.map((name, index) => <Text key={index}>{name}</Text>)}
      <Text variant="bodySmall">{new Date(preview.exportedAt).toLocaleString(language)} · {(fileSize / 1024).toFixed(1)} KB</Text>
    </View> : null}
    {available.map(section => <Choice key={section} title={label(section)} description={t('backup.count', { count: count(section) })} icon={icons[section]} checked={selected.includes(section)} disabled={!enabled}
      onPress={() => { setResult(''); setSelected(values => values.includes(section) ? values.filter(value => value !== section) : [...values, section]); }} />)}
    {available.length && selectedStudy ? <View style={{ gap: 4, padding: 14, backgroundColor: theme.colors.surface, borderRadius: 16 }}>
      <Text style={{ color: theme.colors.primary }}>{t('backup.labels')}</Text>
      <Text variant="bodySmall">{t('backup.labelsHelp')}</Text>
      <Text variant="bodySmall">{t('backup.labelCounts', { collections: mode === 'export' ? study.data.collections.length : preview?.collections?.length ?? 0, tags: mode === 'export' ? study.data.tags.length : preview?.tags?.length ?? 0 })}</Text>
    </View> : null}
    {mode === 'export' ? <>
      <Text variant="titleMedium">{t('backup.fileFormat')}</Text>
      <Choice title={t('backup.combined')} description={t('backup.combinedHelp')} icon="file-document-outline" checked={!separate} disabled={!enabled} onPress={() => setSeparate(false)} radio />
      <Choice title={t('backup.separate')} description={t('backup.separateHelp')} icon="folder-zip-outline" checked={separate} disabled={!enabled} onPress={() => setSeparate(true)} radio />
      <Button mode="contained" icon="export-variant" disabled={!enabled || !selected.length} onPress={() => void run(async () => {
        const backup = await collectBackup(await study.snapshot(), selected, repository, setProgress);
        const output = await encodeBackup(backup, separate); setProgress(1); if (await saveBackupFile(output)) setResult(t('backup.prepared'));
      })}>{t('backup.export')}</Button>
    </> : preview ? <>
      <Text variant="bodySmall">{t('backup.mergeHelp')}</Text>
      <Text variant="bodySmall">{t('backup.missing')}</Text>
      <SlideConfirmControl label={t('backup.slideRestore')} disabled={!enabled || !selected.length} buttonColor={theme.colors.primary} textColor={theme.colors.onPrimary} onConfirm={restore} />
    </> : null}
    {busy ? <View accessibilityLiveRegion="polite" style={{ gap: 12 }}><ActivityIndicator color={theme.colors.primary} /><Text>{t('backup.working')}</Text><ProgressBar progress={progress} color={theme.colors.primary} /></View> : null}
    {error ? <Text accessibilityRole="alert" selectable style={{ color: theme.colors.error }}>{error}</Text> : null}
    {result ? <Text accessibilityLiveRegion="polite" style={{ color: theme.colors.primary }}>{result}</Text> : null}
  </SettingsModal>;
}
function Choice({ title, description, icon, checked, disabled, onPress, radio = false }: { title: string; description: string; icon: string; checked: boolean; disabled: boolean; onPress: () => void; radio?: boolean }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole={radio ? 'radio' : 'checkbox'} accessibilityState={{ checked, disabled }} accessibilityLabel={`${title}. ${description}`} disabled={disabled} onPress={onPress}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, borderWidth: checked ? 1.5 : 1, borderColor: checked ? colors.primary : colors.outlineVariant, backgroundColor: checked ? colors.primaryContainer : colors.surface, opacity: disabled ? 0.55 : 1 }}>
    <Icon source={icon} size={24} color={checked ? colors.primary : colors.onSurfaceVariant} />
    <View style={{ flex: 1, gap: 4 }}><Text variant="titleMedium">{title}</Text><Text variant="bodySmall">{description}</Text></View>
    <Icon source={checked ? (radio ? 'radiobox-marked' : 'checkbox-marked') : (radio ? 'radiobox-blank' : 'checkbox-blank-outline')} size={24} color={checked ? colors.primary : colors.onSurfaceVariant} />
  </Pressable>;
}
