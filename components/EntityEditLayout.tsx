// Adapted from Stephenpaul-03/Tally at 4dade733 (GPL-3.0-only).
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import { entityTone } from "@/theme/sage";
import { matchesIconSearch } from "@/utils/icon-search";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { typography } from "@/theme/typography";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import {
  Pressable,
  TextInput as RNTextInput,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { type MD3Theme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import { scriptFontStyle } from '@/theme/scriptFonts';
import { useModalInsets } from "@/hooks/use-modal-insets";

export type IconGrid = {
  columns: number;
  itemSize: number;
  iconSize: number;
  spacing: number;
  edgeInset: number;
};

export type EntityEditLayoutProps = {
  // Field values
  localName: string;
  localIcon: string;
  localColor: string;

  // Field setters
  onChangeName: (v: string) => void;
  onChangeIcon: (v: string) => void;
  onChangeColor: (v: string) => void;

  // Options
  allColors: string[];
  allIcons: string[];
  usedColors?: string[];
  usedIcons?: string[];
  iconGrid: IconGrid;
  pickerLayout?: "stacked" | "columns";

  // Labels / copy
  namePlaceholder?: string;
  nameLabel?: string;
  emptyPreviewLabel?: string;
  headerSubtitle?: string;
  iconPickerVariant?: "category" | "account";
  showHeader?: boolean;
  showPreview?: boolean;
  showPreviewName?: boolean;
  presentation?: "screen" | "modal" | "inline";
  visible?: boolean;
  onHidden?: () => void;
  dismissable?: boolean;
  disabled?: boolean;

  // Submit
  canSubmit: boolean;
  isEditing: boolean;
  submitLabelCreate?: string;
  submitLabelEdit?: string;
  onSubmit: () => void;

  // Navigation
  onBack: () => void;

  // Optional delete button content (caller decides guard logic)
  deleteAccessory?: React.ReactNode;

  additionalFields?: React.ReactNode;
  afterNameFields?: React.ReactNode;

  // Slot for a custom footer (replaces default save button)
  footer?: React.ReactNode;

  // Theme
  theme: MD3Theme;
  background: string;

  // Optional name char limit (defaults to 60)
  nameLimit?: number;

  // How many icons/colors to show before "See all" opens the full picker
  iconPreviewCount?: number;
  colorPreviewCount?: number;
};


export function EntityEditLayout({
  localName,
  localIcon,
  localColor,
  onChangeName,
  onChangeIcon,
  onChangeColor,
  allColors,
  allIcons,
  usedColors = [],
  usedIcons = [],
  iconGrid,
  pickerLayout = "stacked",
  namePlaceholder = "Enter a name",
  nameLabel = "Name",
  emptyPreviewLabel = "Name",
  headerSubtitle,
  showHeader = true,
  showPreview = true,
  showPreviewName = true,
  presentation = "modal",
  visible = true,
  onHidden,
  dismissable = true,
  disabled: editorDisabled = false,
  canSubmit,
  isEditing,
  submitLabelCreate = "Add",
  submitLabelEdit = "Save changes",
  onSubmit,
  onBack,
  deleteAccessory,
  footer,
  additionalFields,
  afterNameFields,
  theme,
  background,
  nameLimit = 60,
}: EntityEditLayoutProps) {
  const { t } = useAppLanguage();
  const iconSearchLabel = t('common.searchIcons');
  const { bottom, top } = useModalInsets(presentation === "modal");
  const { width: windowWidth } = useWindowDimensions();
  const tablet = useTabletLayout();
  const tabletModal = presentation === "modal" && tablet;
  const width = tabletModal ? Math.min(560, windowWidth - 48) - 16 : windowWidth;
  const c = theme.colors;

  const previewColor = localColor || c.primary;

  const [previewBackground, previewForeground] = entityTone(theme.dark, localColor || c.primary);
  const visiblePickerRows = 2;
  const uniqueColors = [...new Set(allColors)];
  const usedIconSet = new Set(usedIcons);
  const usedColorSet = new Set(usedColors);
  const orderedIcons = React.useMemo(() => {
    const icons = [...new Set(allIcons)];
    const used = new Set(usedIcons);
    return [
      ...icons.filter((icon) => !used.has(icon)),
      ...icons.filter((icon) => used.has(icon)),
    ];
  }, [allIcons, usedIcons]);
  const orderedColors = [
    ...uniqueColors.filter((color) => !usedColorSet.has(color)),
    ...uniqueColors.filter((color) => usedColorSet.has(color)),
  ];
  const iconGap = 10;
  const colorGap = 10;
  const iconScrollRef = React.useRef<ScrollView>(null);
  const colorScrollRef = React.useRef<ScrollView>(null);
  const iconScrollYRef = React.useRef(0);
  const colorScrollYRef = React.useRef(0);
  const [outerViewportHeight, setOuterViewportHeight] = React.useState(0);
  const [outerContentHeight, setOuterContentHeight] = React.useState(0);
  const [pickerWidth, setPickerWidth] = React.useState(0);
  const [iconSearchOpen, setIconSearchOpen] = React.useState(false);
  const [iconQuery, setIconQuery] = React.useState("");
  const sideBySidePickers = !tabletModal && pickerLayout === "columns";
  const fullPickerWidth = pickerWidth || Math.max(0, width - 40);
  const availablePickerWidth = sideBySidePickers ? Math.max(44, (fullPickerWidth - 16) / 2) : fullPickerWidth;
  const iconColumns = Math.max(
    1,
    !sideBySidePickers && iconGrid.columns >= 8
      ? iconGrid.columns
      : Math.floor((availablePickerWidth + iconGap) / (44 + iconGap)),
  );
  const iconItemSize = Math.max(
    30,
    Math.floor(
      (availablePickerWidth - iconGap * (iconColumns - 1)) / iconColumns,
    ),
  );
  const iconSize = Math.max(16, Math.floor(iconItemSize * 0.46));
  const colorColumns = Math.max(
    1,
    Math.floor((availablePickerWidth + colorGap) / (36 + colorGap)),
  );
  const colorItemSize = Math.min(
    44,
    Math.max(
      30,
      Math.floor(
        (availablePickerWidth - colorGap * (colorColumns - 1)) / colorColumns,
      ),
    ),
  );
  const iconSearchMatches = React.useMemo(() => {
    const query = iconQuery.trim().toLowerCase();
    return query
      ? orderedIcons.filter((icon) => matchesIconSearch(icon, query))
      : orderedIcons;
  }, [iconQuery, orderedIcons]);
  const iconSearchRemainder = React.useMemo(() => {
    const query = iconQuery.trim().toLowerCase();
    return query
      ? orderedIcons.filter((icon) => !matchesIconSearch(icon, query))
      : [];
  }, [iconQuery, orderedIcons]);
  const iconHasMore = orderedIcons.length > iconColumns * visiblePickerRows;
  const colorHasMore = orderedColors.length > colorColumns * visiblePickerRows;
  const outerScrollEnabled = outerContentHeight > outerViewportHeight + 1;
  const scrollPickerByRow = React.useCallback(
    (picker: "icons" | "colors") => {
      const rowHeight =
        picker === "icons" ? iconItemSize + iconGap : colorItemSize + colorGap;
      const scrollRef = picker === "icons" ? iconScrollRef : colorScrollRef;
      const yRef = picker === "icons" ? iconScrollYRef : colorScrollYRef;
      const nextY = yRef.current + rowHeight;
      yRef.current = nextY;
      scrollRef.current?.scrollTo({ y: nextY, animated: true });
    },
    [colorItemSize, iconItemSize],
  );

  React.useEffect(() => {
    iconScrollYRef.current = 0;
    iconScrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [iconQuery]);

  const previewBlock = (
    <View
      style={{
        alignItems: "center",
        marginTop: 8,
      }}
    >
      <View
        style={{
          alignItems: "center",
          backgroundColor: "transparent",
          borderColor: "transparent",
          borderRadius: 16,
          borderWidth: 0,
          height: 54,
          justifyContent: "center",
          marginBottom: 12,
          width: 54,
        }}
      >
        <MaterialCommunityIcons
          name={(localIcon || "tag-outline") as any}
          size={28}
          color={
            previewColor
          }
        />
      </View>
      {showPreviewName ? (
        <Text
          style={{
            color: c.onSurface,
            fontSize: 18,
            fontWeight: "700",
            textAlign: "center",
          }}
          numberOfLines={1}
        >
          {localName.trim() || emptyPreviewLabel}
        </Text>
      ) : null}
      {headerSubtitle ? (
        <Text
          style={{
            color: c.onSurfaceVariant,
            fontSize: 13,
            marginTop: 2,
            textAlign: "center",
          }}
          numberOfLines={1}
        >
          {headerSubtitle}
        </Text>
      ) : null}
    </View>
  );

  const renderIconButton = (icon: string) => {
    const selected = icon === localIcon;
    const disabled = editorDisabled || (usedIconSet.has(icon) && !selected);
    return (
      <Pressable
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`Icon: ${icon.replace(/-/g, " ")}`}
        accessibilityState={{ selected, disabled }}
        key={icon}
        onPress={() => onChangeIcon(icon)}
        style={({ pressed }) => ({
          width: iconItemSize,
          height: iconItemSize,
          borderRadius: 16,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: selected ? previewBackground : c.background,
          borderWidth: selected ? 2 : 1,
          borderColor: selected ? previewForeground : c.outlineVariant,
          opacity: disabled ? 0.3 : pressed ? 0.7 : 1,
        })}
      >
        <MaterialCommunityIcons
          name={icon as any}
          size={iconSize}
          color={selected ? previewForeground : c.onSurfaceVariant}
        />
      </Pressable>
    );
  };

  const stickyFooter = presentation === "modal";
  const editorFooter = (
    <View style={{ flexShrink: 0, backgroundColor: background, marginTop: stickyFooter ? 0 : "auto" }}>
        {footer ?? (
          <View style={{ flexDirection: "row", margin: 16, marginTop: stickyFooter ? 12 : 24 }}>
            <Pressable
              disabled={!canSubmit}
              onPress={onSubmit}
              style={({ pressed }) => ({
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                paddingVertical: 14,
                borderRadius: 24,
                minHeight: 56,
                backgroundColor: c.primary,
                opacity: pressed ? 0.65 : !canSubmit ? 0.4 : 1,
              })}
            >
              <MaterialCommunityIcons
                color={c.onPrimary}
                name={isEditing ? "content-save-outline" : "plus"}
                size={18}
              />
              <Text
                style={{
                  ...typography.editorial.sectionLabel,
                  fontSize: 16,
                  color: c.onPrimary,
                  textTransform: "none",
                }}
              >
                {isEditing ? submitLabelEdit : submitLabelCreate}
              </Text>
            </Pressable>
          </View>
        )}
      </View>
  );

  const editorBody = (
    <View
      style={{
        flex: presentation === "inline" ? undefined : 1,
        justifyContent: "flex-start",
      }}
    >
      {showHeader ? (
        <View
          style={{
            paddingTop: 12,
            paddingBottom: 20,
            paddingHorizontal: 16,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Pressable
              accessibilityLabel={
                presentation === "modal" ? "Close" : "Go back"
              }
              hitSlop={12}
              onPress={onBack}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: theme.dark ? "#343434" : theme.colors.surface,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <MaterialCommunityIcons
                name={presentation === "modal" ? "close" : "chevron-left"}
                size={21}
                color={c.onSurface}
              />
            </Pressable>

            {deleteAccessory ?? (
              <View
                style={{
                  width: 44,
                  height: 44,
                }}
              />
            )}
          </View>

          {previewBlock}
        </View>
      ) : showPreview ? (
        <View
          style={{
            alignItems: "center",
            paddingTop: 20,
            paddingHorizontal: 16,
          }}
        >
          {previewBlock}
        </View>
      ) : null}

      <View
        onLayout={(event) =>
          setPickerWidth(event.nativeEvent.layout.width - 40)
        }
        style={{ paddingHorizontal: 20 }}
      >
        <View>
        {/* Name */}
        <View style={{ marginTop: showHeader ? 20 : showPreview ? 16 : 4 }}>
          <Text
            style={{
              ...typography.editorial.sectionLabel,
              fontSize: 14,
              letterSpacing: 0.6,
              color: c.onSurface,
              marginBottom: 8,
            }}
          >
            {nameLabel}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: tonalButtonSurface(theme),
              borderRadius: 24,
              paddingHorizontal: 14,
              paddingVertical: 12,
            }}
          >
            <RNTextInput
              accessibilityLabel={nameLabel}
              editable={!editorDisabled}
              maxLength={nameLimit}
              onChangeText={(value) => onChangeName(value.slice(0, nameLimit))}
              placeholder={namePlaceholder}
              placeholderTextColor={c.onSurfaceVariant}
              style={{
                ...scriptFontStyle(localName || namePlaceholder),
                flex: 1,
                fontSize: 15,
                color: c.onSurface,
                paddingVertical: 0,
              }}
              value={localName}
            />
            <Text
              style={{
                fontSize: 12,
                color: c.onSurfaceVariant,
                marginLeft: 8,
              }}
            >
              {localName.length}/{nameLimit}
            </Text>
          </View>

        </View>

        {afterNameFields ? <View style={{ marginTop: 16 }}>{afterNameFields}</View> : null}
        </View>

        <View style={sideBySidePickers ? { flexDirection: "row", gap: 16, marginTop: 20, alignItems: "flex-start" } : undefined}>
        <View style={sideBySidePickers ? { flex: 1, minWidth: 0 } : { marginVertical: 20 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 10,
              minHeight: sideBySidePickers ? 44 : undefined,
            }}
          >
            <Text
              style={{
                ...typography.editorial.sectionLabel,
                fontSize: 14,
                letterSpacing: 0.6,
                color: c.onSurface,
                minWidth: iconSearchOpen && !sideBySidePickers ? 48 : undefined,
              }}
            >
              {t('common.icons')}
            </Text>
            {iconSearchOpen && !sideBySidePickers ? (
              <RNTextInput
                autoFocus
                onChangeText={setIconQuery}
                placeholder={iconSearchLabel}
                placeholderTextColor={c.onSurfaceVariant}
                style={{
                  ...scriptFontStyle(iconQuery || iconSearchLabel),
                  backgroundColor: tonalButtonSurface(theme),
                  borderRadius: 16,
                  color: c.onSurface,
                  flex: 1,
                  fontSize: 14,
                  height: 44,
                  marginLeft: 12,
                  marginRight: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 0,
                }}
                value={iconQuery}
              />
            ) : (
              <View style={{ flex: 1 }} />
            )}
            <Pressable
              accessibilityLabel={
                iconSearchOpen ? t('common.closeIconSearch') : iconSearchLabel
              }
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => {
                setIconSearchOpen((open) => !open);
                if (iconSearchOpen) setIconQuery("");
              }}
              style={({ pressed }) => ({
                alignItems: "center",
                borderRadius: 22,
                backgroundColor: tonalButtonSurface(theme),
                height: 44,
                justifyContent: "center",
                opacity: pressed ? 0.6 : 1,
                width: 44,
              })}
            >
              <MaterialCommunityIcons
                name={iconSearchOpen ? "close" : "magnify"}
                size={20}
                color={c.onSurfaceVariant}
              />
            </Pressable>
          </View>
          {sideBySidePickers && iconSearchOpen ? <RNTextInput autoFocus value={iconQuery} onChangeText={setIconQuery} placeholder={iconSearchLabel} accessibilityLabel={iconSearchLabel} placeholderTextColor={c.onSurfaceVariant}
            style={{ ...scriptFontStyle(iconQuery || iconSearchLabel), height: 44, paddingHorizontal: 10, marginBottom: 10, borderRadius: 12, color: c.onSurface, backgroundColor: tonalButtonSurface(theme) }} /> : null}
          <ScrollView
            ref={iconScrollRef}
            nestedScrollEnabled
            showsVerticalScrollIndicator
            onScroll={(event) => {
              iconScrollYRef.current = event.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={16}
            style={{ maxHeight: iconItemSize * 2 + iconGap }}
            contentContainerStyle={{
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: iconGap,
              rowGap: iconGap,
              paddingBottom: 2,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                columnGap: iconGap,
                rowGap: iconGap,
                width: "100%",
              }}
            >
              {iconQuery.trim() && iconSearchMatches.length === 0 ? (
                <View
                  style={{
                    alignItems: "center",
                    paddingVertical: 10,
                    width: "100%",
                  }}
                >
                  <Text
                    style={{
                      color: c.onSurfaceVariant,
                      fontSize: 12,
                    }}
                  >
                    No icons Matched
                  </Text>
                </View>
              ) : null}
              {iconSearchMatches.map(renderIconButton)}
            </View>
            {iconQuery.trim() && iconSearchRemainder.length > 0 ? (
              <View
                style={{
                  backgroundColor: c.outlineVariant,
                  height: 1,
                  marginVertical: 8,
                  width: "100%",
                }}
              />
            ) : null}
            {iconQuery.trim() ? (
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  columnGap: iconGap,
                  rowGap: iconGap,
                  width: "100%",
                }}
              >
                {iconSearchRemainder.map(renderIconButton)}
              </View>
            ) : null}
          </ScrollView>
          {iconHasMore && !sideBySidePickers ? (
            <Pressable
              accessibilityLabel={t('common.showMoreIcons')}
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => scrollPickerByRow("icons")}
              style={({ pressed }) => ({
                alignItems: "center",
                opacity: pressed ? 0.55 : 1,
                paddingTop: 4,
                minHeight: 44,
                justifyContent: "center",
              })}
            >
              <MaterialCommunityIcons
                name="chevron-down"
                size={16}
                color={c.onSurfaceVariant}
                style={{ opacity: 0.7 }}
              />
            </Pressable>
          ) : null}
        </View>

        <View style={sideBySidePickers ? { flex: 1, minWidth: 0 } : { marginBottom: 4 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 10,
              minHeight: sideBySidePickers ? 44 : undefined,
            }}
          >
            <Text
              style={{
                ...typography.editorial.sectionLabel,
                fontSize: 14,
                letterSpacing: 0.6,
                color: c.onSurface,
              }}
            >
              {t('common.colors')}
            </Text>
          </View>
          <ScrollView
            ref={colorScrollRef}
            nestedScrollEnabled
            showsVerticalScrollIndicator
            onScroll={(event) => {
              colorScrollYRef.current = event.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={16}
            style={{ maxHeight: sideBySidePickers ? iconItemSize * 2 + iconGap : 82 }}
            contentContainerStyle={{
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: colorGap,
              rowGap: colorGap,
              paddingBottom: 2,
            }}
          >
            {orderedColors.map((color) => {
              const selected = color === localColor;
              const disabled =
                editorDisabled || (usedColorSet.has(color) && !selected);
              return (
                <Pressable
                  disabled={disabled}
                  accessibilityRole="button"
                  accessibilityLabel={`Color ${color}`}
                  accessibilityState={{ selected, disabled }}
                  key={color}
                  onPress={() => onChangeColor(color)}
                  style={({ pressed }) => ({
                    width: colorItemSize,
                    height: colorItemSize,
                    borderRadius: colorItemSize / 2,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: color,
                    borderWidth: selected ? 2.5 : 0,
                    borderColor: c.onSurface,
                    opacity: disabled ? 0.3 : pressed ? 0.8 : 1,
                  })}
                >
                  {selected && (
                    <MaterialCommunityIcons
                      name="check"
                      size={16}
                      color={parseInt(color.slice(1, 3), 16) * 0.299 + parseInt(color.slice(3, 5), 16) * 0.587 + parseInt(color.slice(5, 7), 16) * 0.114 > 150 ? "#171717" : "#FFFFFF"}
                    />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
          {colorHasMore && !sideBySidePickers ? (
            <Pressable
              accessibilityLabel={t('common.showMoreColors')}
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => scrollPickerByRow("colors")}
              style={({ pressed }) => ({
                alignItems: "center",
                opacity: pressed ? 0.55 : 1,
                paddingTop: 4,
                minHeight: 44,
                justifyContent: "center",
              })}
            >
              <MaterialCommunityIcons
                name="chevron-down"
                size={16}
                color={c.onSurfaceVariant}
                style={{ opacity: 0.7 }}
              />
            </Pressable>
          ) : null}
        </View>

        </View>

        {additionalFields ? (
          <View style={{ gap: 16, marginTop: 20, width: "100%" }}>{additionalFields}</View>
        ) : null}


      </View>

      {!stickyFooter ? editorFooter : null}
    </View>
  );

  const content = (
    <>
      {showHeader && !tabletModal ? (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: -top,
            left: 0,
            right: 0,
            height: top,
            backgroundColor: background,
            zIndex: 10,
          }}
        />
      ) : null}
      <KeyboardAwareScrollView
        bounces={outerScrollEnabled}
        bottomOffset={bottom + 50}
        contentContainerStyle={{
          flexGrow: presentation === "screen" ? 1 : 0,
        }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={(_contentWidth, contentHeight) =>
          setOuterContentHeight(contentHeight)
        }
        onLayout={(event) =>
          setOuterViewportHeight(event.nativeEvent.layout.height)
        }
        overScrollMode={outerScrollEnabled ? "auto" : "never"}
        scrollEnabled={outerScrollEnabled}
        showsVerticalScrollIndicator={false}
        style={{
          ...(presentation === "screen" ? { flex: 1 } : { flexShrink: 1, minHeight: 0 }),
          backgroundColor: background,
        }}
      >
        {editorBody}
      </KeyboardAwareScrollView>
      {stickyFooter ? editorFooter : null}
    </>
  );

  if (presentation === "inline") return editorBody;

  if (presentation === "modal") {
    return (
      <AnimatedPaperModal
        contentContainerStyle={{
          backgroundColor: background,
          borderTopLeftRadius: 40,
          borderTopRightRadius: 40,
          justifyContent: "flex-start",
          maxHeight: "94%",
          overflow: "hidden",
          width: "100%",
          maxWidth: tabletModal ? 560 : undefined,
        }}
        keyboardAware
        zIndex={1600}
        onHidden={onHidden}
        dismissable={dismissable && !editorDisabled}
        onDismiss={onBack}
        presentation="sheet"
        visible={visible}
      >
        <View
          accessibilityLabel="Drag handle"
          style={{
            alignItems: "center",
            display: tabletModal ? "none" : "flex",
            backgroundColor: background,
            paddingBottom: 6,
            paddingTop: 10,
          }}
        >
          <View
            style={{
              backgroundColor: c.onSurfaceVariant,
              borderRadius: 3,
              height: 5,
              opacity: 0.55,
              width: 42,
            }}
          />
        </View>
        {content}
      </AnimatedPaperModal>
    );
  }

  return content;
}
