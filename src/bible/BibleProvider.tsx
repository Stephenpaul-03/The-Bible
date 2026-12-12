import React from 'react';
import { compactHomePreviews, previewKey, type HomePreview } from '../home/previews';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { readerData } from './readerData';
import { repository } from './data/store';
import { defaultPersonal, clearReadingResume, recordReading, restorePersonal, type PersonalData, type ReaderPreferences } from './personal';
import type { Reference, Translation } from './model';
import { assignBibleIcons, isBibleIcon, type BibleIcon } from './bibleIcons';
import { createStarterInitializer } from './starter';
import * as Crypto from 'expo-crypto';
import { validateBible, scriptureIdentity } from './validation';
const STARTER_KEY = 'the-bible.starter-initialized.v1';
const initializeStarter = createStarterInitializer({
  wasInitialized: async () => !!await AsyncStorage.getItem(STARTER_KEY),
  hasTranslations: async () => (await repository.list()).length > 0,
  install: async onProgress => {
    const { bible } = validateBible(require('../../assets/bibles/web.json'));
    const fingerprint = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, scriptureIdentity(bible));
    await repository.install(bible, fingerprint, onProgress);
  },
  markInitialized: async () => { await AsyncStorage.setItem(STARTER_KEY, '1'); },
});
const KEY = 'the-bible.personal.v1';
type Context = {
  translations: Translation[]; personal: PersonalData; ready: boolean; starterProgress: number | null; error: string | null;
  refresh: () => Promise<void>; select: (id: string) => void; preferences: (patch: Partial<ReaderPreferences>) => void;
  setTranslationIcon: (id: string, icon: BibleIcon) => void;
  clearResume: () => void;
  cacheHomePreviews: (previews: Record<string, HomePreview>) => void;
  record: (reference: Reference) => void; remove: (id: string) => Promise<void>; clearError: () => void;
};
const BibleContext = React.createContext<Context | null>(null);
export function BibleProvider({ children }: { children: React.ReactNode }) {
  const [translations, setTranslations] = React.useState<Translation[]>([]);
  const [personal, setPersonal] = React.useState<PersonalData>(defaultPersonal);
  const current = React.useRef(personal);
  const writes = React.useRef(Promise.resolve());
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [ready, setReady] = React.useState(false);
  const [starterProgress, setStarterProgress] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const save = React.useCallback(() => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    setPersonal(current.current);
    const snapshot = JSON.stringify(current.current);
    writes.current = writes.current.then(() => AsyncStorage.setItem(KEY, snapshot)).catch(() => setError('Reading preferences could not be saved. Check available device storage.'));
  }, []);
  const update = React.useCallback((next: PersonalData, immediate = true) => {
    const previous = current.current.lastRead;
    current.current = next;
    const changedChapter = previous?.translationId !== next.lastRead?.translationId || previous?.bookId !== next.lastRead?.bookId || previous?.chapter !== next.lastRead?.chapter;
    // Scrolling updates the saved ref immediately without rerendering every app screen.
    if (immediate || changedChapter) setPersonal(next);
    if (immediate) save();
    else { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(save, 350); }
  }, [save]);
  const refresh = React.useCallback(async () => {
    readerData.clear();
    const installed = await repository.list(); setTranslations(installed);
    const defaultTranslation = installed.some(t => t.id === current.current.defaultTranslation) ? current.current.defaultTranslation : installed[0]?.id ?? null;
    const homePreviews = Object.fromEntries(Object.entries(current.current.homePreviews ?? {}).filter(([key]) => {
      try { return installed.some(translation => translation.id === JSON.parse(key)[0]); } catch { return false; }
    }));
    const translationIcons = assignBibleIcons(installed.map(translation => translation.id), current.current.translationIcons);
    if (defaultTranslation !== current.current.defaultTranslation || translationIcons !== current.current.translationIcons || Object.keys(homePreviews).length !== Object.keys(current.current.homePreviews ?? {}).length) {
      update({ ...current.current, defaultTranslation, homePreviews, translationIcons });
    }
  }, [update]);
  React.useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        let stored = defaultPersonal;
        try { stored = restorePersonal(await AsyncStorage.getItem(KEY)); }
        catch { if (alive) setError('Saved reading preferences could not be restored. Your installed Bibles are kept separately.'); }
        if (!alive) return;
        current.current = stored; setPersonal(stored);
        try { await initializeStarter((done, total) => { if (alive) setStarterProgress(done / total); }); }
        catch (e) { if (alive) setError(e instanceof Error ? e.message : 'Could not prepare the bundled Bible. You can still manage your library in Settings.'); }
        await refresh();
      } catch (e) { if (alive) setError(e instanceof Error ? e.message : 'Could not open local Bible storage.'); }
      finally { if (alive) setReady(true); }
    })();
    const listener = AppState.addEventListener('change', state => { if (state !== 'active') save(); });
    return () => { alive = false; listener.remove(); if (timer.current) save(); };
  }, [refresh, save]);
  const value: Context = {
    translations, personal, ready, starterProgress, error, refresh, clearError: () => setError(null),
    select: id => { if (translations.some(t => t.id === id)) update({ ...current.current, defaultTranslation: id }); },
    setTranslationIcon: (id, icon) => { if (translations.some(t => t.id === id) && isBibleIcon(icon)) update({ ...current.current, translationIcons: { ...current.current.translationIcons, [id]: icon } }); },
    preferences: patch => update({ ...current.current, preferences: { ...current.current.preferences, ...patch } }),
    clearResume: () => update(clearReadingResume(current.current)),
    cacheHomePreviews: previews => update({ ...current.current, homePreviews: compactHomePreviews({ ...current.current.homePreviews, ...previews }) }),
    record: reference => {
      const next = recordReading(current.current, reference), content = readerData.peekChapter(reference);
      const name = readerData.peekBooks(reference.translationId)?.find(book => book.id === reference.bookId)?.name;
      if (content && name) next.homePreviews = compactHomePreviews({ ...next.homePreviews, [previewKey(reference)]: { name, content } });
      update(next, false);
    },
    remove: async id => { await repository.remove(id); await refresh(); },
  };
  return <BibleContext.Provider value={value}>{children}</BibleContext.Provider>;
}
export function useBible() {
  const context = React.useContext(BibleContext); if (!context) throw new Error('BibleProvider is required.'); return context;
}
