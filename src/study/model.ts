import { isLabelIcon, isLabelColor, labelIcon, labelColor, type LabelAppearance } from './labelAppearance';
import type { Reference } from '../bible/model';
export type StudyKind = 'bookmark' | 'highlight' | 'note';
export type LabelKind = 'collections' | 'tags';
export type StudyLabel = { id: string; name: string } & LabelAppearance;
export const highlightColors = ['#E9BD58', '#84BFA1', '#82AED6', '#B49ACD', '#DC9EAA'] as const;
export type StudyItem = {
  id: string; kind: StudyKind; reference: Reference & { verse: string }; bookName: string; bookOrder: number;
  translation: string; text: string; note: string; color: string;
  collectionIds: string[]; tagIds: string[]; createdAt: string; updatedAt: string;
};
export type StudyDraft = Omit<StudyItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string };
export type StudyData = { version: 1; items: StudyItem[]; collections: StudyLabel[]; tags: StudyLabel[] };
export const emptyStudy: StudyData = { version: 1, items: [], collections: [], tags: [] };
export type StudyAction =
  | { type: 'save'; draft: StudyDraft; id: string; now: string }
  | { type: 'delete'; id: string }
  | { type: 'label'; group: LabelKind; id: string; name: string; appearance?: LabelAppearance }
  | { type: 'deleteLabel'; group: LabelKind; id: string };
const string = (x: unknown): x is string => typeof x === 'string';
const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every(string);
export function samePassage(a: Reference, b: Reference) {
  return a.bookId === b.bookId && a.chapter === b.chapter && a.verse === b.verse;
}
export function sameVerse(a: Reference, b: Reference) {
  return a.translationId === b.translationId && a.bookId === b.bookId && a.chapter === b.chapter && a.verse === b.verse;
}
export function validateItem(value: unknown): value is StudyItem {
  if (!value || typeof value !== 'object') return false;
  const v = value as StudyItem, r = v.reference;
  return !!r && string(r.translationId) && !!r.translationId && string(r.bookId) && !!r.bookId && Number.isSafeInteger(r.chapter) && r.chapter > 0 && string(r.verse) && !!r.verse
    && string(v.id) && !!v.id && ['bookmark', 'highlight', 'note'].includes(v.kind) && string(v.bookName) && string(v.translation) && string(v.text)
    && string(v.note) && v.note.length <= 10000 && (v.kind !== 'note' || !!v.note.trim()) && highlightColors.includes(v.color as typeof highlightColors[number])
    && Number.isSafeInteger(v.bookOrder) && v.bookOrder >= 0 && strings(v.collectionIds) && strings(v.tagIds)
    && string(v.createdAt) && Number.isFinite(Date.parse(v.createdAt)) && string(v.updatedAt) && Number.isFinite(Date.parse(v.updatedAt));
}
export function restoreStudy(source: string | null): StudyData {
  if (source === null) return { version: 1, items: [], collections: [], tags: [] };
  const data = JSON.parse(source) as StudyData;
  if (!data || data.version !== 1 || !Array.isArray(data.items) || !data.items.every(validateItem)) throw new Error('Saved Study data could not be read. It has not been overwritten.');
  for (const group of ['collections', 'tags'] as const) {
    if (!Array.isArray(data[group]) || !data[group].every(l => l && string(l.id) && !!l.id && string(l.name) && !!l.name.trim() && l.name.length <= 60)
      || new Set(data[group].map(l => l.id)).size !== data[group].length) throw new Error('Saved Study labels could not be read.');
    data[group] = data[group].map(label => ({ ...label, ...(label.icon !== undefined ? { icon: labelIcon(label, group) } : {}), ...(label.color !== undefined ? { color: labelColor(label) } : {}) }));
  }
  if (new Set(data.items.map(i => i.id)).size !== data.items.length) throw new Error('Saved Study items contain duplicate identifiers.');
  return data;
}
export function applyStudy(data: StudyData, action: StudyAction): StudyData {
  if (action.type === 'delete') return { ...data, items: data.items.filter(i => i.id !== action.id) };
  if (action.type === 'label') {
    const name = action.name.trim();
    if (!name || name.length > 60) throw new Error('Use a name between 1 and 60 characters.');
    if (data[action.group].some(l => l.id !== action.id && l.name.toLocaleLowerCase() === name.toLocaleLowerCase())) throw new Error('That name is already in use.');
    const previous = data[action.group].find(label => label.id === action.id);
    if (action.appearance?.icon !== undefined && !isLabelIcon(action.appearance.icon)) throw new Error('Choose a valid icon.');
    if (action.appearance?.color !== undefined && !isLabelColor(action.appearance.color)) throw new Error('Choose a valid colour.');
    const label: StudyLabel = { ...previous, id: action.id, name, ...action.appearance };
    return { ...data, [action.group]: [...data[action.group].filter(l => l.id !== action.id), label] };
  }
  if (action.type === 'deleteLabel') {
    const field = action.group === 'collections' ? 'collectionIds' : 'tagIds';
    return { ...data, [action.group]: data[action.group].filter(l => l.id !== action.id), items: data.items.map(i => ({ ...i, [field]: i[field].filter(id => id !== action.id) })) };
  }
  const existing = action.draft.id ? data.items.find(i => i.id === action.draft.id && i.kind === action.draft.kind && samePassage(i.reference, action.draft.reference))
    : data.items.find(i => i.kind === action.draft.kind && samePassage(i.reference, action.draft.reference));
  if (action.draft.id && action.draft.id !== existing?.id) throw new Error('This saved item has changed or was deleted. Reopen it from Study.');
  const item: StudyItem = { ...action.draft, id: existing?.id ?? action.id, note: action.draft.note.trim(),
    collectionIds: [...new Set(action.draft.collectionIds)].filter(id => data.collections.some(l => l.id === id)),
    tagIds: [...new Set(action.draft.tagIds)].filter(id => data.tags.some(l => l.id === id)), createdAt: existing?.createdAt ?? action.now, updatedAt: action.now };
  if (!validateItem(item)) throw new Error('Check the verse, note and highlight details before saving.');
  return { ...data, items: [...data.items.filter(i => i.id !== item.id), item] };
}
export type StudySort = 'newest' | 'oldest' | 'biblical';
export function selectStudy(data: StudyData, kind: StudyKind, query: string, sort: StudySort, collection?: string | null, tag?: string | null, translation?: string | null, book?: string | null, color?: string | null) {
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return data.items.filter(i => i.kind === kind && (!collection || i.collectionIds.includes(collection)) && (!tag || i.tagIds.includes(tag)) && (!translation || i.reference.translationId === translation) && (!book || i.reference.bookId === book) && (!color || kind !== 'highlight' || i.color === color)).filter(i => {
    const labels = [...data.collections.filter(l => i.collectionIds.includes(l.id)), ...data.tags.filter(l => i.tagIds.includes(l.id))].map(l => l.name);
    const haystack = `${i.bookName} ${i.reference.chapter}:${i.reference.verse} ${i.translation} ${i.text} ${i.note} ${labels.join(' ')}`.toLocaleLowerCase();
    return terms.every(t => haystack.includes(t));
  }).sort((a, b) => sort === 'biblical' ? a.bookOrder - b.bookOrder || a.reference.chapter - b.reference.chapter || a.reference.verse.localeCompare(b.reference.verse, undefined, { numeric: true }) || a.id.localeCompare(b.id)
    : (sort === 'newest' ? -1 : 1) * a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}
export function studyReference(item: Pick<StudyItem, 'bookName' | 'reference'>) { return `${item.bookName} ${item.reference.chapter}:${item.reference.verse}`; }

export function filterStudyLabels(data: Pick<StudyData, 'collections' | 'tags'>, query: string) {
  const term = query.trim().toLocaleLowerCase();
  return { collections: data.collections.filter(label => label.name.toLocaleLowerCase().includes(term)), tags: data.tags.filter(label => label.name.toLocaleLowerCase().includes(term)) };
}
