import { repository } from './data/store';
import { createReadingCache } from './readingCache';
export const readerData = createReadingCache(repository);
