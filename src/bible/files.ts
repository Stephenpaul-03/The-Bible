import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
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
export async function exportBibleFile(id: string, source: string) {
  if (!await Sharing.isAvailableAsync()) throw new Error('File sharing is unavailable on this device.');
  const file = new File(Paths.cache, `${id.replace(/[^a-z0-9-]/gi, '_')}.json`);
  file.create({ overwrite: true }); file.write(source);
  try { await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' }); }
  finally { if (file.exists) file.delete(); }
}
