import React from 'react';
import { IconButton, useTheme } from 'react-native-paper';

export function ModalCloseButton({ onPress, label = 'Close', disabled = false, square = false }: { onPress: () => void; label?: string; disabled?: boolean; square?: boolean }) {
  const theme = useTheme();
  const iconColor = square ? (theme.dark ? '#FFFFFF' : '#252525') : theme.colors.onSurface;
  const backgroundColor = square ? (theme.dark ? '#383838' : '#E4E4E4') : (theme.dark ? '#343434' : theme.colors.surface);
  return <IconButton icon="close" size={21} accessibilityLabel={label} disabled={disabled} onPress={onPress} iconColor={iconColor} style={[{ margin: 0, borderRadius: 24, backgroundColor }, square && { width: 44, height: 44, borderRadius: 0 }]} />;
}
