import React from 'react';
import { readerData } from '../bible/readerData';
import type { Reference } from '../bible/model';
import { loadHomePreviews, previewKey, type HomePreview } from './previews';
export function useHomePreviews(references: Reference[], enabled: boolean) {
  const key = JSON.stringify(references.map(({ translationId, bookId, chapter }) => ({ translationId, bookId, chapter })));
  const targets = React.useMemo<Reference[]>(() => JSON.parse(key), [key]);
  const [attempt, setAttempt] = React.useState(0);
  const [result, setResult] = React.useState<{ key: string; attempt: number; data: Record<string, HomePreview> } | null>(null);
  React.useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void loadHomePreviews(targets, readerData).then(data => { if (alive) setResult({ key, attempt, data }); });
    return () => { alive = false; };
  }, [enabled, key, targets, attempt]);
  const data = enabled && result?.key === key && result.attempt === attempt ? result.data : null;
  return { data, retry: () => setAttempt(value => value + 1), get: (reference: Reference) => data?.[previewKey(reference)] };
}
