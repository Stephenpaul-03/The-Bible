import React from 'react';
import lottie from 'lottie-web';
import { useMotionEnabled } from '@/components/animations/Motion';
import { informationAnimations, type InformationAnimation as AnimationName } from './informationAnimations';

export function InformationAnimation({ name }: { name: AnimationName }) {
  const container = React.useRef<HTMLDivElement>(null);
  const motion = useMotionEnabled();
  React.useEffect(() => {
    if (!container.current) return;
    const animation = lottie.loadAnimation({ container: container.current, renderer: 'svg', loop: motion, autoplay: motion, animationData: JSON.parse(JSON.stringify(informationAnimations[name])) });
    if (!motion) animation.goToAndStop(45, true);
    return () => animation.destroy();
  }, [name, motion]);
  return <div aria-hidden="true" ref={container} style={{ width: 160, height: 160, alignSelf: 'center' }} />;
}
