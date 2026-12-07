/** Testament swipes take priority over leaving Bible, one section per gesture. */
export function isBibleSectionSwipe(page: number, section: number, count: number, translationX: number) {
  'worklet';
  return page === 2 && ((translationX < 0 && section < count - 1) || (translationX > 0 && section > 0));
}
export function bibleSectionSwipePosition(section: number, count: number, translationX: number, width: number) {
  'worklet';
  return Math.max(Math.max(0, section - 1), Math.min(Math.min(count - 1, section + 1), section - translationX / Math.max(1, width)));
}
export function snapBibleSection(section: number, count: number, translationX: number, velocityX: number, width: number) {
  'worklet';
  const projected = bibleSectionSwipePosition(section, count, translationX + velocityX * 0.12, width);
  return Math.round(projected);
}
