import React from "react";
import { Platform, ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { ModalCloseButton } from "@/components/modal/ModalCloseButton";
import { SettingsSheetHandle } from "@/components/modal/SheetHandle";
import { StaggerItem } from "@/components/animations/StaggerItem";
import { useAppLanguage } from "@/src/i18n/AppLanguageProvider";

export function SettingsModal({ visible, onDismiss, title, children, dismissable = true, zIndex, keyboardAware = false, onHidden, keyboardScroll, keyboardScrollEnabled = true, freezeLayout = false, animateResize = false, staggerHeader = false, headerActions, headerRight, footer, forceSheet, maxHeight = "92%" }: {
  maxHeight?: ViewStyle["maxHeight"];
  visible: boolean;
  onDismiss: () => void;
  title: string;
  children?: React.ReactNode;
  dismissable?: boolean;
  zIndex?: number;
  keyboardAware?: boolean;
  keyboardScroll?: boolean;
  keyboardScrollEnabled?: boolean;
  freezeLayout?: boolean;
  animateResize?: boolean;
  staggerHeader?: boolean;
  headerActions?: React.ReactNode;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  forceSheet?: boolean;
  onHidden?: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useAppLanguage();
  // Keep the scroll component stable when a child editor takes keyboard ownership.
  const scrollWithKeyboard = React.useRef(keyboardScroll ?? keyboardAware).current;
  const ContentScroll = scrollWithKeyboard && Platform.OS !== "web" ? KeyboardAwareScrollView : ScrollView;
  const header = <View style={styles.header}>
    <ModalCloseButton label={t('common.closeTitle', { title })} disabled={!dismissable} onPress={onDismiss} />
    <Text variant="headlineSmall" accessibilityRole="header" style={styles.title}>{title}</Text>
    {headerRight}
  </View>;
  return (
    <AnimatedPaperModal visible={visible} onDismiss={onDismiss} onHidden={onHidden} presentation="sheet" forceSheet={forceSheet} dismissable={dismissable}
      freezeLayout={freezeLayout} animateResize={animateResize} escapeEnabled={dismissable} zIndex={zIndex} keyboardAware={keyboardAware}
      contentContainerStyle={[styles.panel, { backgroundColor: colors.background, maxHeight }]}>
      <SettingsSheetHandle />
      {staggerHeader ? <StaggerItem>{header}</StaggerItem> : header}
      {headerActions ? <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>{headerActions}</View> : null}
      {children ? <ContentScroll {...(scrollWithKeyboard && Platform.OS !== "web" ? { enabled: keyboardAware && keyboardScrollEnabled } : {})} style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
        {children}
      </ContentScroll> : null}
      {footer ? <View style={[styles.footer, { borderTopColor: colors.outlineVariant, backgroundColor: colors.background }]}>{footer}</View> : null}
    </AnimatedPaperModal>
  );
}

const styles = StyleSheet.create({
  panel: { overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 12 },
  title: { flex: 1, fontSize: 24, lineHeight: 32, fontWeight: "800", letterSpacing: -1 },
  scroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, gap: 16 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
});
