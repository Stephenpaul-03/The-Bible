const legacyStarterKey = 'the-bible.starter-initialized.v1';
export const onboardingKey = 'the-bible.onboarding-complete.v1';

export async function needsOnboarding(read: (key: string) => Promise<string | null>) {
  if (await read(onboardingKey) === '1') return false;
  return (await read(legacyStarterKey)) !== '1';
}
