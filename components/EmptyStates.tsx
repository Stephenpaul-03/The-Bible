import { useFadeSlide } from "@/components/animations/UseFadeSlide";
import { useMotionEnabled } from "@/components/animations/Motion";
import { DesignText } from "@/components/DesignText";
import { typography } from "@/theme/typography";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, TouchableOpacity, View } from "react-native";
import { useTheme } from "react-native-paper";
import { indicScript } from "@/theme/scriptFonts";

interface Props {
  icon: string;
  title: string;
  subtitle: string;
  hint?: string;
  hintIcon?: string;
  onHintPress?: () => void;
  children?: React.ReactNode;
  animate?: boolean;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  subtitle,
  hint,
  hintIcon = "plus-circle-outline",
  onHintPress,
  children,
  animate = true,
  compact = false,
}: Props) {
  const theme = useTheme();
  const motion = useMotionEnabled();
  const animated = animate && motion;
  const duration = compact ? 220 : 600;
  const stagger = compact ? 48 : 150;

  // ── Entrance animations (staggered via delay) ──────────────────────────────
  const { animStyle: iconAnim, slideIn: slideIcon } = useFadeSlide({
    from: "bottom",
    distance: 16,
    duration,
    delay: 0,
    autoPlay: false,
  });
  const { animStyle: textAnim, slideIn: slideText } = useFadeSlide({
    from: "bottom",
    distance: 16,
    duration,
    delay: stagger,
    initialOpacity: compact ? 0.75 : 0,
    autoPlay: false,
  });
  const { animStyle: hintAnim, slideIn: slideHint } = useFadeSlide({
    from: "bottom",
    distance: 16,
    duration,
    delay: stagger * 2,
    autoPlay: false,
  });

  // ── Pulse animation ────────────────────────────────────────────────────────
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!animated) return;
    slideIcon();
    slideText();
    slideHint();

    let cancelled = false;

    const breathe = () => {
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 1800,
          useNativeDriver: true,
          isInteraction: false,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.92,
          duration: 1800,
          useNativeDriver: true,
          isInteraction: false,
        }),
      ]).start(({ finished }) => {
        if (finished && !cancelled) breathe();
      });
    };

    breathe();

    return () => {
      cancelled = true;
      pulseAnim.stopAnimation();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animated]);

  return (
    <View style={[styles.container, compact && styles.compact]}>
      {/* Icon */}
      <Animated.View style={animated ? iconAnim : undefined}>
        <View style={styles.iconRingOuter}>
          <Animated.View
            style={[
              styles.iconPulse,
              {
                backgroundColor: theme.colors.primary,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          <View
            style={[
              styles.iconBubble,
              { backgroundColor: theme.colors.primary },
            ]}
          >
            <MaterialCommunityIcons
              name={icon as any}
              size={32}
              color={theme.colors.onPrimary}
            />
          </View>
        </View>
      </Animated.View>

      {/* Text */}
      <Animated.View style={[styles.textBlock, animated && textAnim]}>
        <DesignText
          variant="titleMedium"
          style={[
            typography.editorial.sectionLabel,
            { color: theme.colors.onSurface, fontSize: indicScript(title) ? 18 : 20, lineHeight: 26, textAlign: "center" },
          ]}
        >
          {title}
        </DesignText>
        <DesignText
          variant="bodyMedium"
          {...{ style: [styles.subtitle, { color: theme.colors.outline }] }}
        >
          {subtitle}
        </DesignText>
      </Animated.View>

      {children ? <Animated.View style={[styles.accessory, animated && hintAnim]}>{children}</Animated.View> : null}

      {/* Hint */}
      {hint && (
        <Animated.View style={[styles.hintWrapper, animated && hintAnim]}>
          <TouchableOpacity
            onPress={onHintPress}
            disabled={!onHintPress}
            activeOpacity={onHintPress ? 0.6 : 1}
            style={[
              styles.hintCard,
              {
                borderColor: theme.colors.outlineVariant,
                backgroundColor: theme.colors.surfaceVariant,
              },
            ]}
          >
            <View style={styles.hintRow}>
              <View
                style={[
                  styles.hintIconBubble,
                  { backgroundColor: theme.colors.primary },
                ]}
              >
                <MaterialCommunityIcons
                  name={hintIcon as any}
                  size={18}
                  color={theme.colors.onPrimary}
                />
              </View>
              <DesignText
                variant="bodySmall"
                style={[
                  styles.hintText,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                {hint}
              </DesignText>
              {onHintPress && (
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={18}
                  color={theme.colors.onSurfaceVariant}
                  style={styles.hintChevron}
                />
              )}
            </View>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 24,
    paddingVertical: 48,
    paddingHorizontal: 20,
  },
  compact: { gap: 12, paddingVertical: 16, paddingHorizontal: 16 },
  accessory: { alignSelf: "stretch", alignItems: "center" },
  iconRingOuter: {
    width: 96,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
  },
  iconPulse: {
    position: "absolute",
    width: 96,
    height: 96,
    borderRadius: 48,
    opacity: 0.3,
  },
  iconBubble: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  textBlock: {
    alignItems: "center",
    gap: 8,
  },
  subtitle: {
    textAlign: "center",
    lineHeight: 22,
    fontSize: 15,
  },
  hintWrapper: {
    alignSelf: "stretch",
    marginTop: 4,
  },
  hintCard: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  hintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  hintIconBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  hintText: {
    flex: 1,
    flexShrink: 1,
    lineHeight: 20,
  },
  hintChevron: {
    flexShrink: 0,
  },
});
