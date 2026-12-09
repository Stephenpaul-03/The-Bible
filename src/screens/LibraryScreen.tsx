import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ActivityIndicator, Button, Icon, ProgressBar, Text, TextInput, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Crypto from 'expo-crypto';
import type { RootParamList } from '@/navigation/types';
import { SettingsModal } from '../settings/SettingsModal';
import { AlertModal } from '@/components/alert/AlertModal';
import { OverflowMenu } from '@/components/OverflowMenu';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { bibleIconChoices } from '../bible/bibleIcons';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { SettingsPageHeader } from '@/components/layout/SettingsPageHeader';
import { EmptyState } from '@/components/EmptyStates';
import { useBible } from '../bible/BibleProvider';
import { repository } from '../bible/data/store';
import { pickBibleFile, exportBibleFile, type BibleFileInfo } from '../bible/files';
import { parseBible } from '../bible/parsers';
import { scriptureIdentity, validateBible } from '../bible/validation';
import type { Bible, ImportPreview, Translation } from '../bible/model';
const fields = ['name', 'abbreviation', 'language', 'canon', 'versification', 'license'] as const;
export function LibraryScreen({ navigation }: NativeStackScreenProps<RootParamList, 'Library'>) {
  const theme = useTheme(), insets = useSafeAreaInsets();
  const { translations, personal, ready, error: storageError, refresh, select, remove, setTranslationIcon } = useBible();
  const [importInfo, setImportInfo] = React.useState(false);
  const [iconEditing, setIconEditing] = React.useState<Translation | null>(null);
  const pickAfterIntro = React.useRef(false);
  const [preview, setPreview] = React.useState<ImportPreview | null>(null);
  const [editing, setEditing] = React.useState<Translation | null>(null);
  const [deleting, setDeleting] = React.useState<Translation | null>(null);
  const [operation, setOperation] = React.useState<string | null>(null);
  const busy = operation !== null;
  const running = React.useRef(false);
  const [status, setStatus] = React.useState('');
  const [fileInfo, setFileInfo] = React.useState<BibleFileInfo | null>(null);
  const [progress, setProgress] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const run = async (key: string, work: () => Promise<void>) => {
    if (running.current) return false;
    running.current = true; setOperation(key); setError(null); setNotice(null);
    try { await work(); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; }
    finally { running.current = false; setOperation(null); setStatus(''); }
  };
  const review = async (source: string, name: string) => {
    setStatus('Validating scripture…'); await new Promise(resolve => setTimeout(resolve, 20));
    const result = parseBible(source, name.replace(/\.[^.]+$/, ''));
    const fingerprint = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, scriptureIdentity(result.bible));
    setPreview({ ...result, fingerprint });
  };
  const pick = () => run('pick', async () => { setFileInfo(null); const file = await pickBibleFile(info => { setFileInfo(info); setStatus('Reading Bible file…'); }); if (file) await review(file.text, file.name); });
  const importBible = () => run('install', async () => {
    if (!preview) return;
    const candidate = { ...preview.bible };
    if (!candidate.license?.trim()) delete candidate.license;
    const { bible } = validateBible(candidate);
    setStatus('Installing Bible…'); setProgress(0); await new Promise(resolve => setTimeout(resolve, 20));
    await repository.install(bible, preview.fingerprint, (done, total) => setProgress(done / total));
    await refresh(); setPreview(null); setNotice(`${bible.name} is installed and available offline.`);
  });
  const saveMetadata = () => run('save', async () => {
    if (!editing) return;
    for (const field of fields.filter(f => f !== 'license')) if (!editing[field].trim() || editing[field].length > 2000) throw new Error(`${field} requires 1–2,000 characters.`);
    await repository.update(editing.id, Object.fromEntries(fields.map(f => [f, editing[f]?.trim() || undefined])) as Pick<Bible, typeof fields[number]>);
    await refresh(); setEditing(null); setNotice('Translation details saved.');
  });
  return <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top }}>
    <SettingsPageHeader title="Manage Bibles" disabled={busy} onBack={() => navigation.goBack()} />
    <ScrollView contentContainerStyle={{ paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right, paddingTop: 0, paddingBottom: 24, gap: 16, maxWidth: 840, width: '100%', alignSelf: 'center' }}>
      {error || storageError ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error ?? storageError}</Text> : null}
      {notice ? <Text accessibilityLiveRegion="polite">{notice}</Text> : null}
      {ready && !translations.length ? <EmptyState icon="bookshelf" title="No Bible installed" subtitle="Choose a Bible file to build your offline library." /> : null}
      {!ready ? <View style={{ padding: 24, flexDirection: 'row', gap: 12, alignItems: 'center' }}><ActivityIndicator size="small" /><Text>Preparing Your Library…</Text></View> : null}
      {translations.map((t, index) => <StaggerItem key={t.id} index={index}><View style={{ backgroundColor: theme.colors.surface, borderRadius: 28, padding: 20, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Choose icon for ${t.name}`} disabled={busy} onPress={() => setIconEditing(t)} style={{ width: 56, height: 64, borderRadius: 18, backgroundColor: theme.colors.elevation.level2, alignItems: 'center', justifyContent: 'center' }}><Icon source={personal.translationIcons[t.id] ?? 'book-cross'} size={30} color={theme.colors.primary} /></Pressable>
          <View style={{ flex: 1, gap: 6 }}><Text variant="titleLarge">{t.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <Text style={{ color: theme.colors.onSurfaceVariant }}>{t.abbreviation} · {t.language.toUpperCase()}</Text>
              {personal.defaultTranslation === t.id ? <View accessibilityLabel="Default Bible" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon source="check-circle" size={14} color={theme.colors.primary} /><Text variant="labelSmall" style={{ color: theme.colors.primary }}>Default</Text></View> : null}
            </View>
          </View>
          <OverflowMenu label={`Actions for ${t.name}`} actions={[
            ...(personal.defaultTranslation !== t.id ? [{ key: 'default', label: 'Make Default', icon: 'check-circle-outline', disabled: busy, onPress: () => select(t.id) }] : []),
            { key: 'icon', label: 'Choose Icon', icon: 'palette-outline', disabled: busy, onPress: () => setIconEditing(t) },
            { key: 'edit', label: 'Edit Details', icon: 'pencil-outline', disabled: busy, onPress: () => { setError(null); setEditing({ ...t }); } },
            { key: 'export', label: 'Export', icon: 'export-variant', disabled: busy, onPress: () => { void run(`export:${t.id}`, async () => { await exportBibleFile(t.id, JSON.stringify(await repository.export(t.id), null, 2)); }); } },
            { key: 'delete', label: 'Delete', icon: 'delete-outline', disabled: busy, onPress: () => { setError(null); setDeleting(t); } },
          ]} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}><Text variant="bodySmall">{t.bookCount} Books</Text><Text variant="bodySmall">{t.chapterCount.toLocaleString()} Chapters</Text><Text variant="bodySmall">{(t.bytes / 1048576).toFixed(2)} MB</Text></View>
        {operation === `export:${t.id}` ? <View style={{ flexDirection: 'row', gap: 8 }}><ActivityIndicator size="small" /><Text>Exporting…</Text></View> : null}
      </View></StaggerItem>)}
    </ScrollView>
    <View style={{ paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right, paddingTop: 12, paddingBottom: insets.bottom + 16, borderTopWidth: 1, borderColor: theme.colors.outlineVariant }}>
      <Button mode="contained" contentStyle={{ minHeight: 52 }} icon="file-import-outline" loading={operation === 'pick'} disabled={busy || !ready} onPress={() => setImportInfo(true)}>Import Bible</Button>
      {operation === 'pick' && status ? <Text accessibilityLiveRegion="polite" style={{ marginTop: 8, textAlign: 'center' }}>{status}</Text> : null}
    </View>
    <SettingsModal visible={importInfo} title="Import Bible" onDismiss={() => setImportInfo(false)} onHidden={() => { if (pickAfterIntro.current) { pickAfterIntro.current = false; void pick(); } }}>
      <Text>Bring a Bible file from your device. Review its details before adding it to your library.</Text>
      <View style={{ backgroundColor: theme.colors.surface, padding: 18, borderRadius: 24, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon source="file-document-outline" size={24} color={theme.colors.primary} /><View style={{ flex: 1, gap: 4 }}><Text variant="titleSmall">Supported Files</Text><Text variant="bodySmall">Bible JSON, USFM, USX and Zefania XML</Text></View></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon source="cloud-off-outline" size={24} color={theme.colors.primary} /><View style={{ flex: 1, gap: 4 }}><Text variant="titleSmall">Available Offline</Text><Text variant="bodySmall">Files stay on this device. Only included books and chapters will appear.</Text></View></View>
      </View>
      <Button mode="contained" icon="folder-open-outline" contentStyle={{ minHeight: 52 }} onPress={() => { pickAfterIntro.current = true; setImportInfo(false); }}>Choose Bible File</Button>
    </SettingsModal>
    <SettingsModal visible={!!iconEditing} title="Bible Icon" onDismiss={() => setIconEditing(null)}>
      <Text>Choose an icon for {iconEditing?.name}.</Text>
      <EqualColumnGrid items={bibleIconChoices} columns={4} keyExtractor={choice => choice.icon} renderItem={choice => {
        const selected = !!iconEditing && (personal.translationIcons[iconEditing.id] ?? 'book-cross') === choice.icon;
        return <Pressable accessibilityRole="radio" accessibilityLabel={choice.label} accessibilityState={{ checked: selected }} onPress={() => { if (iconEditing) setTranslationIcon(iconEditing.id, choice.icon); setIconEditing(null); }} style={{ aspectRatio: 1, width: '100%', borderRadius: 20, borderWidth: selected ? 2 : 1, borderColor: selected ? theme.colors.primary : theme.colors.outlineVariant, backgroundColor: theme.colors.surface, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon source={choice.icon} size={28} color={selected ? theme.colors.primary : theme.colors.onSurfaceVariant} /><Text variant="labelSmall" numberOfLines={1}>{choice.label}</Text>
        </Pressable>;
      }} />
    </SettingsModal>
    <SettingsModal keyboardAware visible={!!preview && operation !== 'install'} title="Review Bible import" dismissable={!busy} onDismiss={() => setPreview(null)}>
      {preview ? <>
        {fileInfo ? <View style={{ padding: 16, borderRadius: 18, backgroundColor: theme.colors.surface, gap: 6 }}><Text variant="titleMedium">{fileInfo.name}</Text><Text>{(fileInfo.size / 1048576).toFixed(2)} MB · {fileInfo.name.split('.').pop()?.toUpperCase()}</Text><Text>{preview.bible.books.reduce((count, book) => count + book.chapters.reduce((sum, chapter) => sum + chapter.verses.length, 0), 0).toLocaleString()} verses</Text></View> : null}
        <TranslationFields value={preview.bible} disabled={busy} onChange={(field, value) => setPreview(p => p ? { ...p, bible: { ...p.bible, [field]: value } } : p)} />
        <Text>{preview.bible.books.length} books · {preview.bible.books.reduce((n, b) => n + b.chapters.length, 0)} chapters</Text>
        {preview.warnings.slice(0, 10).map((w, i) => <Text key={i}>{w}</Text>)}
        {preview.warnings.length > 10 ? <Text>{preview.warnings.length - 10} more structural notices.</Text> : null}
        {error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}
        {busy ? <><Text accessibilityLiveRegion="polite">{status}</Text><ProgressBar progress={progress} /></> : null}
        <Button mode="contained" loading={busy} disabled={busy} onPress={importBible}>Install offline</Button>
      </> : null}
    </SettingsModal>
    <SettingsModal visible={(operation === 'pick' && !!status) || operation === 'install'} title={operation === 'install' ? 'Installing Bible' : 'Preparing Bible'} onDismiss={() => {}} dismissable={false} zIndex={1500}>
      <View style={{ gap: 16, paddingVertical: 20 }}><ActivityIndicator size="large" color={theme.colors.primary} /><Text accessibilityLiveRegion="polite">{status}</Text>{fileInfo ? <Text>{fileInfo.name} · {(fileInfo.size / 1048576).toFixed(2)} MB</Text> : null}<ProgressBar indeterminate={operation !== 'install'} progress={progress} color={theme.colors.primary} />{operation === 'install' ? <Text>{Math.round(progress * 100)}%</Text> : null}</View>
    </SettingsModal>
    <SettingsModal keyboardAware visible={!!editing} title="Translation Details" dismissable={!busy} onDismiss={() => setEditing(null)}>
      {editing ? <>
        <TranslationFields value={editing} disabled={busy} onChange={(field, value) => setEditing(t => t ? { ...t, [field]: value } : t)} />
        {error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}
        <Button mode="contained" contentStyle={{ minHeight: 50 }} loading={operation === 'save'} disabled={busy} onPress={saveMetadata}>Save</Button>
      </> : null}
    </SettingsModal>
    <AlertModal isOpen={!!deleting} title="Delete Translation?" icon="delete-outline" destructive confirmMode="slide" confirmLabel="Slide to Delete" confirmDisabled={busy} onCancel={() => { if (!busy) setDeleting(null); }} onConfirm={() => run('delete', async () => { if (deleting) await remove(deleting.id); setDeleting(null); })}
      message={`Remove ${deleting?.name ?? 'this Bible'} from this device? Your reading history and study data will be kept.`}>
      {operation === 'delete' ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><ActivityIndicator size="small" /><Text>Deleting Translation…</Text></View> : null}
      {error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}
    </AlertModal>
  </View>;
}
function TranslationFields({ value, disabled, onChange }: { value: Pick<Bible, typeof fields[number]>; disabled: boolean; onChange: (field: typeof fields[number], text: string) => void }) {
  const theme = useTheme();
  const inputs = React.useRef<Partial<Record<typeof fields[number], React.ElementRef<typeof TextInput>>>>({});
  const labels = { name: 'Name', abbreviation: 'Abbreviation', language: 'Language', canon: 'Canon', versification: 'Versification', license: 'License' };
  const input = (field: typeof fields[number]) => <TextInput key={field} ref={(node: React.ElementRef<typeof TextInput> | null) => { inputs.current[field] = node ?? undefined; }} mode="outlined" label={labels[field]} placeholder={labels[field]} value={value[field] ?? ''} disabled={disabled} theme={{ roundness: 18 }} style={{ flex: 1, minWidth: 0, backgroundColor: theme.colors.surface }} autoCapitalize={field === 'language' ? 'none' : 'sentences'} autoCorrect={false} returnKeyType={field === 'license' ? 'done' : 'next'} blurOnSubmit={field === 'license'} onSubmitEditing={() => inputs.current[fields[fields.indexOf(field) + 1]]?.focus()} onChangeText={text => onChange(field, text)} />;
  return <View style={{ gap: 14 }}>
    {input('name')}
    <View style={{ flexDirection: 'row', gap: 8 }}>{input('abbreviation')}{input('language')}{input('canon')}</View>
    <View style={{ flexDirection: 'row', gap: 8 }}>{input('versification')}{input('license')}</View>
  </View>;
}
