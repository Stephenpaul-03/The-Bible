import { File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { backupSizeLimit, type BackupFile } from './archive';
export async function pickBackupFiles(): Promise<BackupFile[] | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: true });
  if (result.canceled) return null;
  const files = result.assets.map(asset => ({ asset, file: new File(asset.uri) }));
  try {
    if (files.length > 16 || files.reduce((size, { asset, file }) => size + (asset.size ?? file.size), 0) > backupSizeLimit) throw new Error('Select up to 16 backup files, totalling less than 128 MB.');
    return await Promise.all(files.map(async ({ asset, file }) => ({ name: asset.name, bytes: await file.bytes() })));
  } finally { for (const { file } of files) if (file.exists) file.delete(); }
}
export async function saveBackupFile(output: BackupFile) {
  if (!await Sharing.isAvailableAsync()) throw new Error('File sharing is unavailable on this device.');
  const file = new File(Paths.cache, output.name);
  file.create({ overwrite: true });
  file.write(output.bytes);
  // Keep the cache file available while the selected destination reads it.
  await Sharing.shareAsync(file.uri, { mimeType: output.name.endsWith('.zip') ? 'application/zip' : 'application/json', dialogTitle: output.name });
}
