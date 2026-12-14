import React from "react";
import { BibleLogo } from "@/components/BibleLogo";
import { appIdentity } from "@/src/config/app";
import appConfig from "../../app.json";
import { useAppLanguage } from "@/src/i18n/AppLanguageProvider";
import type { MessageKey, Translate } from "@/src/i18n/messages";
import { AboutModalLayout, InformationModalLayout } from "./InformationModalLayout";

const information = {
  app: { iconColor: "#8EABD9", label: "settings.aboutApp", icon: "cellphone-information", description: "settings.aboutAppDescription" },
  developer: { iconColor: "#BB9ADF", label: "settings.aboutDeveloper", icon: "account-hard-hat-outline", description: "settings.aboutDeveloperDescription" },
  privacy: { iconColor: "#59C7A4", label: "settings.privacy", icon: "shield-check-outline", description: "settings.privacyDescription" },
  licenses: { iconColor: "#E4B868", label: "settings.licenses", icon: "file-document-outline", description: "settings.licensesDescription" },
  support: { iconColor: "#E891BC", label: "settings.supportDevelopment", icon: "heart-outline", description: "settings.supportDevelopmentDescription" },
  issue: { iconColor: "#F29390", label: "settings.reportIssue", icon: "message-alert-outline", description: "settings.reportIssueDescription" },
  feature: { iconColor: "#E5C56D", label: "settings.suggestFeature", icon: "lightbulb-outline", description: "settings.suggestFeatureDescription" },
} as const;

export type InformationDestination = keyof typeof information;
const repository = "https://github.com/Stephenpaul-03/The-Bible";
const newIssue = `${repository}/issues/new`;
const website = "https://stephenpaul-03.github.io/Zero/pages/the-bible";
const supportPage = { label: "settings.readSupportGuide", icon: "book-open-outline", url: `${website}/support/` } as const;
type InformationContent = {
  sections: { title: MessageKey | "Stephen Paul"; body: MessageKey }[];
  actions: { label: MessageKey; icon: string; url: string }[];
};

const informationContent: Record<InformationDestination, InformationContent> = {
  app: {
    sections: [
      { title: "settings.aboutInfo", body: "settings.appBody" },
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
    sections: [{ title: "Stephen Paul", body: "settings.developerBody" }],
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
    sections: [{ title: "settings.aboutInfo", body: "settings.supportBody" }],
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
    sections: [
      { title: "settings.infoBugReportTitle", body: "settings.featureBody" },
      { title: "settings.infoPublicPostTitle", body: "settings.publicPostBody" },
    ],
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
export function AboutModal({ visible, onDismiss, dismissable, onOpen }: {
  visible: boolean;
  onDismiss: () => void;
  dismissable: boolean;
  onOpen: (destination: InformationDestination) => void;
}) {
  const { t, language } = useAppLanguage();
  const groups = aboutSections.map(section => ({
    label: t(section.label),
    rows: section.destinations.map(destination => ({ ...informationRow(destination, t), onPress: () => onOpen(destination) })),
  }));
  return <AboutModalLayout visible={visible} title={t('settings.about')} onDismiss={onDismiss} dismissable={dismissable}
    name={appIdentity.name} summary={t('settings.appSummary')} logo={<BibleLogo size={60} />}
    groups={groups} compactText={language === 'ta'} version={{ label: t('settings.aboutVersion'), description: t('settings.aboutBuild'), value: appConfig.expo.version }} />;
}

export function InformationModal({ destination, onDismiss }: { destination: InformationDestination | null; onDismiss: () => void }) {
  const { t } = useAppLanguage();
  const content = destination ? informationContent[destination] : null;
  const detail = destination && content ? {
    key: destination,
    label: t(information[destination].label),
    sections: content.sections.map(({ title, body }) => ({ title: title === "Stephen Paul" ? title : t(title), body: t(body) })),
    actions: content.actions.map(action => ({ ...action, label: t(action.label) })),
  } : null;
  return <InformationModalLayout detail={detail} onDismiss={onDismiss} openLinkError={t('settings.openLinkError')} />;
}
