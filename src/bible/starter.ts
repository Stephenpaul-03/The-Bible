type StarterProgress = (done: number, total: number) => void;

type StarterDependencies = {
  wasInitialized: () => Promise<boolean>;
  hasTranslations: () => Promise<boolean>;
  install: (onProgress: StarterProgress) => Promise<void>;
  markInitialized: () => Promise<void>;
};
/** A failed install can retry; a deleted starter stays deleted on future launches. */
export function createStarterInitializer(dependencies: StarterDependencies) {
  let pending: Promise<void> | null = null;
  let latest: [number, number] | undefined;
  const listeners = new Set<StarterProgress>();
  return (onProgress?: StarterProgress) => {
    if (onProgress) {
      listeners.add(onProgress);
      if (latest) onProgress(...latest);
    }
    if (!pending) pending = (async () => {
      if (await dependencies.wasInitialized()) return;
      if (!await dependencies.hasTranslations()) await dependencies.install((done, total) => {
        latest = [done, total];
        for (const listener of listeners) listener(done, total);
      });
      await dependencies.markInitialized();
    })().finally(() => { latest = undefined; }).catch(error => { pending = null; throw error; });
    return onProgress ? pending.finally(() => { listeners.delete(onProgress); }) : pending;
  };
}
