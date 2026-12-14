import React from 'react';
import { IconButton, useTheme } from 'react-native-paper';

export function ModalCloseButton({ onPress, label = 'Close', disabled = false }: { onPress: () => void; label?: string; disabled?: boolean }) {
  const theme = useTheme();
  return <IconButton icon="close" size={21} accessibilityLabel={label} disabled={disabled} onPress={onPress} iconColor={theme.colors.onSurface} style={{ margin: 0, borderRadius: 24, backgroundColor: theme.dark ? '#343434' : theme.colors.surface }} />;
}
