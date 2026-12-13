import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import { repository } from './data/store';
import type { Bible, ImportPreview } from './model';
import { parseBibleWithProgress } from './parsers';
import { scriptureIdentity, validateBible, validateBibleMetadata } from './validation';

async function fingerprint(bible: Bible) {
  return digestStringAsync(CryptoDigestAlgorithm.SHA256, scriptureIdentity(bible));
}

export function readBiblePreview(source: string, fileName: string, onProgress: (progress: number) => void) {
  return parseBibleWithProgress(source, fileName.replace(/\.[^.]+$/, ''), onProgress);
}

export async function finishBiblePreview(result: Awaited<ReturnType<typeof readBiblePreview>>): Promise<ImportPreview> {
  return { ...result, fingerprint: await fingerprint(result.bible) };
}

export async function installBible(bible: Bible, onProgress: (progress: number) => void, knownFingerprint?: string) {
  validateBibleMetadata(bible);
  await repository.install(bible, knownFingerprint ?? await fingerprint(bible), (done, total) => onProgress(done / total));
  return bible.id;
}

export function bundledBible() {
  return validateBible(require('../../assets/bibles/web.json')).bible;
}
