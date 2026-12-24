import React from 'react';
import { useBible } from '../bible/BibleProvider';
import { readerData } from '../bible/readerData';
import { resolveStudyPassage, type StudyPassage } from './passage';
import type { StudyItem } from './model';
export function useStudyPassage(source: StudyItem) {
  const { personal, translations } = useBible();
  const targetId = personal.defaultTranslation;
  const target = translations.find(bible => bible.id === targetId);
  const [resolved, setResolved] = React.useState<{ source: StudyItem; target: typeof target; passage: StudyPassage } | null>(null);
  React.useEffect(() => {
    let alive = true;
    void resolveStudyPassage(source, target, { books: readerData.books, chapter: (id, bookId, chapter) => readerData.chapter({ translationId: id, bookId, chapter }) }).then(passage => {
      if (alive) setResolved({ source, target, passage });
    });
    return () => { alive = false; };
  }, [source, target]);
  const current = resolved?.source === source && resolved.target === target ? resolved.passage : null;
  return { loading: !current, passage: current, targetId,
    displayed: current?.item ?? { ...source, text: '', translation: target?.abbreviation ?? source.translation } };
}
