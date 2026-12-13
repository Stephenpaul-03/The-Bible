import React from "react";
import { Animated as NativeAnimated, BackHandler, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import { Icon, IconButton, Portal, useTheme, type MD3Theme } from "react-native-paper";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DesignText as Text } from "@/components/DesignText";
import { useMotionEnabled } from "@/components/animations/Motion";
import { menuExitDuration, menuExitWindow } from "./menuMotion";
import { dismissOtherMenus, pointInMenu, registerOpenMenu, type MenuBounds } from "./menuDismissal";
import { useEscapeToClose } from "@/hooks/use-escape-to-close";

type IconSource = React.ComponentProps<typeof IconButton>["icon"];

export type MenuAction = {
  key: string;
  label: string;
  icon?: IconSource;
  disabled?: boolean;
  onPress: () => void;
};

const optionGap = 6;
const optionStagger = 40;
const anchorGap = 8;
const screenGutter = 12;

type AnchorLayout = { x: number; y: number; width: number; height: number; availableWidth: number; availableHeight: number };

export function OverflowMenu({ actions, label = "More actions", icon = "dots-vertical", externalAnchor, onDismiss, align = "anchor", horizontalGutter = screenGutter, itemBorderWidth, exitDirection = "left", menuWidth = 224, blockOutsidePress = false, dismissLabel = "Dismiss verse actions", theme: suppliedTheme }: {
  actions: readonly MenuAction[];
  label?: string;
  icon?: IconSource;
  externalAnchor?: { x: number; y: number } | null;
  onDismiss?: () => void;
  align?: "anchor" | "left";
  horizontalGutter?: number;
  itemBorderWidth?: number;
  exitDirection?: "left" | "right";
  menuWidth?: number;
  blockOutsidePress?: boolean;
  dismissLabel?: string;
  theme?: MD3Theme;
}) {
  const inheritedTheme = useTheme();
  const menuTheme = suppliedTheme ?? inheritedTheme;
  const { colors } = menuTheme;
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const motion = useMotionEnabled();
  const [open, setOpen] = React.useState(false);
  const [exiting, setExiting] = React.useState(false);
  const [anchor, setAnchor] = React.useState<AnchorLayout | null>(null);
  const trigger = React.useRef<View>(null);
  const frame = React.useRef<View>(null);
  const owner = React.useRef({});
  const menuBounds = React.useRef<MenuBounds | null>(null);
  const triggerBounds = React.useRef<MenuBounds | null>(null);
  const frameOrigin = React.useRef({ x: 0, y: 0 });
  const pendingAction = React.useRef<(() => void) | undefined>(undefined);
  const restoreFocus = React.useRef(true);
  const firstOption = React.useRef<View>(null);
  const firstEnabled = actions.findIndex(action => !action.disabled);
  const optionHeight = Math.max(48, Math.ceil(20 * fontScale + 20));

  const exit = React.useRef(new NativeAnimated.Value(0)).current;
  const closing = React.useRef(false);
  const rendered = React.useRef(false);
  const dismiss = React.useRef(onDismiss); dismiss.current = onDismiss;
  const show = React.useCallback(() => {
    dismissOtherMenus(owner.current);
    closing.current = false; rendered.current = true; restoreFocus.current = true; pendingAction.current = undefined;
    exit.stopAnimation(); exit.setValue(0); setExiting(false); setOpen(true);
  }, [exit]);
  const close = React.useCallback((after?: () => void) => {
    if (!rendered.current || closing.current) return;
    closing.current = true; setExiting(true); pendingAction.current = after;
    dismiss.current?.();
    NativeAnimated.timing(exit, { toValue: 1, duration: motion ? menuExitDuration(actions.length) : 0, useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return;
      rendered.current = false; closing.current = false;
      setOpen(false); setAnchor(null);
      if (Platform.OS === 'web' && restoreFocus.current) trigger.current?.focus();
      const action = pendingAction.current; pendingAction.current = undefined;
      action?.();
    });
  }, [exit, motion, actions.length]);
  React.useEffect(() => {
    if (!open) return;
    return registerOpenMenu({
      owner: owner.current,
      contains: point => blockOutsidePress || pointInMenu(point, menuBounds.current) || pointInMenu(point, triggerBounds.current),
      dismiss: () => { restoreFocus.current = false; close(); },
    });
  }, [open, close, blockOutsidePress]);
  const dismissMenu = React.useCallback(() => close(), [close]);
  React.useEffect(() => {
    if (externalAnchor === undefined) return;
    if (externalAnchor) show(); else close();
  }, [externalAnchor, show, close]);
  React.useEffect(() => () => { pendingAction.current = undefined; exit.stopAnimation(); }, [exit]);
  useEscapeToClose(open, dismissMenu);
  React.useEffect(() => {
    if (!open) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => { close(); return true; });
    return () => subscription.remove();
  }, [close, open]);
  React.useEffect(() => {
    if (open && anchor && Platform.OS === "web") firstOption.current?.focus();
  }, [anchor, open]);

  function measureAnchor({ nativeEvent: { layout } }: LayoutChangeEvent) {
    const currentFrame = frame.current;
    currentFrame?.measureInWindow((left, top) => {
      frameOrigin.current = { x: left, y: top };
      if (externalAnchor) {
        setAnchor({ x: externalAnchor.x - left, y: externalAnchor.y - top, width: 0, height: 0, availableWidth: layout.width, availableHeight: layout.height });
        return;
      }
      trigger.current?.measureInWindow((x, y, width, height) => {
        if (currentFrame !== frame.current) return;
        triggerBounds.current = { x, y, width, height };
        setAnchor({ x: x - left, y: y - top, width, height, availableWidth: layout.width, availableHeight: layout.height });
      });
    });
  }

  function renderOptions() {
    if (!anchor || actions.length === 0) return null;

    const desiredHeight = actions.length * optionHeight + (actions.length - 1) * optionGap;
    const below = anchor.availableHeight - anchor.y - anchor.height - anchorGap;
    const above = anchor.y - anchorGap;
    const opensAbove = below < desiredHeight && above > below;
    const height = Math.min(desiredHeight, opensAbove ? above : below);
    if (height <= 0) return null;

    const width = Math.min(menuWidth, anchor.availableWidth);
    const left = align === "left" ? 0 : Math.max(0, Math.min(anchor.x + anchor.width - width, anchor.availableWidth - width));
    const top = opensAbove ? anchor.y - anchorGap - height : anchor.y + anchor.height + anchorGap;
    menuBounds.current = { x: frameOrigin.current.x + left, y: frameOrigin.current.y + top, width, height };
    const entrance = opensAbove ? FadeInDown : FadeInUp;
    // For an upward menu, start with the last option visible beside the trigger.
    const nearestIndex = opensAbove ? Math.ceil(height / (optionHeight + optionGap)) - 1 : 0;

    return (
      <View accessibilityRole="menu" style={[styles.menu, { left, top, width }]}>
        <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: height }} contentContainerStyle={styles.options}>
          {actions.map((action, index) => {
            const window = menuExitWindow(index, nearestIndex, actions.length);
            const phase = exit.interpolate({ inputRange: [window.start, window.end], outputRange: [0, 1], extrapolate: 'clamp' });
            return <NativeAnimated.View key={action.key} style={{ opacity: NativeAnimated.subtract(1, phase), transform: [{ translateX: NativeAnimated.multiply(phase, exitDirection === "right" ? 12 : -12) }] }}>
            <Animated.View key={action.key}
              entering={motion ? entrance.duration(180).delay(Math.min(Math.abs(index - nearestIndex), 6) * optionStagger) : undefined}>
              <Pressable ref={index === firstEnabled ? firstOption : undefined} disabled={action.disabled}
                accessibilityRole="menuitem" accessibilityLabel={action.label} accessibilityState={{ disabled: action.disabled }}
                style={({ pressed }) => [styles.option, {
                  height: optionHeight,
                  borderWidth: itemBorderWidth ?? StyleSheet.hairlineWidth,
                  backgroundColor: pressed ? colors.surfaceVariant : colors.elevation.level3,
                  borderColor: colors.outlineVariant,
                  opacity: action.disabled ? 0.55 : 1,
                }]}
                onPress={() => close(action.onPress)}>
                {action.icon ? <Icon source={action.icon} size={20} color={colors.onSurfaceVariant} /> : null}
                <Text theme={menuTheme} variant="labelLarge" numberOfLines={1} style={[styles.label, { color: colors.onSurface }]}>{action.label}</Text>
              </Pressable>
            </Animated.View></NativeAnimated.View>;
          })}
        </ScrollView>
      </View>
    );
  }

  return (
    <>
      {externalAnchor === undefined ? <IconButton ref={trigger} icon={icon} accessibilityLabel={label} accessibilityState={{ expanded: open }}
        disabled={actions.length === 0} onPress={() => { if (rendered.current) close(); else show(); }} /> : null}
      {open ? (
        <Portal>
          <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onAccessibilityEscape={dismissMenu} pointerEvents={exiting && !blockOutsidePress ? "none" : "box-none"}>
            {blockOutsidePress ? <Pressable accessibilityRole="button" accessibilityLabel={dismissLabel} onPress={dismissMenu} style={StyleSheet.absoluteFill} /> : null}
            <View ref={frame} collapsable={false} onLayout={measureAnchor} pointerEvents="box-none" style={[StyleSheet.absoluteFill, {
              top: insets.top + screenGutter, bottom: insets.bottom + screenGutter,
              left: insets.left + horizontalGutter, right: insets.right + horizontalGutter,
            }]}>
              {renderOptions()}
            </View>
          </View>
        </Portal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  menu: { position: "absolute" },
  options: { gap: optionGap },
  option: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16 },
  label: { flex: 1 },
});
