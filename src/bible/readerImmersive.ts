import React from 'react';
import { NativeModules, Platform } from 'react-native';
type ImmersiveModule = { setEnabled: (enabled: boolean) => Promise<void> };
const native = NativeModules?.BibleImmersive as ImmersiveModule | undefined;
export function useReaderImmersive(active: boolean, onUnavailable: (reason: 'missing' | 'failed') => void) {
  React.useEffect(() => {
    if (Platform.OS !== 'android' || !active) return;
    if (!native) { onUnavailable('missing'); return; }
    let alive = true;
    void native.setEnabled(true).catch(() => { if (alive) onUnavailable('failed'); });
    return () => { alive = false; void native.setEnabled(false).catch(() => {}); };
  }, [active, onUnavailable]);
}
