import { restoreStudy, validateItem, samePassage, type StudyData, type StudyItem, type StudyLabel } from '../study/model';
import { isLabelColor, isLabelIcon } from '../study/labelAppearance';
import { validateBible } from '../bible/validation';
import type { Bible } from '../bible/model';

export const sections = ['bookmarks', 'highlights', 'notes', 'bibles'] as const;
export type BackupSection = typeof sections[number];
export const studyKinds = { bookmarks: 'bookmark', highlights: 'highlight', notes: 'note' } as const;
export type StudySection = keyof typeof studyKinds;
export type SavedReference = Pick<StudyItem, 'id' | 'reference' | 'bookName' | 'bookOrder' | 'translation' | 'color' | 'collectionIds' | 'tagIds' | 'createdAt' | 'updatedAt'> & { note?: string };
export type Backup = {
  format: 'the-bible-backup'; version: 1; exportedAt: string; sections: BackupSection[];
  bookmarks?: SavedReference[]; highlights?: SavedReference[]; notes?: SavedReference[]; bibles?: Bible[];
  collections?: StudyLabel[]; tags?: StudyLabel[];
};
const fail = (message = 'Invalid Bible backup. No data has been changed.'): never => { throw new Error(message); };
const hasStudy = (selected: readonly BackupSection[]) => selected.some(section => section !== 'bibles');
export function checkSelection(selected: readonly BackupSection[]) {
  if (!selected.length || new Set(selected).size !== selected.length || selected.some(section => !sections.includes(section))) fail('Choose at least one backup section.');
}
export function compactItem(item: StudyItem): SavedReference {
  const { id, reference, bookName, bookOrder, translation, color, collectionIds, tagIds, createdAt, updatedAt } = item;
  return { id, reference: { translationId: reference.translationId, bookId: reference.bookId, chapter: reference.chapter, verse: reference.verse },
    bookName, bookOrder, translation, color, collectionIds: [...collectionIds], tagIds: [...tagIds], createdAt, updatedAt,
    ...(item.kind === 'note' ? { note: item.note } : {}) };
}
export function selectBackup(source: Backup, selected: BackupSection[]): Backup {
  checkSelection(selected);
  if (selected.some(section => !source.sections.includes(section))) fail('That section is not in this backup.');
  const result: Backup = { format: 'the-bible-backup', version: 1, exportedAt: source.exportedAt, sections: [...selected] };
  for (const section of selected) Object.assign(result, { [section]: source[section] });
  if (hasStudy(selected)) { result.collections = source.collections; result.tags = source.tags; }
  return result;
}
export function backupStudy(backup: Backup): StudyData {
  return restoreStudy(JSON.stringify({ version: 1, collections: backup.collections ?? [], tags: backup.tags ?? [],
    items: (Object.keys(studyKinds) as StudySection[]).flatMap(section => (backup[section] ?? []).map(item => ({ ...item, kind: studyKinds[section], text: '', note: item.note ?? '' }))) }));
}
export function validateBackup(raw: unknown): Backup {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail();
  const b = raw as Backup;
  if (b.format !== 'the-bible-backup' || b.version !== 1) fail('Unsupported backup format or version.');
  if (!Array.isArray(b.sections)) fail(); checkSelection(b.sections);
  if (typeof b.exportedAt !== 'string' || !Number.isFinite(Date.parse(b.exportedAt))) fail();
  const result: Backup = { format: b.format, version: 1, exportedAt: b.exportedAt, sections: [...b.sections] };
  for (const section of sections) {
    if (!b.sections.includes(section)) { if (b[section] !== undefined) fail(); continue; }
    const rows = b[section];
    if (!Array.isArray(rows) || rows.length > 100000) fail();
    if (section === 'bibles') {
      result.bibles = (rows as Bible[]).map(row => validateBible(row).bible);
      if (new Set(result.bibles.map(bible => bible.id)).size !== result.bibles.length) fail('Duplicate Bible identifiers in backup.');
    } else {
      result[section] = (rows as SavedReference[]).map(row => {
        if (!row || typeof row !== 'object') fail();
        const item = { ...row, kind: studyKinds[section], text: '', note: row.note ?? '' } as StudyItem;
        if (!validateItem(item) || !/^[0-9]+[a-z]?(?:[-–][0-9]+[a-z]?)?$/i.test(item.reference.verse)
          || item.reference.verse.length > 32 || item.id.length > 200 || item.reference.bookId.length > 200 || item.reference.translationId.length > 200
          || item.bookName.length > 2000 || item.translation.length > 2000 || item.collectionIds.length > 1000 || item.tagIds.length > 1000) fail();
        return compactItem(item);
      });
    }
  }
  if (hasStudy(b.sections)) {
    for (const group of ['collections', 'tags'] as const) {
      if (!Array.isArray(b[group]) || b[group]!.length > 100000) fail('Study backups must include collections and tags.');
      result[group] = b[group]!.map(label => {
        if (!label || typeof label.id !== 'string' || label.id.length > 200 || (label.icon !== undefined && !isLabelIcon(label.icon)) || (label.color !== undefined && !isLabelColor(label.color))) fail();
        return { id: label.id, name: label.name, ...(label.icon !== undefined ? { icon: label.icon } : {}), ...(label.color !== undefined ? { color: label.color } : {}) };
      });
    }
    const study = backupStudy(result);
    for (const item of study.items) for (const [group, field] of [['collections', 'collectionIds'], ['tags', 'tagIds']] as const) {
      if (item[field].some(id => !study[group].some(label => label.id === id))) fail('A saved item references a missing collection or tag.');
    }
  } else if (b.collections !== undefined || b.tags !== undefined) fail();
  return result;
}
/** Combine per-section files before any writes; ambiguous copies are rejected. */
export function combineBackups(inputs: Backup[]): Backup {
  if (!inputs.length) fail('Choose a backup file.');
  const valid = inputs.map(validateBackup), selected = sections.filter(section => valid.some(b => b.sections.includes(section)));
  const merged: Backup = { format: 'the-bible-backup', version: 1, exportedAt: valid[0].exportedAt, sections: selected };
  for (const field of [...selected, ...(hasStudy(selected) ? ['collections', 'tags'] as const : [])]) {
    const rows = new Map<string, unknown>();
    for (const backup of valid) for (const row of backup[field] ?? []) {
      if (rows.has(row.id) && JSON.stringify(rows.get(row.id)) !== JSON.stringify(row)) fail(`Conflicting ${field} in the selected files. Import these files separately.`);
      rows.set(row.id, row);
    }
    Object.assign(merged, { [field]: [...rows.values()] });
  }
  return validateBackup(merged);
}
/** Merge by verse/type, remapping label and item ID collisions without deleting local data. */
export function mergeStudy(current: StudyData, incoming: StudyData, newId: () => string): StudyData {
  const result = restoreStudy(JSON.stringify(current));
  const mappings = { collections: new Map<string, string>(), tags: new Map<string, string>() };
  for (const group of ['collections', 'tags'] as const) for (const label of incoming[group]) {
    const same = result[group].find(existing => existing.id === label.id && existing.name === label.name)
      ?? result[group].find(existing => existing.name.toLocaleLowerCase() === label.name.toLocaleLowerCase());
    const id = same?.id ?? (result[group].some(existing => existing.id === label.id) ? newId() : label.id);
    mappings[group].set(label.id, id);
    if (!same) result[group].push({ ...label, id });
  }
  const key = (item: StudyItem) => JSON.stringify([item.kind, item.reference.translationId, item.reference.bookId, item.reference.chapter, item.reference.verse]);
  const items = new Map(result.items.map(item => [key(item), item]));
  for (const source of incoming.items) {
    const item: StudyItem = { ...source, collectionIds: source.collectionIds.map(id => mappings.collections.get(id)!), tagIds: source.tagIds.map(id => mappings.tags.get(id)!) };
    const existing = items.get(key(item)) ?? [...items.values()].find(existing => existing.kind === item.kind && samePassage(existing.reference, item.reference));
    if (existing) {
      const newer = Date.parse(item.updatedAt) > Date.parse(existing.updatedAt) ? item : existing;
      items.set(key(existing), { ...newer, id: existing.id, text: newer.text || existing.text || item.text,
        collectionIds: [...new Set([...existing.collectionIds, ...item.collectionIds])], tagIds: [...new Set([...existing.tagIds, ...item.tagIds])] });
    } else {
      if ([...items.values()].some(existing => existing.id === item.id)) item.id = newId();
      items.set(key(item), item);
    }
  }
  return restoreStudy(JSON.stringify({ ...result, items: [...items.values()] }));
}
