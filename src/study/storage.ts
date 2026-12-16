import { applyStudy, emptyStudy, restoreStudy, type StudyAction, type StudyData } from './model';
import { mergeStudy } from '../backup/model';
const KEY = 'the-bible.study.v1';
type Storage = { getItem: (key: string) => Promise<string | null>; setItem: (key: string, value: string) => Promise<void> };
/** Serialize changes and publish only durable writes; a failed write never changes the in-memory snapshot. */
export function createStudyStorage(storage: Storage) {
  let current: StudyData = emptyStudy, hydrated = false;
  let writes: Promise<unknown> = Promise.resolve();
  return {
    load(): Promise<StudyData> {
      const pending = writes.catch(() => {}).then(async () => { const next = restoreStudy(await storage.getItem(KEY)); current = next; hydrated = true; return current; });
      writes = pending; return pending;
    },
    snapshot(): Promise<StudyData> {
      return writes.catch(() => {}).then(() => { if (!hydrated) throw new Error('Study storage is not ready.'); return current; });
    },
    merge(incoming: StudyData, newId: () => string): Promise<StudyData> {
      const pending = writes.catch(() => {}).then(async () => {
        if (!hydrated) throw new Error('Study storage is not ready.');
        const next = mergeStudy(current, incoming, newId);
        await storage.setItem(KEY, JSON.stringify(next)); current = next; return current;
      });
      writes = pending; return pending;
    },
    dispatch(action: StudyAction): Promise<StudyData> {
      const pending = writes.catch(() => {}).then(async () => {
        if (!hydrated) throw new Error('Study storage is not ready. Open Study and retry.');
        const next = applyStudy(current, action);
        await storage.setItem(KEY, JSON.stringify(next));
        current = next; return current;
      });
      writes = pending; return pending;
    },
  };
}
