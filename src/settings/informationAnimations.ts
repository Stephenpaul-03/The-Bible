export const informationAnimations = {
  about: require('../../assets/animations/about.json'),
  app: require('../../assets/animations/app.json'),
  developer: require('../../assets/animations/developer.json'),
  privacy: require('../../assets/animations/privacy.json'),
  licenses: require('../../assets/animations/licenses.json'),
  support: require('../../assets/animations/support.json'),
  issue: require('../../assets/animations/issue.json'),
  feature: require('../../assets/animations/feature.json'),
} as const;
export type InformationAnimation = keyof typeof informationAnimations;
