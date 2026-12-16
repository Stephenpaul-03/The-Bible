import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, ProgressBar, useTheme } from 'react-native-paper';
import * as Crypto from 'expo-crypto';
import { DesignText as Text } from '@/components/DesignText';
import { StaggerItem } from '@/components/animations/StaggerItem';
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
const steps = ['backup.contents', 'backup.fileFormat', 'backup.review'] as const;

export function BackupSheet({ mode, visible, onDismiss }: { mode: 'export' | 'restore'; visible: boolean; onDismiss: () => void }) {
  const { t, language } = useAppLanguage(), { colors } = useTheme();
  const study = useStudy(), bible = useBible();
  const exporting = mode === 'export';
  const [step, setStep] = React.useState(0);
  const [selected, setSelected] = React.useState<BackupSection[]>([...sections]);
  const [separate, setSeparate] = React.useState(false);
  const [preview, setPreview] = React.useState<Backup | null>(null);
  const [fileNames, setFileNames] = React.useState<string[]>([]);
  const [fileSize, setFileSize] = React.useState(0);
  const [confirming, setConfirming] = React.useState(false);
  const [busy, setBusy] = React.useState(false), [progress, setProgress] = React.useState(0);
  const [error, setError] = React.useState(''), [result, setResult] = React.useState('');
  const running = React.useRef(false);
  const progressBar = { progress, indeterminate: progress === 0, color: colors.primary };

  function reset() {
    setStep(0); setSeparate(false); setPreview(null); setFileNames([]); setFileSize(0);
    setConfirming(false); setError(''); setResult(''); setSelected([...sections]); setProgress(0);
  }

  const label = (section: BackupSection) => section === 'bibles' ? t('backup.bibles') : t(`study.tabs.${studyKinds[section]}`);
  const available = exporting ? sections : preview?.sections ?? [];
  const count = (section: BackupSection) => !exporting ? preview?.[section]?.length ?? 0
    : section === 'bibles' ? bible.translations.length : study.data.items.filter(item => item.kind === studyKinds[section]).length;
  const enabled = study.ready && bible.ready && !busy;
  const canSubmit = enabled && selected.length > 0;
  const format = t(separate ? 'backup.separate' : 'backup.combined');
  const status = exporting ? step === 3 : !!result || (busy && confirming);
  const saveCancelled = result === t('backup.saveCancelled');

  async function run(action: () => Promise<void>) {
    if (running.current) return;
    running.current = true; setBusy(true); setError(''); setResult(''); setProgress(0);
    try { await new Promise(resolve => setTimeout(resolve, 32)); await action(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { running.current = false; setBusy(false); }
  }

  function pick() {
    void run(async () => {
      try {
        const files = await pickBackupFiles();
        if (!files) return;
        const inputs: Backup[] = [];
        for (const [index, file] of files.entries()) {
          inputs.push(await decodeBackup(file));
          setProgress((index + 1) / files.length);
        }
        const combined = combineBackups(inputs);
        setPreview(combined); setSelected(combined.sections); setFileNames(files.map(file => file.name));
        setFileSize(files.reduce((size, file) => size + file.bytes.length, 0));
      } catch (error) {
        setPreview(null); setSelected([]); setFileNames([]); setFileSize(0);
        throw error;
      }
    });
  }

  function exportBackup() {
    if (!canSubmit || running.current) return;
    setStep(3);
    void run(async () => {
      const backup = await collectBackup(await study.snapshot(), selected, repository, setProgress);
      const output = await encodeBackup(backup, separate);
      setProgress(1);
      setResult(t(await saveBackupFile(output) ? 'backup.prepared' : 'backup.saveCancelled'));
    });
  }

  async function restore() {
    if (!preview || !canSubmit || running.current) return false;
    let succeeded = false;
    await run(async () => {
      const outcome = await restoreBackup(preview, selected, { repository,
        hash: text => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text),
        newId: () => Crypto.randomUUID(), mergeStudy: study.restore }, setProgress);
      let message = t('backup.restored');
      // The restore is committed before the library refresh.
      try { await bible.refresh(); } catch { message += ' ' + t('backup.refresh'); }
      if (outcome.missingTranslations.length) message += ' ' + t('backup.missing');
      setResult(message); setPreview(null); setFileNames([]); setConfirming(false); succeeded = true;
    });
    return succeeded;
  }

  const choices = available.map(section => <Choice key={section} title={label(section)}
    description={t('backup.count', { count: count(section) })} icon={icons[section]} checked={selected.includes(section)} disabled={!enabled}
    onPress={() => setSelected(values => values.includes(section) ? values.filter(value => value !== section) : [...values, section])} />);
  const labels = selected.some(section => section !== 'bibles') ? <View style={[styles.card, { backgroundColor: colors.surface }]}>
    <Text variant="titleSmall">{t('backup.labels')}</Text>
    <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{t('backup.labelsHelp')}</Text>
    <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{t('backup.labelCounts', { collections: exporting ? study.data.collections.length : preview?.collections?.length ?? 0, tags: exporting ? study.data.tags.length : preview?.tags?.length ?? 0 })}</Text>
  </View> : null;

  const action = (text: string, onPress: () => void, disabled = false, icon?: string) =>
    <Button mode="contained" icon={icon} disabled={disabled} contentStyle={styles.action} onPress={onPress}>{text}</Button>;
  const back = (onPress: () => void) => <Button onPress={onPress}>{t('common.back')}</Button>;
  const footer = status ? busy ? null : exporting && (error || saveCancelled)
    ? <>{action(t('backup.export'), exportBackup, !canSubmit, 'export-variant')}{back(() => { setError(''); setResult(''); setStep(2); })}</>
    : action(t('common.done'), onDismiss)
    : exporting ? <>
      {step === 2 ? action(t('backup.export'), exportBackup, !canSubmit, 'export-variant')
        : action(t('onboarding.continue'), () => setStep(step + 1), !canSubmit, 'arrow-right')}
      {step > 0 ? back(() => setStep(step - 1)) : null}
    </> : confirming ? <>
      <SlideConfirmControl label={t('backup.slideRestore')} disabled={!canSubmit} buttonColor={colors.primary} textColor={colors.onPrimary} onConfirm={restore} />
      {back(() => { setError(''); setConfirming(false); })}
    </> : preview
      ? action(t('backup.restore'), () => setConfirming(true), !canSubmit, 'database-import-outline')
      : action(t('backup.chooseFiles'), pick, !enabled, 'folder-open-outline');

  return <SettingsModal visible={visible} title={t(exporting ? 'backup.create' : 'backup.restore')}
    onDismiss={() => { if (!running.current) onDismiss(); }} onHidden={reset} dismissable={!busy} animateResize footer={footer}
    headerActions={exporting && !status ? <View style={styles.steps}>
      <Text variant="labelLarge" accessibilityLiveRegion="polite" style={{ color: colors.onSurfaceVariant }}>
        {t('backup.step', { current: step + 1, title: t(steps[step]) })}
      </Text>
      <View style={styles.segments} accessible={false} importantForAccessibility="no-hide-descendants">
        {steps.map((title, index) => <View key={title} style={[styles.segment, { backgroundColor: index <= step ? colors.primary : colors.outlineVariant }]} />)}
      </View>
    </View> : undefined}>
    {error && !status ? <Text variant="bodyMedium" accessibilityRole="alert" selectable style={{ color: colors.error }}>{error}</Text> : null}
    {status ? <StaggerItem key="status" style={styles.status}>
      <View style={[styles.heroIcon, { backgroundColor: error ? colors.errorContainer : colors.primaryContainer }]}>
        <Icon source={busy ? 'cloud-sync-outline' : error ? 'alert-circle-outline' : saveCancelled ? 'folder-outline' : 'check-circle-outline'} size={30} color={error ? colors.onErrorContainer : colors.onPrimaryContainer} />
      </View>
      <Text variant="titleLarge" accessibilityRole="header" style={styles.center}>
        {t(busy ? 'backup.working' : error ? 'backup.failedTitle' : saveCancelled ? 'backup.exportStatus' : exporting ? 'backup.savedTitle' : 'backup.restoredTitle')}
      </Text>
      {busy ? <ProgressBar {...progressBar} style={styles.progress} /> : null}
      {error || result ? <Text variant="bodyMedium" accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion="polite"
        selectable={!!error} style={[styles.center, { color: error ? colors.error : colors.onSurfaceVariant }]}>{error || result}</Text> : null}
    </StaggerItem> : exporting ? <StaggerItem key={step} style={styles.stack}>
      {step === 0 ? <>
        <Text variant="titleLarge" accessibilityRole="header">{t('backup.contents')}</Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{t('backup.choose')}</Text>
        {choices}
        {labels}
      </> : step === 1 ? <>
        <Text variant="titleLarge" accessibilityRole="header">{t('backup.fileFormat')}</Text>
        <Choice title={t('backup.combined')} description={t('backup.combinedHelp')} icon="file-document-outline" checked={!separate} disabled={!enabled} onPress={() => setSeparate(false)} radio />
        <Choice title={t('backup.separate')} description={t('backup.separateHelp')} icon="folder-zip-outline" checked={separate} disabled={!enabled} onPress={() => setSeparate(true)} radio />
      </> : <>
        <Text variant="titleLarge" accessibilityRole="header">{t('backup.review')}</Text>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text variant="titleMedium">{format}</Text>
          {available.filter(section => selected.includes(section)).map(section => <View key={section} style={styles.line}>
            <Icon source={icons[section]} size={20} color={colors.primary} />
            <Text variant="bodyMedium" style={styles.grow}>{label(section)}</Text>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{t('backup.count', { count: count(section) })}</Text>
          </View>)}
        </View>
        {labels}
      </>}
    </StaggerItem> : confirming ? <StaggerItem key="confirm" style={styles.stack}>
      <Text variant="titleLarge" accessibilityRole="header">{t('backup.confirmTitle')}</Text>
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{t('backup.mergeHelp')}</Text>
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{t('backup.missing')}</Text>
    </StaggerItem> : preview ? <StaggerItem key="preview" style={styles.stack}>
      <View style={[styles.card, styles.line, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary }]}>
        <View style={[styles.fileIcon, { backgroundColor: colors.primaryContainer }]}><Icon source="file-check-outline" size={24} color={colors.onPrimaryContainer} /></View>
        <View style={styles.grow}>
          {fileNames.map((name, index) => <Text key={index} variant="titleSmall" numberOfLines={2}>{name}</Text>)}
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{new Date(preview.exportedAt).toLocaleString(language)} · {(fileSize / 1024).toFixed(1)} KB</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('backup.changeFiles')} disabled={!enabled} onPress={pick}
          style={[styles.swap, { backgroundColor: colors.surfaceVariant }]}><Icon source="swap-horizontal" size={20} color={colors.onSurfaceVariant} /></Pressable>
      </View>
      <Text variant="titleLarge" accessibilityRole="header">{t('backup.contents')}</Text>
      {choices}
      {labels}
    </StaggerItem> : <StaggerItem key="browse" style={styles.stack}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('backup.browse')} onPress={pick} disabled={!enabled}
        style={[styles.dropZone, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
        <View style={[styles.heroIcon, { backgroundColor: colors.primaryContainer }]}>
          <Icon source={busy ? 'cloud-sync-outline' : 'tray-arrow-up'} size={30} color={colors.onPrimaryContainer} />
        </View>
        <Text variant="titleLarge" style={styles.center}>{t(busy ? 'backup.working' : 'backup.chooseFiles')}</Text>
        <Text variant="bodyMedium" style={[styles.center, { color: colors.onSurfaceVariant }]}>{t('backup.reviewHelp')}</Text>
        {busy ? <ProgressBar {...progressBar} style={styles.progress} /> :
          <View style={[styles.browse, { backgroundColor: colors.primaryContainer }]}>
            <Icon source="folder-open-outline" size={16} color={colors.onPrimaryContainer} />
            <Text variant="labelLarge" style={{ color: colors.onPrimaryContainer }}>{t('backup.browse')}</Text>
          </View>}
      </Pressable>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {(['backup.restorePreviewHint', 'backup.restoreMergeHint'] as const).map((hint, index) => <View key={hint} style={styles.line}>
          <Icon source={index === 0 ? 'eye-outline' : 'shield-check-outline'} size={18} color={colors.onSurfaceVariant} />
          <Text variant="bodyMedium" style={[styles.grow, { color: colors.onSurfaceVariant }]}>{t(hint)}</Text>
        </View>)}
      </View>
    </StaggerItem>}
    {!status && busy && preview ? <ProgressBar {...progressBar} /> : null}
  </SettingsModal>;
}

function Choice({ title, description, icon, checked, disabled, onPress, radio = false }: { title: string; description: string; icon: string; checked: boolean; disabled: boolean; onPress: () => void; radio?: boolean }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole={radio ? 'radio' : 'checkbox'} accessibilityState={{ checked, disabled }} accessibilityLabel={`${title}. ${description}`} disabled={disabled} onPress={onPress}
    style={[styles.choice, { borderColor: checked ? colors.primary : colors.outlineVariant, backgroundColor: checked ? colors.primaryContainer : colors.surface, opacity: disabled ? 0.55 : 1 }]}>
    <Icon source={icon} size={22} color={checked ? colors.onPrimaryContainer : colors.onSurfaceVariant} />
    <View style={styles.grow}><Text variant="titleSmall">{title}</Text><Text variant="bodySmall">{description}</Text></View>
    <Icon source={checked ? (radio ? 'radiobox-marked' : 'checkbox-marked') : (radio ? 'radiobox-blank' : 'checkbox-blank-outline')} size={22} color={checked ? colors.onPrimaryContainer : colors.onSurfaceVariant} />
  </Pressable>;
}

const styles = StyleSheet.create({
  action: { minHeight: 50 },
  stack: { gap: 12 },
  steps: { gap: 6 },
  segments: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  center: { textAlign: 'center' },
  status: { alignItems: 'center', gap: 12, paddingVertical: 18 },
  progress: { width: 206 },
  heroIcon: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  fileIcon: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 20, padding: 14, gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  grow: { flex: 1, gap: 3 },
  swap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dropZone: { borderRadius: 24, borderWidth: 1, borderStyle: 'dashed', padding: 20, gap: 10, alignItems: 'center' },
  browse: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 17, borderWidth: 1 },
});
