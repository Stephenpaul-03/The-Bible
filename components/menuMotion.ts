export const MENU_OPTION_EXIT_MS = 120;
export const MENU_OPTION_EXIT_STAGGER_MS = 24;
export function menuExitDuration(count: number) {
  return MENU_OPTION_EXIT_MS + Math.min(Math.max(0, count - 1), 6) * MENU_OPTION_EXIT_STAGGER_MS;
}
/** Reverse the entrance order, leaving the option nearest the trigger until last. */
export function menuExitWindow(index: number, nearestIndex: number, count: number) {
  const furthest = Math.min(Math.max(nearestIndex, count - 1 - nearestIndex), 6);
  const rank = Math.min(Math.abs(index - nearestIndex), 6);
  const start = (furthest - rank) * MENU_OPTION_EXIT_STAGGER_MS;
  const duration = menuExitDuration(count);
  return { start: start / duration, end: (start + MENU_OPTION_EXIT_MS) / duration };
}
