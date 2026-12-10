import React from 'react';
import { useMotionEnabled } from '@/components/animations/Motion';
import { StartupContext } from './startup';

/** Navigation starts immediately; Home gets its turn after the opening sequence. */
export function StartupGate({ children }: { children: React.ReactNode }) {
  const motion = useMotionEnabled();
  const [finished, setFinished] = React.useState(false);
  React.useEffect(() => {
    const timer = setTimeout(() => setFinished(true), motion ? 800 : 0);
    return () => clearTimeout(timer);
  }, [motion]);
  const context = React.useMemo(() => ({ revealed: true, contentReady: finished || !motion }), [finished, motion]);
  return <StartupContext.Provider value={context}>{children}</StartupContext.Provider>;
}
