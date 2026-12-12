import React from 'react';
import { UIManager, View } from 'react-native';
import type LottieView from 'lottie-react-native';
import { useMotionEnabled } from '@/components/animations/Motion';
import { informationAnimations, type InformationAnimation as AnimationName } from './informationAnimations';

// Existing Pocket Metro hosts can render settings before their next native rebuild.
const NativeLottie: typeof LottieView | null = UIManager.getViewManagerConfig('LottieAnimationView')
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- Older hosts must not load the native component.
  ? require('lottie-react-native').default : null;
export function InformationAnimation({ name }: { name: AnimationName }) {
  const motion = useMotionEnabled();
  const source = informationAnimations[name];
  if (!source || !NativeLottie) return null;
  return <View accessible={false} style={{ height: 160, alignItems: 'center', justifyContent: 'center' }}><NativeLottie key={`${name}:${motion}`} source={source} autoPlay={motion} loop={motion} progress={motion ? undefined : 0.5} style={{ width: 160, height: 160 }} /></View>;
}
