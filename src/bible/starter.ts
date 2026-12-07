type StarterDependencies = {
  wasInitialized: () => Promise<boolean>;
  hasTranslations: () => Promise<boolean>;
  install: () => Promise<void>;
  markInitialized: () => Promise<void>;
};
/** A failed install can retry; a deleted starter stays deleted on future launches. */
export function createStarterInitializer(dependencies: StarterDependencies) {
  let pending: Promise<void> | null = null;
  return () => {
    if (!pending) pending = (async () => {
      if (await dependencies.wasInitialized()) return;
      if (!await dependencies.hasTranslations()) await dependencies.install();
      await dependencies.markInitialized();
    })().catch(error => { pending = null; throw error; });
    return pending;
  };
}
