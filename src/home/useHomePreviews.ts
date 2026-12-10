import React from 'react';
import { readerData } from '../bible/readerData';
import type { Reference } from '../bible/model';
import { loadHomePreviews, previewKey, type HomePreview } from './previews';
export function useHomePreviews(references: Reference[], enabled: boolean, cached: Record<string, HomePreview> = {}) {
  const key = JSON.stringify(references.map(({ translationId, bookId, chapter }) => ({ translationId, bookId, chapter })));
  const targets = React.useMemo<Reference[]>(() => JSON.parse(key), [key]);
  const [attempt, setAttempt] = React.useState(0);
  const [result, setResult] = React.useState<{ key: string; attempt: number; data: Record<string, HomePreview> } | null>(null);
  const seed = React.useMemo(() => targets.every(reference => cached[previewKey(reference)]) ? Object.fromEntries(targets.map(reference => [previewKey(reference), cached[previewKey(reference)]])) : null, [targets, cached]);
  React.useEffect(() => {
    if (!enabled || (seed && attempt === 0)) return;
    let alive = true;
    void loadHomePreviews(targets, readerData).then(data => { if (alive) setResult({ key, attempt, data }); });
    return () => { alive = false; };
  }, [enabled, key, targets, attempt, seed]);
  const data = !enabled ? null : seed && attempt === 0 ? seed : result?.key === key && result.attempt === attempt ? result.data : null;
  return { data, retry: () => setAttempt(value => value + 1), get: (reference: Reference) => data?.[previewKey(reference)] };
}
