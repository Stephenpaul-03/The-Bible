import { File } from 'expo-file-system';
export type BibleFileInfo = { name: string; size: number };
export async function pickBibleFile(onSelected?: (info: BibleFileInfo) => void) {
  const DocumentPicker = await import('expo-document-picker').catch(() => { throw new Error('File import needs the new Bible APK. Install it once, then continue using Pocket Metro for JavaScript updates.'); });
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if ((asset.size ?? 0) > 64 * 1024 * 1024) throw new Error('Bible files must be smaller than 64 MB.');
  const file = new File(asset.uri);
  try {
    const size = asset.size ?? file.size;
    onSelected?.({ name: asset.name, size });
    await new Promise(resolve => setTimeout(resolve, 32));
    return { name: asset.name, size, text: await file.text() };
  }
  finally { if (file.exists) file.delete(); }
}
