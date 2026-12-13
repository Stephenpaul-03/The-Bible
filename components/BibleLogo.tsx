import React from 'react';
import { Image } from 'react-native';
import appConfig from '@/app.json';

const logo = require('@/assets/images/bible-logo.png');
export const bibleLogoBackground = appConfig.expo.android.adaptiveIcon.backgroundColor;

export function BibleLogo({ size }: { size: number }) {
  return <Image source={logo} resizeMode="contain" accessible={false}
    style={{ width: size, height: size }} />;
}
