import React from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Icon, useTheme } from "react-native-paper";
import { ActionRow } from "@/components/ActionRow";
import { BibleLogo, bibleLogoBackground } from "@/components/BibleLogo";
import { DesignText as Text } from "@/components/DesignText";
import { SheetCard } from "@/components/SheetCard";
import { StaggerItem } from "@/components/animations/StaggerItem";
import { toast } from "@/components/toast/ToastProvider";
import { appIdentity } from "@/src/config/app";
import appConfig from "../../app.json";
import { SettingsModal } from "./SettingsModal";
import { useAppLanguage } from "@/src/i18n/AppLanguageProvider";
import type { MessageKey, Translate } from "@/src/i18n/messages";

const information = {
  app: { iconColor: "#72A6CE", label: "settings.aboutApp", icon: "cellphone-information", description: "settings.aboutAppDescription" },
  developer: { iconColor: "#B391D4", label: "settings.aboutDeveloper", icon: "account-hard-hat-outline", description: "settings.aboutDeveloperDescription" },
  privacy: { iconColor: "#42B994", label: "settings.privacy", icon: "shield-check-outline", description: "settings.privacyDescription" },
  licenses: { iconColor: "#D5A05F", label: "settings.licenses", icon: "file-document-outline", description: "settings.licensesDescription" },
  support: { iconColor: "#D980AB", label: "settings.supportDevelopment", icon: "heart-outline", description: "settings.supportDevelopmentDescription" },
  issue: { iconColor: "#E66B75", label: "settings.reportIssue", icon: "message-alert-outline", description: "settings.reportIssueDescription" },
  feature: { iconColor: "#D8AD52", label: "settings.suggestFeature", icon: "lightbulb-outline", description: "settings.suggestFeatureDescription" },
} as const;

export type InformationDestination = keyof typeof information;
const repository = "https://github.com/Stephenpaul-03/The-Bible";
const newIssue = `${repository}/issues/new`;
const website = "https://stephenpaul-03.github.io/Zero/pages/the-bible";
const supportPage = { label: "settings.readSupportGuide", icon: "book-open-outline", url: `${website}/support/` } as const;
type InformationContent = {
  intro?: MessageKey;
  sections?: { title: MessageKey; body: MessageKey }[];
  actions?: { label: MessageKey; icon: string; url: string }[];
};

const informationContent: Record<InformationDestination, InformationContent> = {
  app: {
    intro: "settings.appBody",
    sections: [
      { title: "settings.infoStudyTitle", body: "settings.appStudyBody" },
      { title: "settings.infoFormatsTitle", body: "settings.appFormatsBody" },
    ],
    actions: [
      { label: "settings.readAboutOnline", icon: "open-in-new", url: `${website}/about/` },
      { label: "settings.viewBibleFormatGuide", icon: "book-open-page-variant-outline", url: `${website}/import-guide/` },
      { label: "settings.viewProject", icon: "github", url: repository },
    ],
  },
  developer: {
    actions: [
      { label: "settings.viewDeveloper", icon: "github", url: "https://github.com/Stephenpaul-03" },
      { label: "settings.developerLinkedIn", icon: "linkedin", url: "https://www.linkedin.com/in/stephen-paul-i/" },
      { label: "settings.developerEmail", icon: "email-outline", url: "mailto:stephenpaul4040@gmail.com" },
    ],
  },
  privacy: {
    sections: [
      { title: "settings.infoLocalDataTitle", body: "settings.privacyBody" },
      { title: "settings.infoBackupsTitle", body: "settings.privacyStorageBody" },
      { title: "settings.infoSharingTitle", body: "settings.privacySharingBody" },
    ],
    actions: [{ label: "settings.readPrivacyOnline", icon: "open-in-new", url: `${website}/privacy-policy/` }],
  },
  licenses: {
    sections: [
      { title: "settings.infoCodeTitle", body: "settings.licensesBody" },
      { title: "settings.infoScriptureTitle", body: "settings.scriptureLicenseBody" },
      { title: "settings.infoFontsTitle", body: "settings.fontLicenseBody" },
    ],
    actions: [
      { label: "settings.readLicensesOnline", icon: "open-in-new", url: `${website}/open-source-licenses/` },
      { label: "settings.viewLicense", icon: "file-document-outline", url: `${repository}/blob/main/LICENSE` },
    ],
  },
  support: {
    intro: "settings.supportBody",
    actions: [{ label: "settings.starProject", icon: "star-outline", url: repository }, supportPage],
  },
  issue: {
    sections: [
      { title: "settings.infoBugReportTitle", body: "settings.issueBody" },
      { title: "settings.infoPublicPostTitle", body: "settings.publicPostBody" },
    ],
    actions: [
      { label: "settings.openBugReport", icon: "bug-outline", url: `${newIssue}?title=${encodeURIComponent('Bug: ')}` },
      { label: "settings.viewOpenIssues", icon: "format-list-bulleted", url: `${repository}/issues` },
      supportPage,
    ],
  },
  feature: {
    intro: "settings.featureBody",
    sections: [{ title: "settings.infoPublicPostTitle", body: "settings.publicPostBody" }],
    actions: [{ label: "settings.openFeatureRequest", icon: "lightbulb-outline", url: `${newIssue}?title=${encodeURIComponent('Feature request: ')}` }, supportPage],
  },
};
export const supportDestinations = ["support", "issue", "feature"] as const;
export function informationRow(destination: InformationDestination, t: Translate) {
  const item = information[destination];
  return { ...item, label: t(item.label), description: t(item.description, { appName: appIdentity.name }) };
}
const aboutSections = [
  { label: "settings.aboutInfo", destinations: ["app", "developer"] },
  { label: "settings.aboutLegal", destinations: ["privacy", "licenses"] },
] as const;
const groupedCard = { marginHorizontal: 0, marginBottom: 0 };

export function AboutModal({ visible, onDismiss, dismissable, onOpen }: {
  visible: boolean;
  onDismiss: () => void;
  dismissable: boolean;
  onOpen: (destination: InformationDestination) => void;
}) {
  const theme = useTheme();
  const { t, language } = useAppLanguage();
  return (
    <SettingsModal visible={visible} title={t('settings.about')} onDismiss={onDismiss} dismissable={dismissable}>
      <StaggerItem style={styles.aboutIdentity}>
        <View style={[styles.icon, { backgroundColor: bibleLogoBackground }]}><BibleLogo size={62} /></View>
        <View style={styles.aboutCopy}>
          <Text variant="titleLarge">{appIdentity.name}</Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>{t('settings.appSummary')}</Text>
        </View>
      </StaggerItem>
      {aboutSections.map(section => (
        <SheetCard key={section.label} sectionLabel={t(section.label)} theme={theme} style={groupedCard}>
          {section.destinations.map(destination => {
            const { label, description, icon, iconColor } = informationRow(destination, t);
            return <ActionRow key={destination} compactText={language === 'ta'} label={label} description={description} icon={icon} iconColor={iconColor} theme={theme} onPress={() => onOpen(destination)} />;
          })}
        </SheetCard>
      ))}
      <SheetCard sectionLabel={t('settings.aboutVersion')} theme={theme} style={groupedCard}>
        <ActionRow compactText={language === 'ta'} icon="information-outline" iconColor="#8096C8" label={t('settings.aboutVersion')} description={t('settings.aboutBuild')} theme={theme} showChevron={false}
          rightElement={<Text style={{ color: theme.colors.onSurfaceVariant }}>{appConfig.expo.version}</Text>} />
      </SheetCard>
    </SettingsModal>
  );
}

export function InformationModal({ destination, onDismiss }: { destination: InformationDestination | null; onDismiss: () => void }) {
  const { t } = useAppLanguage();
  const theme = useTheme();
  const { colors } = theme;
  const item = destination ? informationRow(destination, t) : null;
  const content = destination ? informationContent[destination] : null;
  return (
    <SettingsModal visible={item !== null} title={item?.label ?? ""} onDismiss={onDismiss} zIndex={1200} staggerHeader>
      {destination && content ? <React.Fragment key={destination}>
        {destination === "developer" ? <StaggerItem index={1}>
          <SheetCard theme={theme} style={[groupedCard, styles.profile]} animate={false}>
            <View style={styles.aboutIdentity}>
              <View style={[styles.initials, { backgroundColor: colors.primaryContainer }]} accessible={false} aria-hidden>
                <Text variant="titleMedium" style={{ color: colors.onPrimaryContainer }}>SP</Text>
              </View>
              <View style={styles.aboutCopy}>
                <Text variant="titleLarge">Stephen Paul</Text>
                <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{t('settings.developerRole')}</Text>
              </View>
            </View>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{t('settings.developerBody')}</Text>
          </SheetCard>
        </StaggerItem> : null}
        {content.intro ? <StaggerItem index={1}>
          <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>{t(content.intro)}</Text>
        </StaggerItem> : null}
        {content.sections ? <StaggerItem index={2}>
          <SheetCard theme={theme} style={groupedCard} animate={false}>
            {content.sections.map(({ title, body }, index) => <View key={title}
              style={[styles.section, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.outlineVariant }]}>
              <Text variant="titleSmall" accessibilityRole="header">{t(title)}</Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{t(body)}</Text>
            </View>)}
          </SheetCard>
        </StaggerItem> : null}
        {content.actions ? <View style={styles.actions}>
          {content.actions.map(({ label, icon, url }, index) => {
            const primary = index === 0;
            const foreground = primary ? colors.onPrimary : colors.primary;
            return <StaggerItem key={label} index={index + 3}>
              <Pressable accessibilityRole="link" accessibilityLabel={t(label)} onPress={() => {
                void Linking.openURL(url).catch(() => toast.error(t('settings.openLinkError')));
              }} style={({ pressed }) => [styles.action, {
                backgroundColor: primary ? colors.primary : colors.surface,
                borderColor: primary ? colors.primary : colors.outline,
                opacity: pressed ? 0.72 : 1,
              }]}>
                <Icon source={icon} size={20} color={foreground} />
                <Text variant="labelLarge" style={[styles.actionLabel, { color: foreground }]}>{t(label)}</Text>
              </Pressable>
            </StaggerItem>;
          })}
        </View> : null}
      </React.Fragment> : null}
    </SettingsModal>
  );
}

const styles = StyleSheet.create({
  aboutIdentity: { flexDirection: "row", alignItems: "center", gap: 14 },
  aboutCopy: { flex: 1, gap: 3 },
  icon: { width: 72, height: 72, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  profile: { padding: 16, gap: 12 },
  initials: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  section: { padding: 16, gap: 4 },
  actions: { gap: 8 },
  action: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 50,
    borderRadius: 25, borderWidth: 1, paddingHorizontal: 18, paddingVertical: 10 },
  actionLabel: { flexShrink: 1, textAlign: "center" },
});
