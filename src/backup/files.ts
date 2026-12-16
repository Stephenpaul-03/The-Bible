import { File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';
import { StorageAccessFramework, EncodingType } from 'expo-file-system/legacy';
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
  const mimeType = output.name.endsWith('.zip') ? 'application/zip' : 'application/json';
  if (Platform.OS === 'android') {
    const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync();
    if (!permission.granted) return false;
    const file = new File(Paths.cache, output.name);
    file.create({ overwrite: true }); file.write(output.bytes);
    try {
      const uri = await StorageAccessFramework.createFileAsync(permission.directoryUri, output.name, mimeType);
      try { await StorageAccessFramework.writeAsStringAsync(uri, await file.base64(), { encoding: EncodingType.Base64 }); }
      catch (error) { await StorageAccessFramework.deleteAsync(uri).catch(() => {}); throw error; }
      return true;
    } finally { if (file.exists) file.delete(); }
  }
  // Do not load ExpoSharing at startup: Pocket Metro may not include that native module.
  const Sharing = await import('expo-sharing').catch(() => { throw new Error('File sharing is unavailable in this host. Use the standalone Bible app to export backups.'); });
  if (!await Sharing.isAvailableAsync()) throw new Error('File sharing is unavailable on this device.');
  const file = new File(Paths.cache, output.name);
  file.create({ overwrite: true }); file.write(output.bytes);
  // Keep the cache file available while the selected destination reads it.
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: output.name });
  return true;
}
