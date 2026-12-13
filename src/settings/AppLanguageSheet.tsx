import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from 'react-native-paper';
import { DesignText } from '@/components/DesignText';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import { appLanguages, type AppLanguage, type AppLanguagePreference } from '@/src/i18n/language';
import { SettingsModal } from './SettingsModal';

export function AppLanguageSheet({ visible, onDismiss, onHidden, onLanguageChange }: {
  visible: boolean; onDismiss: () => void; onHidden: () => void; onLanguageChange: (language: AppLanguage) => void;
}) {
  const { colors } = useTheme();
  const { preference, language, setLanguage, t } = useAppLanguage();
  const options = [{ code: 'system', label: t('common.system') }, ...appLanguages] as const;
  const select = (code: AppLanguagePreference) => {
    if (preference !== code) {
      const next = setLanguage(code);
      if (next !== language) onLanguageChange(next);
    }
    onDismiss();
  };
  return <SettingsModal title={t('settings.language')} visible={visible} onDismiss={onDismiss} onHidden={onHidden} staggerHeader forceSheet>
    {options.map(({ code, label }, index) => {
      const checked = preference === code;
      return <StaggerItem key={code} index={index + 1}>
        <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked }} aria-checked={checked} onPress={() => select(code)}
          style={({ pressed }) => [styles.option, {
            backgroundColor: checked ? colors.primaryContainer : colors.surface,
            opacity: pressed ? 0.8 : 1,
          }]}>
          <MaterialCommunityIcons name={checked ? 'radiobox-marked' : 'radiobox-blank'} size={22}
            color={checked ? colors.onPrimaryContainer : colors.onSurfaceVariant} />
          <DesignText variant="titleMedium" style={{ flex: 1, color: checked ? colors.onPrimaryContainer : colors.onSurface }}>
            {label}
          </DesignText>
        </Pressable>
      </StaggerItem>;
    })}
  </SettingsModal>;
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 18, gap: 12 },
});
