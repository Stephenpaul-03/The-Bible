import { strFromU8, strToU8, unzip, zip, unzipSync, zipSync } from 'fflate';
import { combineBackups, selectBackup, validateBackup, type Backup } from './model';
export const backupSizeLimit = 128 * 1024 * 1024;
export type BackupFile = { name: string; bytes: Uint8Array };
export async function encodeBackup(backup: Backup, separate: boolean): Promise<BackupFile> {
  const valid = validateBackup(backup), stamp = valid.exportedAt.replace(/[:.]/g, '-');
  if (!separate) {
    const bytes = strToU8(JSON.stringify(valid));
    if (bytes.length > backupSizeLimit) throw new Error('Backup exceeds 128 MB. Export fewer sections.');
    return { name: `The-Bible-${stamp}.json`, bytes };
  }
  const entries = Object.fromEntries(valid.sections.map(section => [`${section}.json`, strToU8(JSON.stringify(selectBackup(valid, [section])))]));
  if (Object.values(entries).reduce((size, bytes) => size + bytes.length, 0) > backupSizeLimit) throw new Error('Backup exceeds 128 MB. Export fewer sections.');
  // Hermes has no Web Workers. Stored ZIP entries avoid a long compression pass on phones.
  const bytes = typeof Worker === 'undefined' ? zipSync(entries, { level: 0 })
    : await new Promise<Uint8Array>((resolve, reject) => zip(entries, { level: 6 }, (error, result) => error ? reject(error) : resolve(result)));
  return { name: `The-Bible-${stamp}.zip`, bytes };
}
export async function decodeBackup(file: BackupFile): Promise<Backup> {
  if (file.bytes.length > backupSizeLimit) throw new Error('Backup files must be smaller than 128 MB.');
  const json = (bytes: Uint8Array) => validateBackup(JSON.parse(strFromU8(bytes)));
  if (!file.name.toLowerCase().endsWith('.zip')) return json(file.bytes);
  let expanded = 0, entries = 0, invalid = false;
  const options = { filter: (entry: { originalSize: number; name: string }) => {
    expanded += entry.originalSize; entries++;
    if (expanded > backupSizeLimit || entries > 16 || !/^(bookmarks|highlights|notes|bibles)\.json$/.test(entry.name)) invalid = true;
    return !invalid;
  } };
  const files = typeof Worker === 'undefined' ? unzipSync(file.bytes, options)
    : await new Promise<Record<string, Uint8Array>>((resolve, reject) => unzip(file.bytes, options, (error, result) => error ? reject(error) : resolve(result)));
  if (invalid) throw new Error('Invalid or oversized backup archive.');
  return combineBackups(Object.values(files).map(json));
}
