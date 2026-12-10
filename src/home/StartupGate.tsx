import React from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { useBible } from '../bible/BibleProvider';
import { useStudy } from '../study/StudyProvider';
import { readerData } from '../bible/readerData';
import { homeReading, recentChapters } from './model';

export function StartupGate({ interfaceReady, children }: { interfaceReady: boolean; children: React.ReactNode }) {
  const bible = useBible(), study = useStudy();
  const [prepared, setPrepared] = React.useState(false);
  const started = React.useRef(false);
  React.useEffect(() => {
    if (!interfaceReady || !bible.ready || (!study.ready && !study.error) || started.current) return;
    started.current = true;
    const references = recentChapters(bible.personal.history, bible.translations, 3, bible.personal.defaultTranslation);
    const resume = homeReading(bible.personal, bible.translations);
    if (resume && bible.translations.some(item => item.id === resume.translationId)) references.unshift(resume);
    // Failed previews retain their normal retry UI; they must not trap the splash.
    void Promise.allSettled([
      ...(bible.personal.defaultTranslation ? [readerData.books(bible.personal.defaultTranslation)] : []),
      ...references.flatMap(reference => [readerData.books(reference.translationId), readerData.chapter(reference)]),
    ]).then(() => setPrepared(true));
  }, [interfaceReady, bible.ready, bible.personal, bible.translations, study.ready, study.error]);
  React.useEffect(() => {
    if (!prepared) return;
    const frame = requestAnimationFrame(() => { void SplashScreen.hideAsync().catch(() => {}); });
    return () => cancelAnimationFrame(frame);
  }, [prepared]);
  return prepared ? <>{children}</> : null;
}
