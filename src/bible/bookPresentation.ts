import type { ComponentProps } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
type BookPresentation = { icon: ComponentProps<typeof MaterialCommunityIcons>['name']; subtitle: string };
const groups: [string, BookPresentation['icon']][] = [
  ['GEN', 'leaf'], ['EXO', 'waves'], ['LEV', 'pillar'], ['NUM', 'tent'], ['DEU', 'script-text-outline'],
  ['JOS JDG', 'sword-cross'], ['RUT', 'barley'], ['1SA 2SA 1KI 2KI 1CH 2CH', 'crown-outline'],
  ['EZR NEH', 'wall'], ['EST', 'chess-queen'], ['JOB', 'weather-lightning'], ['PSA', 'music'], ['PRO', 'lightbulb-outline'],
  ['ECC', 'timer-sand'], ['SNG', 'heart-outline'], ['ISA JER LAM EZK DAN', 'fire'],
  ['HOS', 'heart-outline'], ['JOL', 'weather-pouring'], ['AMO', 'scale-balance'], ['OBA', 'terrain'], ['JON', 'fish'],
  ['MIC', 'scale-balance'], ['NAM', 'shield-outline'], ['HAB', 'message-question-outline'], ['ZEP', 'weather-sunset'],
  ['HAG', 'home-outline'], ['ZEC', 'eye-outline'], ['MAL', 'white-balance-sunny'],
  ['MAT MRK LUK JHN', 'cross'], ['ACT', 'fire'], ['ROM GAL', 'script-text-outline'],
  ['1CO 2CO EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM', 'email-outline'],
  ['HEB', 'cross'], ['JAS', 'hand-heart-outline'], ['1PE 2PE', 'anchor'], ['1JN 2JN 3JN', 'heart-outline'],
  ['JUD', 'shield-cross-outline'], ['REV', 'white-balance-sunny'],
];
const subtitles: Record<string, string> = {
  GEN: 'The Book of Beginnings', EXO: 'The Departure from Egypt', LEV: 'The Levitical Law', NUM: 'In the Wilderness',
  DEU: 'The Second Law', PSA: 'The Book of Psalms', PRO: 'The Book of Wisdom', ECC: 'The Preacher',
  SNG: 'Song of Songs · Song of Solomon', LAM: 'The Lamentations of Jeremiah',
  ACT: 'The Acts of the Apostles', REV: 'The Apocalypse of John',
};
export function bookPresentation(id: string, section?: string): BookPresentation {
  const key = id.toUpperCase();
  return { icon: groups.find(([ids]) => ids.split(' ').includes(key))?.[1] ?? 'book-open-variant', subtitle: subtitles[key] ?? section ?? 'Select a Chapter' };
}
