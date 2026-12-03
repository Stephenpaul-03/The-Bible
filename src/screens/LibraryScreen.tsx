import React from 'react';
import { ScrollView, View } from 'react-native';
import { ActivityIndicator, Button, IconButton, ProgressBar, Text, TextInput, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Crypto from 'expo-crypto';
import type { RootParamList } from '@/navigation/types';
import { SettingsModal } from '../settings/SettingsModal';
import { EmptyState } from '@/components/EmptyStates';
import { useBible } from '../bible/BibleProvider';
import { repository } from '../bible/data/store';
import { pickBibleFile, exportBibleFile } from '../bible/files';
import { parseBible } from '../bible/parsers';
import { scriptureIdentity, validateBible } from '../bible/validation';
import type { Bible, ImportPreview, Translation } from '../bible/model';
const fields = ['name', 'abbreviation', 'language', 'canon', 'versification', 'license'] as const;
export function LibraryScreen({ navigation }: NativeStackScreenProps<RootParamList, 'Library'>) {
  const theme = useTheme(), insets = useSafeAreaInsets();
  const { translations, personal, ready, error: storageError, refresh, select, remove } = useBible();
  const [preview, setPreview] = React.useState<ImportPreview | null>(null);
  const [editing, setEditing] = React.useState<Translation | null>(null);
  const [deleting, setDeleting] = React.useState<Translation | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [status, setStatus] = React.useState('');
  const [progress, setProgress] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const run = async (work: () => Promise<void>) => {
    setBusy(true); setError(null); setNotice(null);
    try { await work(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); setStatus(''); }
  };
  const review = async (source: string, name: string) => {
    setStatus('Validating scripture…'); await new Promise(resolve => setTimeout(resolve, 20));
    const result = parseBible(source, name.replace(/\.[^.]+$/, ''));
    const fingerprint = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, scriptureIdentity(result.bible));
    setPreview({ ...result, fingerprint });
  };
  const pick = () => run(async () => { const file = await pickBibleFile(); if (file) await review(file.text, file.name); });
  const importBible = () => run(async () => {
    if (!preview) return;
    const candidate = { ...preview.bible };
    if (!candidate.license?.trim()) delete candidate.license;
    const { bible } = validateBible(candidate);
    setStatus('Installing Bible…'); setProgress(0); await new Promise(resolve => setTimeout(resolve, 20));
    await repository.install(bible, preview.fingerprint, (done, total) => setProgress(done / total));
    await refresh(); setPreview(null); setNotice(`${bible.name} is installed and available offline.`);
  });
  const saveMetadata = () => run(async () => {
    if (!editing) return;
    for (const field of fields.filter(f => f !== 'license')) if (!editing[field].trim() || editing[field].length > 2000) throw new Error(`${field} requires 1–2,000 characters.`);
    await repository.update(editing.id, Object.fromEntries(fields.map(f => [f, editing[f]?.trim() || undefined])) as Pick<Bible, typeof fields[number]>);
    await refresh(); setEditing(null); setNotice('Translation details saved.');
  });
  return <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}><IconButton icon="arrow-left" accessibilityLabel="Back to settings" disabled={busy} onPress={() => navigation.goBack()} /><Text variant="headlineSmall">Manage Bibles</Text></View>
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24, gap: 16, maxWidth: 840, width: '100%', alignSelf: 'center' }}>
      <Text>Bring your own Bible. Import native JSON, USFM, USX or Zefania XML. Files stay on this device.</Text>
      <Button mode="contained" icon="file-import-outline" disabled={busy || !ready} onPress={pick}>Import Bible</Button>
      <Button mode="outlined" disabled={busy || !ready} onPress={() => run(async () => {
        setStatus('Preparing starter Bible…'); await new Promise(resolve => setTimeout(resolve, 20));
        await review(JSON.stringify(require('../../assets/bibles/web.json')), 'World English Bible');
      })}>Use World English Bible starter</Button>
      <Text variant="bodySmall">Optional public domain WEB, bundled for offline installation. No download is needed.</Text>
      <Text variant="bodySmall">USFM and USX files may contain a single book. Only supplied books and chapters will appear. Review metadata and completeness before installing.</Text>
      {busy ? <View style={{ gap: 8 }}><ActivityIndicator /><Text accessibilityLiveRegion="polite">{status || 'Working…'}</Text><ProgressBar progress={progress} indeterminate={!status.startsWith('Installing')} /></View> : null}
      {error || storageError ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error ?? storageError}</Text> : null}
      {notice ? <Text accessibilityLiveRegion="polite">{notice}</Text> : null}
      {ready && !translations.length ? <EmptyState icon="bookshelf" title="No Bible installed" subtitle="Choose a Bible file to build your offline library." /> : null}
      {translations.map(t => <View key={t.id} style={{ backgroundColor: theme.colors.surface, borderRadius: 24, padding: 20, gap: 10 }}>
        <Text variant="titleLarge">{t.name}</Text><Text>{t.abbreviation} · {t.language} · {t.canon}</Text>
        <Text>{t.bookCount} books · {t.chapterCount} chapters · {t.verseCount.toLocaleString()} verses · {(t.bytes / 1048576).toFixed(2)} MB scripture</Text>
        <Text variant="bodySmall">Versification: {t.versification}. {t.license || 'No licensing information supplied. Keep your source attribution.'} Storage excludes search indexes.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Button disabled={busy || personal.defaultTranslation === t.id} onPress={() => select(t.id)}>{personal.defaultTranslation === t.id ? 'Default translation' : 'Set default'}</Button>
          <Button disabled={busy} onPress={() => setEditing({ ...t })}>Edit details</Button>
          <Button disabled={busy} onPress={() => run(async () => { setStatus('Exporting Bible…'); await exportBibleFile(t.id, JSON.stringify(await repository.export(t.id), null, 2)); })}>Export</Button>
          <Button disabled={busy} textColor={theme.colors.error} onPress={() => setDeleting(t)}>Delete</Button>
        </View>
      </View>)}
    </ScrollView>
    <SettingsModal visible={!!preview} title="Review Bible import" dismissable={!busy} onDismiss={() => setPreview(null)}>
      {preview ? <>
        {fields.map(field => <TextInput key={field} label={field[0].toUpperCase() + field.slice(1)} value={preview.bible[field] ?? ''} disabled={busy} onChangeText={value => setPreview(p => p ? { ...p, bible: { ...p.bible, [field]: value } } : p)} />)}
        <Text>{preview.bible.books.length} books · {preview.bible.books.reduce((n, b) => n + b.chapters.length, 0)} chapters</Text>
        {preview.warnings.slice(0, 10).map((w, i) => <Text key={i}>{w}</Text>)}
        {preview.warnings.length > 10 ? <Text>{preview.warnings.length - 10} more structural notices.</Text> : null}
        {error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}
        {busy ? <><Text accessibilityLiveRegion="polite">{status}</Text><ProgressBar progress={progress} /></> : null}
        <Button mode="contained" loading={busy} disabled={busy} onPress={importBible}>Install offline</Button>
      </> : null}
    </SettingsModal>
    <SettingsModal visible={!!editing} title="Translation details" dismissable={!busy} onDismiss={() => setEditing(null)}>
      {editing ? <>{fields.map(field => <TextInput key={field} label={field} value={editing[field] ?? ''} disabled={busy} onChangeText={value => setEditing(t => t ? { ...t, [field]: value } : t)} />)}{error ? <Text accessibilityRole="alert">{error}</Text> : null}<Button disabled={busy} onPress={saveMetadata}>Save details</Button></> : null}
    </SettingsModal>
    <SettingsModal visible={!!deleting} title="Delete translation?" dismissable={!busy} onDismiss={() => setDeleting(null)}>
      <Text>Remove {deleting?.name} from this device? Your reading history and personal study data will be preserved. If this is the default Bible, another installed translation will be selected.</Text>
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      <Button disabled={busy} onPress={() => setDeleting(null)}>Cancel</Button><Button disabled={busy} textColor={theme.colors.error} onPress={() => run(async () => { if (deleting) await remove(deleting.id); setDeleting(null); })}>Delete Bible</Button>
    </SettingsModal>
  </View>;
}
