import type { Bible, BookSummary, Chapter, SearchResult, Translation } from '../model';

export const lastBibleError = 'Keep at least one Bible installed. Import another Bible before deleting this one.';

export interface BibleRepository {
  list(): Promise<Translation[]>;
  books(id: string): Promise<BookSummary[]>;
  chapter(id: string, bookId: string, number: number): Promise<Chapter | null>;
  install(bible: Bible, fingerprint: string, progress?: (done: number, total: number) => void): Promise<void>;
  export(id: string): Promise<Bible>;
  update(id: string, metadata: Pick<Bible, 'name' | 'abbreviation' | 'language' | 'canon' | 'versification' | 'license'>): Promise<void>;
  remove(id: string): Promise<void>;
  search(id: string, query: string): Promise<SearchResult[]>;
}
