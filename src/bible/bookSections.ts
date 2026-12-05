import type { BookSummary } from './model';
export function bookSections(books: readonly BookSummary[]) { return [...new Set(books.map(book => book.section))]; }
export function filterSectionBooks(books: readonly BookSummary[], section: string | null, query = '') {
  const selected = books.some(book => book.section === section) ? section : books[0]?.section;
  const term = query.trim().toLocaleLowerCase();
  return books.filter(book => book.section === selected && (!term || book.name.toLocaleLowerCase().includes(term) || book.id.toLocaleLowerCase().includes(term)));
}
