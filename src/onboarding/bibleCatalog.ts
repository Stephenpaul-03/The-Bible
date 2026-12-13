const revision = '4df01c77a3d91e261db756e9230a77ad0f0bb582';
const source = `https://raw.githubusercontent.com/thiagobodruk/bible/${revision}/json`;
const licenseUrl = 'https://creativecommons.org/licenses/by-sa/4.0/';
export const bundledBibleId = 'eng-web-stable';

export const bibleCatalog = [
  { kind: 'bundled', code: bundledBibleId, language: 'en', languageName: 'English', nativeName: 'ஆங்கிலம் अंग्रेज़ी', name: 'World English Bible', abbreviation: 'WEB' },
  { kind: 'download', code: 'ta_irvtam', language: 'ta', languageName: 'Tamil', nativeName: 'தமிழ் तमिल', name: 'இண்டியன் ரிவைஸ்டு வெர்ஸன்', abbreviation: 'IRVTam',
    publisher: '© 2017, 2019 Bridge Connectivity Solutions', sourceId: 'tam2017' },
  { kind: 'download', code: 'hi_irvhin', language: 'hi', languageName: 'Hindi', nativeName: 'हिन्दी हिंदी இந்தி', name: 'इंडियन रिवाइज्ड वर्जन हिंदी', abbreviation: 'IRVHin',
    publisher: '© 2017, 2018, 2019 Bridge Connectivity Solutions', sourceId: 'hin2017' },
] as const;

export type CatalogBible = typeof bibleCatalog[number];
type DownloadBible = Extract<CatalogBible, { kind: 'download' }>;

export function searchBibleCatalog(query: string) {
  const terms = query.trim().normalize('NFC').toLowerCase().split(/\s+/);
  return bibleCatalog.filter(entry => {
    const keywords = [entry.name, entry.abbreviation, entry.languageName, entry.nativeName, entry.language].join(' ').normalize('NFC').toLowerCase();
    return terms.every(term => keywords.includes(term));
  });
}

export function catalogBibleMetadata(entry: DownloadBible) {
  return {
    name: entry.name,
    abbreviation: entry.abbreviation,
    language: entry.language,
    canon: 'Protestant',
    license: `${entry.publisher}. CC BY-SA 4.0 (${licenseUrl}). Publisher edition: https://ebible.org/bible/details.php?id=${entry.sourceId}. Text imported from the thiagobodruk/bible JSON adaptation (${source}/${entry.code}.json).`,
  };
}

export async function downloadCatalogBible(entry: DownloadBible) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(`${source}/${entry.code}.json`, { signal: controller.signal });
    if (!response.ok) throw new Error('Bible download failed.');
    return await response.text();
  } finally {
    clearTimeout(timeout);
  }
}
