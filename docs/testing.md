# Verification

Run `npm ci`, `npm run check:release`, and `npm run build:web` on a clean checkout. All fonts are included; no private assets are required.

## Manual review

- Install alongside Tally and verify its name and package identity are separate.
- Confirm the app opens on Page 1. Tap and swipe through Page 2, Page 1, and Page 3 and check each empty state.
- Open Appearance in Settings, choose each display mode, change an accent, and restart to confirm preferences persist.
- Check true black in dark mode, the heading-then-row reveal order, and the empty states in About and Support details.
- Check portrait and landscape tablets, split-window resizing, the left/right rail, and settings master/detail. Shrink a browser window to phone width.
- Use Android hardware back through settings details, settings, and the main screen. Check safe areas and keyboard clearance.

These checks do not imply cloud sync, user accounts, authentication, notifications, or product data persistence. Those are intentional additions for a future app, rather than inherited Tally behavior.

## Bible reading foundation

1. Install the new APK (needed once for `expo-document-picker`), then test future JS-only updates through Pocket Metro. On an older host, the optional starter/reader should work and Import Bible should explain the required rebuild rather than crash at launch.
2. Home must be the landing page, with Study left and Bible right. Home and Study remain placeholders; Library is inside Settings. Demo is no longer exposed in app navigation.
3. Open Manage Bibles, confirm WEB is installed on first launch in airplane mode, select it as default, browse grouped books, search for Psalms, and open chapter 150. Test back navigation, list scroll retention and chapter swipes across book boundaries.
4. Import native JSON, USFM, USX, Zefania XML, and thiagobodruk Bible JSON and XML. Include non-Latin scripture, verse bridges, notes, sparse chapters and alternative canon sections. Review metadata and notices. Duplicate IDs and identical scripture must fail without new records. A malformed or empty file must fail before writing.
5. Try a missing chapter when switching translations; current scripture must remain visible with an explanation. Confirm History and Compare controls are absent.
6. Change reader theme independently of app mode, typography, spacing and verse numbers. Scroll halfway through a chapter, return to Books and Resume; force-close and restart the app, then Resume again. Check the floating Resume action.
7. Verify native brightness returns to its previous level after leaving Reader; device brightness should resume when selected. Keep-awake should release on navigation/backgrounding. Test horizontal swipes without interfering with vertical scrolling.
8. Edit a translation, cancel deletion, then confirm deletion of the default translation while another is installed. Check that the remaining Bible becomes the default and its menu has no Delete action. Personal history should remain and become navigable after reimporting a deleted translation with the same ID.
9. Check keyboard, safe areas, small phones, portrait/landscape tablets, reduced motion, screen readers and large accessibility text. Browser storage depends on browser retention/quota; test a full corpus in a real browser.
10. Device and production-build acceptance are pending until observed; see `docs/reading-milestone.md`.

## Interface refinement checks

- Confirm the header abbreviation switches translations and Search slides open below the header. Book cards stay three across.
- Open Genesis and Revelation sheets; check book icons/subtitles, square cells filling each row, scrolling, last-read marking and close actions. The bottom reader chapter control must open the sheet.
- In a fresh install WEB must appear without asking. Delete it, restart, and verify it stays deleted. Existing libraries must be preserved when upgrading.
- In Manage Bibles, check the pinned full-width Import action, card menu, per-operation loading, rounded metadata fields, keyboard next/done focus, Save and slide confirmation.
- Check Reader Preferences grouping, grouped selectors, bounded steppers and device-brightness toggle before the custom brightness control.
- Tap/hold a verse to open the app menu; placeholders stay disabled. Choose System Text Selection, then hold text to invoke native selection. Exit selection and change chapters.
- Verify fullscreen hides and restores the native status bar; inspect keyboard and safe-area behavior on Android/iOS.

## Grid, header and library follow-up

- Confirm three book cards per row at phone widths, centered with equal left/right gutters, including large text settings. Chapters use five equally sized square cells per row; the final partial row keeps the same cell size.
- Switch Study/Home/Bible rapidly by tap and swipe. Titles sit at the same vertical position, type out/in, and Settings stays at the far right. Disable animations and confirm titles update immediately.
- Import Bible opens a short introduction sheet; Choose Bible File opens the picker after the sheet closes. Test cancel, valid/invalid files, and review/install.
- Tap a translation icon or Choose Icon in its menu. Pick an icon, restart, and confirm it persists independently for each translation. Existing saves without icon preferences must still restore reading data.
- Confirm the default badge sits beside abbreviation/language; use Make Default in another translation’s menu and confirm the badge moves.

## Responsiveness and motion follow-up

- Open a book/chapter from the sheet, Resume, next/previous and chapter selection. Verify cached adjacent chapters have no spinner flash, and uncached/error/missing chapters never show stale scripture. Cold loading uses the scripture-line skeleton.
- Scroll, immediately background/restart, and verify the saved offset. Check that a new reading reference updates Resume with the full book/chapter label. Switch main tabs and confirm Resume animates out without blocking touches.
- Verify book/translation-card and scripture-group stagger, reduced motion, tight header/first-section spacing, and a single selected verse. Outside tap must clear selection as the menu exits; the menu stays at the left gutter for verses tapped near either edge.
- Open Reader Preferences repeatedly: content should appear with the sheet without a second stagger wait. Check grouped buttons and steppers.
- Confirm Interface is absent; AMOLED has a separate card, followed by Animations, accents and tablet-only rail position. Phone layouts must not show rail settings. Check individually colored Settings icons in light/dark themes.

## Study acceptance

- On a fresh/updated install, Home stays the default. Switch to Study; verify the selected header shows its icon/title and the two inactive icon tabs remain accessible. Tap all three quickly, with animation on/off and large text. Check curved connections, equal gutters and Settings access.
- Bookmark, highlight and write a note from a verse menu. Copy/share includes the reference and translation. Change highlight colour, edit a note, assign multiple collections/tags, force-close and restart. Marks and entries must persist.
- Create/rename/delete collections and tags; confirm duplicate names are rejected and deleting labels keeps saved items. Search text, notes, references and label names; combine filters and check each sort.
- Open bookmark/highlight cards and the note editor’s Open Verse action. Confirm the saved verse is marked and its paragraph scrolled into view; paragraph/verse layouts, font sizes, annotations and sparse/bridged verse numbers need checking.
- Remove a translation, reopen Study and edit the retained note. Scripture-opening actions must be unavailable; reimport the same translation ID and check opening again.
- Test slide-delete cancellation/confirmation, saving errors with storage unavailable, keyboard clearance, editor cancellation, large note text, portrait/landscape and screen-reader tab labels.

## Portal and swipe regression checks

- Open Reader Preferences from both Settings and Reader; open Settings → Collections & Tags, Study filters, note/highlight/bookmark editors and label inputs. No BibleProvider/StudyProvider error should occur. Application data providers must remain above PaperProvider’s portal host. This fix needs a JS bundle update only.
- Begin a swipe from Study toward Home and hold at several fractional positions. Study header cards must disappear in first/second/third order without waiting for release. Reverse/cancel and confirm exact restoration. Swipe toward Study and confirm progressive reappearance. Settings must remain fixed and usable.
- Check all three empty Study sections and filtered-empty results: the message must sit in the centre of the remaining content viewport.
- Dismiss upward/downward menus by outside tap, back and action. Options must stagger out in reverse entrance order, keeping the menu mounted until the last option finishes. Reduced motion must dismiss immediately.
- Scroll to the final Bible book: the last row must clear the floating Resume action with a visible gap.

## Label editors, startup and testament selector

- Cold-launch repeatedly: the first visible pager frame and header must be Home, without a Study flash. Swipe to Study and change sections rapidly; the three widths must stay within their row and labels must not resize during expansion.
- Manage Collections & Tags: Create buttons share each heading row. One search filters both boxes; each box displays three rows and scrolls independently. Collections use two cards per row and tags use labels. Empty states are centered in each box. Tapping a label opens its keyboard-aware bottom sheet, with Delete and Close in the header; cards have no separate edit/delete buttons. Check duplicate-name errors, cancellation and failed-save retries.
- Focus the management search, then create/edit a label. New labels focus their name field after the opening animation; editing waits for a tap. one modal owns keyboard movement. From a note, open each header picker and ensure the unsaved note remains intact when selecting existing labels. Creation/management belongs in Settings.
- Open Bible: the header contains a sliding Old/New Testament selector. Only the selected option expands. Test taps, drag, cancelled drag, universal book searching across all sections, return from Reader and translation switches. Custom canon sections must remain selectable.

## v9 Bible and label acceptance

- Traverse Home → Old Testament → New Testament and reverse using page swipes. From New Testament, the first back swipe changes to Old Testament; the next returns Home. Short drags cancel, fast flicks settle, and a single swipe changes only one section. Custom canon sections remain reachable.
- Hold and reverse a Home/Bible swipe: the two testament header cards must stagger with the finger; Settings stays fixed. Their layout must not jump when the page settles. Labels read Old Testament/New Testament, and list section headings are absent.
- Search Genesis while New Testament is selected and Revelation while Old Testament is selected. Both must appear. An unmatched query shows the centered illustrated empty state. Clear/close search to restore the selected section. Long book names remain on one shrinking line.
- On phones and tablets, create/edit collection/tag sheets stay at the bottom, clear the keyboard, and scroll on small/landscape screens. Slide-confirm deletion removes the grouping without removing saved entries. Cancel leaves the label unchanged.

## Compact study assignment and menu dismissal

- Open a sort, saved-item, translation or verse menu. Tap another control, scroll outside the menu, swipe the page or switch tabs: the menu must stagger out and the original touch must still work. Tapping a menu option must execute it once after exit. Escape/back and reduced motion must still work. Rapidly open another menu; only one should remain open, and dismissing must not steal focus from the new control.
- Note/highlight/bookmark editors show compact Collections and Tags buttons below the title, with selected counts. Lists/search stay hidden until a picker opens. Select/clear multiple labels, close and reopen each picker, and check text/colour edits remain intact. Parent keyboard movement pauses through the child sheet's exit. Save persists the entire draft; cancelling the main editor persists nothing.
- In Settings → Collections & Tags, use common search, create/rename/delete each kind, cancel deletion, and restart. Deletion keeps saved notes/verses and removes only their label association. Study no longer has an Organise management action, and assignment sheets contain no creation/edit/delete actions.

## v11 Home and collection/tag pages

- Fresh launch lands on Home. Verify Start Reading and its saving explanation; browse a Bible, read/scroll a chapter, return Home, and resume the stored position. Restart offline and confirm the preview/reference and position. Removing the last-used translation must show a useful Start Reading fallback.
- Read/revisit four chapters and change translations. Recent Chapters shows three distinct installed references in newest order without duplicates from repeated offset saves. Recent Study uses last edit time, shows at most two entries, and allows editing retained notes after their Bible is removed.
- Settings → Collections & Tags shares the Settings/Manage Bibles header. Search is initially hidden; its header action slides it into the content. Each page searches independently; close Search to restore that page's complete list.
- Tap Collections/Tags or drag the content and hold/cancel/reverse. The bottom indicator follows the drag. The toggle and full-width Create action stay together at the bottom, with Create underneath. Lists scroll above them; check keyboard, large text, landscape and safe areas.
- Create and edit collections with icons, and tags with icons/colours, using the entity sheet. Check the preview, name validation, keyboard, Save/Cancel, header Delete/Close and slide confirmation. Restart and inspect both the management pages and assignment pickers. Upgrade existing Study data without losing labels, saved content or assignments.

Automated release checks: 97 passing tests, including Home ordering/deduplication, removed translations, label appearance restoration, retained assignments, and rejected malformed appearance edits. Phone and browser visual testing remains required; the local browser wrapper could not launch because its Chromium binary is absent.
