import React from 'react';
import { Platform } from 'react-native';
import * as Brightness from 'expo-brightness';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
export function useReaderDevice(awake: boolean, brightness: number | null, onError: (message: string) => void) {
  React.useEffect(() => {
    if (Platform.OS === 'web' || !awake) return;
    let active = true;
    void activateKeepAwakeAsync('bible-reader').then(() => { if (!active) void deactivateKeepAwake('bible-reader'); }).catch(() => onError('Could not keep the screen awake.'));
    return () => { active = false; void deactivateKeepAwake('bible-reader').catch(() => {}); };
  }, [awake, onError]);
  const queue = React.useRef(Promise.resolve());
  const original = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (Platform.OS === 'web') return;
    queue.current = queue.current.then(async () => {
      if (brightness === null) {
        if (original.current !== null) { await Brightness.setBrightnessAsync(original.current); original.current = null; }
      } else {
        if (original.current === null) original.current = await Brightness.getBrightnessAsync();
        await Brightness.setBrightnessAsync(brightness);
      }
    }).catch(() => onError('Reader brightness is unavailable on this device.'));
  }, [brightness, onError]);
  React.useEffect(() => () => {
    queue.current = queue.current.then(async () => {
      if (original.current !== null) { await Brightness.setBrightnessAsync(original.current); original.current = null; }
    }).catch(() => {});
  }, []);
}
