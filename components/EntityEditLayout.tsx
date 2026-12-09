import React from 'react';
import { ScrollView, View } from 'react-native';
import { Button, TextInput, useTheme } from 'react-native-paper';
import { DesignText } from './DesignText';
import { AnimatedPaperModal } from './modal/modal';
import { ModalCloseButton } from './modal/ModalCloseButton';
import { SettingsSheetHandle } from './modal/SheetHandle';
/** Presentation only: callers own validation, values, saving and entity appearance. */
export function EntityEditLayout({ visible, title, name, onNameChange, onSave, onDismiss, canSave, children, headerActions, description, busy = false, saveLabel = 'Save', nameLabel = 'Name', inputRef, onShown, onHidden, dismissable = true }: {
  visible: boolean; title: string; name: string; onNameChange: (name: string) => void; onSave: () => void; onDismiss: () => void; canSave: boolean;
  children?: React.ReactNode; headerActions?: React.ReactNode; description?: React.ReactNode; busy?: boolean; saveLabel?: string; nameLabel?: string;
  inputRef?: React.Ref<React.ElementRef<typeof TextInput>>; onShown?: () => void; onHidden?: () => void; dismissable?: boolean;
}) {
  const theme = useTheme();
  return <AnimatedPaperModal visible={visible} onDismiss={onDismiss} onShown={onShown} onHidden={onHidden} presentation="sheet" forceSheet keyboardAware zIndex={1600} dismissable={dismissable && !busy} animationDuration={180} dismissDuration={160}
    contentContainerStyle={{ backgroundColor: theme.colors.background, borderTopLeftRadius: 32, borderTopRightRadius: 32, maxHeight: '90%' }}>
    <SettingsSheetHandle />
    <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 24, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><ModalCloseButton label={`Close ${title}`} disabled={busy || !dismissable} onPress={onDismiss} /><DesignText variant="headlineSmall" accessibilityRole="header" style={{ flex: 1 }}>{title}</DesignText>{headerActions}</View>
      {description}
      <TextInput ref={(node: React.ElementRef<typeof TextInput> | null) => { if (typeof inputRef === 'function') inputRef(node); else if (inputRef) inputRef.current = node; }} label={nameLabel} placeholder={nameLabel} mode="outlined" value={name} onChangeText={onNameChange} disabled={busy} maxLength={60} autoCapitalize="sentences" returnKeyType="done" onSubmitEditing={() => { if (canSave && !busy) onSave(); }} theme={{ roundness: 18 }} />
      {children}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}><Button disabled={busy} onPress={onDismiss}>Cancel</Button><Button mode="contained" loading={busy} disabled={!canSave || busy} onPress={onSave}>{saveLabel}</Button></View>
    </ScrollView>
  </AnimatedPaperModal>;
}
