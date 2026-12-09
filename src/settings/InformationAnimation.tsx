import React from 'react';
import { UIManager, View } from 'react-native';
import { Icon } from 'react-native-paper';
import type LottieView from 'lottie-react-native';
import { useMotionEnabled } from '@/components/animations/Motion';
import { informationAnimations, type InformationAnimation as AnimationName } from './informationAnimations';

// Existing Pocket Metro hosts can render settings before their next native rebuild.
const NativeLottie: typeof LottieView | null = UIManager.getViewManagerConfig('LottieAnimationView')
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- Older hosts must not load the native component.
  ? require('lottie-react-native').default : null;
const fallbackIcons = { about: 'information-outline', app: 'book-open-page-variant', developer: 'code-tags', privacy: 'shield-check-outline', licenses: 'certificate-outline', support: 'heart-outline', issue: 'bug-outline', feature: 'lightbulb-outline' };
export function InformationAnimation({ name }: { name: AnimationName }) {
  const motion = useMotionEnabled();
  return <View accessible={false} style={{ height: 160, alignItems: 'center', justifyContent: 'center' }}>
    {NativeLottie ? <NativeLottie key={`${name}:${motion}`} source={informationAnimations[name]} autoPlay={motion} loop={motion} progress={motion ? undefined : 0.5} style={{ width: 160, height: 160 }} /> : <Icon source={fallbackIcons[name]} size={80} />}
  </View>;
}
