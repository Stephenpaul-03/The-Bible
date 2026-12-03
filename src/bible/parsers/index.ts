import { utf8Length } from '../encoding';
import { parseJSON } from './json';
import { parseUSFM } from './usfm';
import { parseUSX } from './usx';
import { parseZefania } from './zefania';
import { validateBible } from '../validation';
export function parseBible(source: string, name = 'Imported Bible') {
  source = source.replace(/^\uFEFF/, '').trim();
  if (utf8Length(source) > 64 * 1024 * 1024) throw new Error('Bible files must be smaller than 64 MB.');
  const parsed = source.startsWith('{') ? parseJSON(source)
    : /<usx[\s>]/i.test(source) ? parseUSX(source, name)
    : /<XMLBIBLE[\s>]/i.test(source) ? parseZefania(source, name)
    : /\\id\s/.test(source) ? parseUSFM(source, name)
    : (() => { throw new Error('Unsupported format. Choose native JSON, USFM, USX or Zefania XML.'); })();
  return validateBible(parsed);
}
