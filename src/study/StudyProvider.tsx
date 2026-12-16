import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { emptyStudy, type StudyAction, type StudyData, type StudyDraft, type LabelKind } from './model';
import type { LabelAppearance } from './labelAppearance';
import { createStudyStorage } from './storage';
type StudyContextValue = { data: StudyData; snapshot: () => Promise<StudyData>; restore: (incoming: StudyData) => Promise<void>; ready: boolean; error: string | null; reload: () => Promise<void>; save: (draft: StudyDraft) => Promise<void>; remove: (id: string) => Promise<void>; label: (group: LabelKind, name: string, id?: string, appearance?: LabelAppearance) => Promise<string>; removeLabel: (group: LabelKind, id: string) => Promise<void> };
const Context = React.createContext<StudyContextValue | null>(null);
export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = React.useState<StudyData>(emptyStudy);
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const storage = React.useRef(createStudyStorage(AsyncStorage));
  const alive = React.useRef(true);
  const reload = React.useCallback(async () => {
    try {
      const restored = await storage.current.load();
      if (alive.current) { setData(restored); setReady(true); setError(null); }
    } catch (e) { if (alive.current) setError(e instanceof Error ? e.message : 'Could not open Study storage.'); }
  }, []);
  React.useEffect(() => { alive.current = true; void reload(); return () => { alive.current = false; }; }, [reload]);
  const mutate = React.useCallback(async (action: StudyAction) => {
    const next = await storage.current.dispatch(action);
    if (alive.current) { setData(next); setError(null); }
  }, []);
  const value: StudyContextValue = {
    data, ready, error, reload,
    snapshot: () => storage.current.snapshot(),
    restore: async incoming => { const next = await storage.current.merge(incoming, () => Crypto.randomUUID()); if (alive.current) { setData(next); setError(null); } },
    save: draft => mutate({ type: 'save', draft, id: draft.id ?? Crypto.randomUUID(), now: new Date().toISOString() }),
    remove: id => mutate({ type: 'delete', id }),
    label: async (group, name, id = Crypto.randomUUID(), appearance) => { await mutate({ type: 'label', group, name, id, appearance }); return id; },
    removeLabel: (group, id) => mutate({ type: 'deleteLabel', group, id }),
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useStudy() { const value = React.useContext(Context); if (!value) throw new Error('StudyProvider is required.'); return value; }
