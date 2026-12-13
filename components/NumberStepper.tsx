import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { View } from 'react-native';
import { IconButton, useTheme } from 'react-native-paper';
import { DesignText as Text } from '@/components/DesignText';
export function NumberStepper({ label, value, min, max, step = 1, onChange, disabled = false, suffix = '' }: { label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; disabled?: boolean; suffix?: string }) {
  const { colors } = useTheme();
  const { t } = useAppLanguage();
  const change = (direction: number) => onChange(Math.max(min, Math.min(max, Number((value + direction * step).toFixed(2)))));
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
    <Text style={{ flex: 1, minWidth: 100 }}>{label}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 24, borderWidth: 1, borderColor: colors.outlineVariant, opacity: disabled ? 0.45 : 1 }}>
      <IconButton icon="minus" accessibilityLabel={t('common.decrease', { label })} disabled={disabled || value <= min} onPress={() => change(-1)} style={{ margin: 0 }} />
      <Text accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value, text: `${value}${suffix}` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => { if (!disabled) change(e.nativeEvent.actionName === 'increment' ? 1 : -1); }} style={{ minWidth: 44, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{Number(value.toFixed(2))}{suffix}</Text>
      <IconButton icon="plus" accessibilityLabel={t('common.increase', { label })} disabled={disabled || value >= max} onPress={() => change(1)} style={{ margin: 0 }} />
    </View>
  </View>;
}
