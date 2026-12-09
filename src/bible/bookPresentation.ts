import type { ComponentProps } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
type BookPresentation = { icon: ComponentProps<typeof MaterialCommunityIcons>['name']; subtitle: string };
const groups: [string, BookPresentation['icon']][] = [
  ['GEN', 'leaf'], ['EXO', 'waves'], ['LEV', 'pillar'], ['NUM', 'tent'], ['DEU', 'script-text-outline'],
  ['JOS', 'sword-cross'], ['JDG', 'gavel'], ['RUT', 'barley'], ['1SA 2SA 1KI 2KI 1CH 2CH', 'crown-outline'],
  ['EZR NEH', 'wall'], ['EST', 'chess-queen'], ['JOB', 'weather-lightning'], ['PSA', 'music'], ['PRO', 'lightbulb-outline'],
  ['ECC', 'timer-sand'], ['SNG', 'heart-outline'], ['ISA', 'white-balance-sunny'], ['JER', 'message-text-outline'], ['LAM', 'water-outline'], ['EZK', 'eye-outline'], ['DAN', 'paw-outline'],
  ['HOS', 'heart-outline'], ['JOL', 'weather-pouring'], ['AMO', 'scale-balance'], ['OBA', 'terrain'], ['JON', 'fish'],
  ['MIC', 'scale-balance'], ['NAM', 'shield-outline'], ['HAB', 'message-question-outline'], ['ZEP', 'weather-sunset'],
  ['HAG', 'home-outline'], ['ZEC', 'eye-outline'], ['MAL', 'white-balance-sunny'],
  ['MAT', 'crown-outline'], ['MRK', 'run'], ['LUK', 'medical-bag'], ['JHN', 'white-balance-sunny'], ['ACT', 'fire'], ['ROM GAL', 'script-text-outline'],
  ['1CO 2CO EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM', 'email-outline'],
  ['HEB', 'cross'], ['JAS', 'hand-heart-outline'], ['1PE 2PE', 'anchor'], ['1JN 2JN 3JN', 'heart-outline'],
  ['JUD', 'shield-cross-outline'], ['REV', 'book-open-page-variant'],
];
const subtitles: Record<string, string> = {
  GEN: 'Beginnings and the Patriarchs', EXO: 'Deliverance and the Covenant', LEV: 'Worship and Holiness', NUM: 'Israel in the Wilderness',
  DEU: 'The Covenant Renewed', JOS: 'Entering the Promised Land', JDG: 'Israel’s Judges', RUT: 'Loyalty and Redemption',
  '1SA': 'Samuel and the Rise of Saul', '2SA': 'The Reign of David', '1KI': 'Solomon and a Divided Kingdom', '2KI': 'Kings, Prophets and Exile',
  '1CH': 'Israel’s History and David', '2CH': 'The Kings of Judah', EZR: 'Return and Restoration', NEH: 'Rebuilding Jerusalem', EST: 'Courage and Deliverance',
  JOB: 'Suffering, Faith and Wisdom', PSA: 'Songs and Prayers', PRO: 'Wisdom for Daily Life', ECC: 'Reflections on Life’s Meaning',
  SNG: 'Song of Songs · Song of Solomon', ISA: 'Judgment, Hope and Salvation', JER: 'Warnings and a New Covenant', LAM: 'Lament for Jerusalem',
  EZK: 'Visions of Judgment and Renewal', DAN: 'Faith in Exile and Visions', HOS: 'Faithful Love and Restoration', JOL: 'The Day of the Lord',
  AMO: 'Justice and Righteousness', OBA: 'Judgment on Edom', JON: 'Mercy for Nineveh', MIC: 'Justice, Mercy and Hope',
  NAM: 'The Fall of Nineveh', HAB: 'Questions of Faith and Justice', ZEP: 'Judgment and Restoration', HAG: 'Rebuilding the Temple',
  ZEC: 'Visions of Restoration', MAL: 'Covenant Faithfulness', MAT: 'The Gospel According to Matthew', MRK: 'The Gospel According to Mark',
  LUK: 'The Gospel According to Luke', JHN: 'The Gospel According to John', ACT: 'The Acts of the Apostles', ROM: 'Faith, Grace and Righteousness',
  '1CO': 'Life Together in Christ', '2CO': 'Ministry, Weakness and Grace', GAL: 'Freedom in Christ', EPH: 'Unity and Life in Christ',
  PHP: 'Joy and Faithfulness', COL: 'The Supremacy of Christ', '1TH': 'Faith, Hope and Christ’s Return', '2TH': 'Steadfastness and Christ’s Return',
  '1TI': 'Guidance for Church Life', '2TI': 'Perseverance in the Faith', TIT: 'Faith and Good Works', PHM: 'Forgiveness and Reconciliation',
  HEB: 'Christ and the New Covenant', JAS: 'Faith in Action', '1PE': 'Hope amid Suffering', '2PE': 'Growth and Faithfulness',
  '1JN': 'Love, Truth and Assurance', '2JN': 'Walking in Truth and Love', '3JN': 'Hospitality and Faithfulness', JUD: 'Contending for the Faith',
  REV: 'The Revelation of Jesus Christ',
  TOB: 'Faithfulness and Providence', JDT: 'Courage and Deliverance', WIS: 'Wisdom and Righteousness', SIR: 'Wisdom for Faithful Living',
  BAR: 'Exile, Repentance and Hope', '1MA': 'The Maccabean Revolt', '2MA': 'Faith and Resistance',
};
export function bookPresentation(id: string, section?: string): BookPresentation {
  const key = id.toUpperCase();
  return { icon: groups.find(([ids]) => ids.split(' ').includes(key))?.[1] ?? 'book-open-variant', subtitle: subtitles[key] ?? section ?? 'Select a Chapter' };
}
