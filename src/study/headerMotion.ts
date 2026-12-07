/** UI-thread progress stays tied to the finger, including cancelled/reversed swipes. */
export function studyHeaderWeight(pagePosition: number, studyPageIndex: number, tabIndex: number) {
  'worklet';
  const departure = Math.min(1, Math.abs(pagePosition - studyPageIndex));
  return 1 - Math.max(0, Math.min(1, (departure - tabIndex * 0.27) / 0.26));
}
export function studyFallbackWeight(pagePosition: number, studyPageIndex: number) {
  'worklet';
  return Math.max(0, Math.min(1, (Math.abs(pagePosition - studyPageIndex) - 0.7) / 0.3));
}
