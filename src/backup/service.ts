import type { BibleRepository } from '../bible/data/repository';
import type { Bible } from '../bible/model';
import { scriptureIdentity } from '../bible/validation';
import { backupStudy, compactItem, selectBackup, studyKinds, validateBackup, checkSelection, type Backup, type BackupSection, type StudySection } from './model';
import type { StudyData } from '../study/model';

export async function collectBackup(study: StudyData, selected: BackupSection[], repository: BibleRepository, progress: (value: number) => void = () => {}) {
  checkSelection(selected);
  const result: Backup = { format: 'the-bible-backup', version: 1, exportedAt: new Date().toISOString(), sections: [...selected] };
  for (const section of selected.filter(section => section !== 'bibles') as StudySection[]) result[section] = study.items.filter(item => item.kind === studyKinds[section]).map(compactItem);
  if (selected.some(section => section !== 'bibles')) { result.collections = study.collections; result.tags = study.tags; }
  if (selected.includes('bibles')) {
    const translations = await repository.list(); result.bibles = [];
    for (const [index, translation] of translations.entries()) {
      result.bibles.push(await repository.export(translation.id)); progress((index + 1) / Math.max(1, translations.length));
    }
  }
  return validateBackup(result);
}
export type RestoreDependencies = {
  repository: BibleRepository; hash: (text: string) => Promise<string>; newId: () => string;
  mergeStudy: (study: StudyData) => Promise<void>;
};
/** All files are validated first. Existing Bibles remain untouched; new installs roll back on failure. */
export async function restoreBackup(source: Backup, selected: BackupSection[], dependencies: RestoreDependencies, progress: (value: number) => void = () => {}) {
  const backup = validateBackup(selectBackup(validateBackup(source), selected));
  const { repository, hash, newId } = dependencies;
  const installed = await repository.list();
  const translationIds = new Map<string, string>();
  const fingerprints = new Map<string, string>();
  const used = new Set(installed.map(b => b.id));
  const pending: { bible: Bible; fingerprint: string }[] = [];
  if (backup.bibles?.length) {
    // Settings is only accessible after at least one Bible is installed. Keep rollback safe.
    if (!installed.length) throw new Error('Install the included Bible before restoring a backup.');
    for (const translation of installed) fingerprints.set(await hash(scriptureIdentity(await repository.export(translation.id))), translation.id);
    for (const original of backup.bibles) {
      const fingerprint = await hash(scriptureIdentity(original));
      const duplicateId = fingerprints.get(fingerprint);
      if (duplicateId) { translationIds.set(original.id, duplicateId); continue; }
      const id = used.has(original.id) ? newId() : original.id;
      used.add(id); translationIds.set(original.id, id); fingerprints.set(fingerprint, id);
      pending.push({ bible: { ...original, id }, fingerprint });
    }
  }
  const study = backupStudy(backup);
  for (const item of study.items) item.reference.translationId = translationIds.get(item.reference.translationId) ?? item.reference.translationId;
  const committed: string[] = [];
  try {
    for (const [index, entry] of pending.entries()) {
      await repository.install(entry.bible, entry.fingerprint, (done, total) => progress((index + done / total) / (pending.length + 1)));
      committed.push(entry.bible.id);
    }
    // Verse snapshots are reconstructed locally, never included in the study backup.
    const available = new Map((await repository.list()).map(b => [b.id, b]));
    const chapters = new Map<string, Awaited<ReturnType<BibleRepository['chapter']>>>();
    const books = new Map<string, Awaited<ReturnType<BibleRepository['books']>>>();
    for (const item of study.items) {
      const r = item.reference, translation = available.get(r.translationId);
      if (!translation) continue;
      if (!books.has(translation.id)) books.set(translation.id, await repository.books(translation.id));
      const book = books.get(translation.id)!.find(book => book.id === r.bookId);
      if (!book) continue;
      const key = JSON.stringify([translation.id, r.bookId, r.chapter]);
      if (!chapters.has(key)) chapters.set(key, await repository.chapter(translation.id, r.bookId, r.chapter));
      item.text = chapters.get(key)?.verses.find(verse => verse.number === r.verse)?.text ?? '';
      item.bookName = book.name; item.bookOrder = books.get(translation.id)!.indexOf(book); item.translation = translation.abbreviation;
    }
    if (selected.some(section => section !== 'bibles')) await dependencies.mergeStudy(study);
  } catch (error) {
    const failures: string[] = [];
    for (const id of committed.reverse()) { try { await repository.remove(id); } catch { failures.push(id); } }
    if (failures.length) throw new Error('Study restore failed. Some new Bibles remain installed; retry the backup to finish restoring.');
    throw error;
  }
  progress(1);
  return { installed: committed.length, studyItems: study.items.length,
    missingTranslations: [...new Set(study.items.filter(item => !used.has(item.reference.translationId)).map(item => item.translation))] };
}
