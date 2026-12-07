import React from 'react';
import { View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DesignText } from '@/components/DesignText';
export function SettingsPageHeader({ title, onBack, disabled, right }: { title: string; onBack: () => void; disabled?: boolean; right?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={{ paddingLeft: 16 + insets.left, paddingRight: 16 + insets.right, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <IconButton icon="arrow-left" accessibilityLabel="Go back" disabled={disabled} onPress={onBack} style={{ margin: 0 }} />
    <DesignText accessibilityRole="header" variant="headlineSmall" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ flex: 1, fontFamily: 'Figtree-800' }}>{title}</DesignText>{right}
  </View>;
}
