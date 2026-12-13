import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { Platform, Pressable, View } from 'react-native';
import { SegmentedButtons, Switch, Text as PaperText, useTheme } from 'react-native-paper';
import { DesignText as Text } from '@/components/DesignText';
import { scriptFontStyle } from '@/theme/scriptFonts';
import { InlineSlider } from '@/components/InlineSlider';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { readerFonts } from './readerFonts';
import { NumberStepper } from '@/components/NumberStepper';
import { SheetCard } from '@/components/SheetCard';
import { SettingsModal } from '../settings/SettingsModal';
import { useBible } from './BibleProvider';
export function ReaderAppearance({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const { t } = useAppLanguage();
  const [keepContent, setKeepContent] = React.useState(false);
  React.useEffect(() => { if (visible) setKeepContent(true); }, [visible]);
  return <SettingsModal title={t('settings.reader')} visible={visible} onDismiss={onDismiss} onHidden={() => setKeepContent(false)}>
    {visible || keepContent ? <ReaderControls /> : null}
  </SettingsModal>;
}
function ReaderControls() {
  const { t } = useAppLanguage();
  const baseTheme = useTheme();
  const theme = { ...baseTheme, colors: { ...baseTheme.colors, secondaryContainer: baseTheme.colors.primary, onSecondaryContainer: baseTheme.colors.onPrimary } };
  const { personal: { preferences: p }, preferences: update } = useBible();
  const card = { marginHorizontal: 0, marginBottom: 0, padding: 16, gap: 16 };
  return <>
    <SheetCard animate={false} sectionLabel={t('settings.appearance')} theme={theme} style={card}>
      <Text>{t('reader.theme')}</Text>
      <SegmentedButtons theme={theme} value={p.theme} onValueChange={theme => update({ theme: theme as typeof p.theme })} buttons={[
        { value: 'light', label: t('appearance.light'), labelStyle: scriptFontStyle(t('appearance.light')), icon: 'weather-sunny' }, { value: 'dark', label: t('appearance.dark'), labelStyle: scriptFontStyle(t('appearance.dark')), icon: 'weather-night' }, { value: 'amoled', label: 'AMOLED', icon: 'circle' },
      ]} />
    </SheetCard>
    <SheetCard animate={false} sectionLabel={t('reader.typography')} theme={theme} style={card}>
      <Text>{t('reader.font')}</Text>
      <EqualColumnGrid items={readerFonts} columns={2} gap={8} keyExtractor={font => font.id} renderItem={font => <Pressable accessibilityRole="radio" accessibilityLabel={font.label} accessibilityState={{ checked: p.font === font.id }} onPress={() => update({ font: font.id })} style={{ padding: 14, minHeight: 50, borderRadius: 18, borderWidth: 1, borderColor: p.font === font.id ? theme.colors.primary : theme.colors.outlineVariant, backgroundColor: p.font === font.id ? theme.colors.primary : theme.colors.surface }}><PaperText style={{ fontFamily: font.family, color: p.font === font.id ? theme.colors.onPrimary : theme.colors.onSurface }}>{font.label}</PaperText></Pressable>} />
      <NumberStepper label={t('reader.fontSize')} value={p.size} min={14} max={36} onChange={size => update({ size })} />
      <NumberStepper label={t('reader.lineSpacing')} value={p.lineSpacing} min={1.2} max={2.2} step={0.1} onChange={lineSpacing => update({ lineSpacing })} />
    </SheetCard>
    <SheetCard animate={false} sectionLabel={t('reader.layout')} theme={theme} style={card}>
      <SegmentedButtons theme={theme} value={p.layout} onValueChange={layout => update({ layout: layout as typeof p.layout })} buttons={[{ value: 'paragraph', label: t('reader.paragraph'), labelStyle: scriptFontStyle(t('reader.paragraph')) }, { value: 'verse', label: t('reader.verseByVerse'), labelStyle: scriptFontStyle(t('reader.verseByVerse')) }]} />
      <NumberStepper label={t('reader.paragraphSpacing')} value={p.paragraphSpacing} min={0} max={40} step={2} onChange={paragraphSpacing => update({ paragraphSpacing })} />
      <Toggle label={t('reader.verseNumbers')} value={p.verseNumbers} onChange={verseNumbers => update({ verseNumbers })} />
    </SheetCard>
    {Platform.OS !== 'web' ? <SheetCard animate={false} sectionLabel={t('reader.display')} theme={theme} style={card}>
      <Toggle label={t('reader.keepAwake')} value={p.keepAwake} onChange={keepAwake => update({ keepAwake })} />
      <Toggle label={t('reader.deviceBrightness')} value={p.brightness === null} onChange={useDevice => update({ brightness: useDevice ? null : 0.5 })} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text>{t('reader.brightness')}</Text><InlineSlider label={t('reader.brightnessControl')} value={p.brightness ?? 0.5} min={0.05} max={1} disabled={p.brightness === null} onChange={brightness => update({ brightness })} /><Text>{p.brightness === null ? t('reader.auto') : `${Math.round(p.brightness * 100)}%`}</Text></View>
    </SheetCard> : null}
  </>;
}
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={{ flex: 1 }}>{label}</Text><Switch accessibilityLabel={label} value={value} onValueChange={onChange} /></View>;
}
