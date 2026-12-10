import React from 'react';
import { useMotionEnabled } from '@/components/animations/Motion';
import { StartupContext, type StartupPart } from './startup';
import { useBible } from '../bible/BibleProvider';
import { useStudy } from '../study/StudyProvider';
import { readerData } from '../bible/readerData';
import { homeReading, recentChapters } from './model';
import { loadHomePreviews, previewKey } from './previews';

export function StartupGate({ interfaceReady, children }: { interfaceReady: boolean; children: React.ReactNode }) {
  const motion = useMotionEnabled();
  const bible = useBible(), study = useStudy();
  const [prepared, setPrepared] = React.useState(false);
  const started = React.useRef(false);
  const [parts, setParts] = React.useState<Partial<Record<StartupPart, boolean>>>({});
  const [shellFinished, setShellFinished] = React.useState(false);
  const [revealed, setRevealed] = React.useState(false);
  const markReady = React.useCallback((part: StartupPart) => setParts(current => current[part] ? current : { ...current, [part]: true }), []);
  const contentReady = prepared && !!parts.home && shellFinished;
  const context = React.useMemo(() => ({ revealed, contentReady, markReady }), [revealed, contentReady, markReady]);
  React.useEffect(() => {
    if (!bible.ready || (!study.ready && !study.error) || started.current) return;
    started.current = true;
    const references = recentChapters(bible.personal.history, bible.translations, 3, bible.personal.defaultTranslation);
    const resume = homeReading(bible.personal, bible.translations);
    if (resume && bible.translations.some(item => item.id === resume.translationId)) references.unshift(resume);
    const missing = references.filter(reference => !bible.personal.homePreviews?.[previewKey(reference)]);
    if (!missing.length) { setPrepared(true); return; }
    void loadHomePreviews(missing, readerData).then(previews => {
      bible.cacheHomePreviews(previews);
      setPrepared(true);
    });
  }, [interfaceReady, bible.ready, bible.personal, bible.translations, study.ready, study.error]);
  React.useEffect(() => {
    if (!interfaceReady || !parts.main || !parts.tabs || revealed) return;
    let second = 0;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => setRevealed(true)); });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, [interfaceReady, parts.main, parts.tabs, revealed]);
  React.useEffect(() => {
    if (!revealed) return;
    const timer = setTimeout(() => setShellFinished(true), motion ? 800 : 0);
    return () => clearTimeout(timer);
  }, [revealed, motion]);
  return <StartupContext.Provider value={context}>{children}</StartupContext.Provider>;
}
