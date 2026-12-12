import { utf8Length } from '../encoding';
import { parseJSON } from './json';
import { parseUSFM } from './usfm';
import { parseUSX } from './usx';
import { parseZefania } from './zefania';
import { parseThiagobodrukJSON, parseThiagobodrukXML } from './thiagobodruk';
import { validateBible, validateBibleWithProgress } from '../validation';
function decodeBible(source: string, name: string) {
  source = source.replace(/^\uFEFF/, '').trim();
  if (utf8Length(source) > 64 * 1024 * 1024) throw new Error('Bible files must be smaller than 64 MB.');
  if (source.startsWith('{') || source.startsWith('[')) {
    const json = parseJSON(source);
    return Array.isArray(json) ? parseThiagobodrukJSON(json, name) : json;
  }
  return /<usx[\s>]/i.test(source) ? parseUSX(source, name)
    : /<XMLBIBLE[\s>]/i.test(source) ? parseZefania(source, name)
    : /<bible[\s>]/.test(source) ? parseThiagobodrukXML(source, name)
    : /\\id\s/.test(source) ? parseUSFM(source, name)
    : (() => { throw new Error('Unsupported format. Choose Bible JSON, USFM, USX, Zefania XML or thiagobodruk Bible XML.'); })();
}

export function parseBible(source: string, name = 'Imported Bible') {
  return validateBible(decodeBible(source, name));
}

export function parseBibleWithProgress(source: string, name: string, onProgress: (progress: number) => void) {
  return validateBibleWithProgress(decodeBible(source, name), onProgress);
}
