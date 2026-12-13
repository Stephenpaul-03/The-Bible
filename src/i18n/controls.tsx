import React from 'react';
import type { TextInput as NativeTextInput } from 'react-native';
import { Button, Searchbar, TextInput, useTheme, type MD3Theme } from 'react-native-paper';
import { scriptFontStyle } from '@/theme/scriptFonts';
import { useAppLanguage } from './AppLanguageProvider';

export function AppButton({ children, labelStyle, ...props }: React.ComponentProps<typeof Button>) {
  const text = React.Children.toArray(children).filter(part => typeof part === 'string').join('');
  return <Button {...props} labelStyle={[labelStyle, scriptFontStyle(text, true)]}>{children}</Button>;
}

export const AppSearchbar = React.forwardRef<React.ElementRef<typeof Searchbar>, React.ComponentProps<typeof Searchbar>>(
  function AppSearchbar({ inputStyle, placeholder, value, searchAccessibilityLabel, clearAccessibilityLabel, ...props }, ref) {
    const { t } = useAppLanguage();
    return <Searchbar {...props} ref={ref} placeholder={placeholder} value={value}
      searchAccessibilityLabel={searchAccessibilityLabel ?? t('common.search')}
      clearAccessibilityLabel={clearAccessibilityLabel ?? t('common.clearSearch')}
      inputStyle={[inputStyle, scriptFontStyle(value || placeholder || '')]} />;
  },
);

type AppTextInputProps = Omit<React.ComponentProps<typeof TextInput>, 'theme' | 'ref'> & { theme?: Pick<MD3Theme, 'roundness'> };
type TextInputRef = React.ElementRef<typeof TextInput> & NativeTextInput;

export const AppTextInput = React.forwardRef<TextInputRef, AppTextInputProps>(
  function AppTextInput({ label, placeholder, value, contentStyle, theme, ...props }, ref) {
    const { fonts } = useTheme();
    const labelFont = scriptFontStyle(typeof label === 'string' ? label : '');
    const inputFont = scriptFontStyle(value || placeholder || '');
    const inputTheme = labelFont ? {
      ...theme,
      fonts: { bodyLarge: { ...fonts.bodyLarge, ...labelFont } },
    } : theme;
    return <TextInput {...props} ref={ref} label={label} placeholder={placeholder} value={value}
      theme={inputTheme} contentStyle={[contentStyle, inputFont]} />;
  },
);
