import type { AnimationObject } from 'lottie-react-native';

// Add replacement local Lottie assets here. About itself intentionally has no illustration.
export const informationAnimations: Partial<Record<InformationAnimation, AnimationObject>> = {};
export type InformationAnimation = 'app' | 'developer' | 'privacy' | 'licenses' | 'support' | 'issue' | 'feature';
