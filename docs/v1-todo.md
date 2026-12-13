# V1 finish list

Scope agreed: 7 December 2026. Revisit additional features in January 2027.

Implementation is included in v11 and merged into `main`. Automated release checks and exports pass; unchecked items below require device/visual validation.

## V1 polish

- [x] Create a new app logo and use it on the splash and welcome screens.
- [ ] Fix remaining UI bugs identified through device testing and the screenshots Stephen will supply.

Add app screenshots to the release README when available, and use them to document the specific UI issues.

## Home

Keep Home as the default landing page and retain Study → Home → Bible navigation. Use the existing shared header, Settings action, rounded cards, accents and motion controls.

- [x] Add Continue Reading as the main card, showing book, chapter, translation and a short passage preview. Resume the saved reading position through the existing Reader/cache flow.
- [x] Show Start Reading when there is no reading position, with a useful route into the installed Bible. Handle a missing translation without opening stale scripture.
- [x] Add Recent Chapters: up to three distinct recent chapters, newest first, using the existing persisted history. Show the book, chapter and translation; tapping opens Reader. Repeated position saves must not fill the list with duplicate chapters.
- [x] Add Recent Study: up to two recently updated notes, highlights or bookmarks. Reuse the existing Study opening/editing behaviour, including retained entries whose translation was removed.
- [x] On a fresh install, show the Start Reading introduction and explain how to save verses/notes. Reveal recent sections only when there is relevant activity.
- [x] Keep Home offline and responsive. Available cards appear independently; any required loading or error state belongs to its own card. Respect reduced motion, large text and safe areas.

## Collections & Tags in Settings

- [x] Match the screen header to the other Settings pages: shared treatment, title typography/alignment, spacing and safe-area handling.
- [x] Split Collections and Tags into two pages within this screen. Support toggle selection and horizontal swipes, with selection/animation kept in sync.
- [x] Move Search into the header. Start with the search field hidden; pressing Search slides it down below the header, following Tally's category-page behaviour. Default search scope: the active page.
- [x] Pin the page toggle and a full-width Create button to the bottom. Create sits below the toggle and creates the selected entity type. The list scrolls above both controls, with keyboard and bottom-inset clearance.
- [x] Add collection icon customisation and tag icon plus colour customisation. Reuse the existing entity-edit layout for these entities only.
- [x] Persist icon/colour choices with safe defaults for existing labels. Preserve names, identifiers, assignments and saved notes/highlights/bookmarks when upgrading.
- [x] Retain the existing edit bottom sheets, header Delete/Close actions, slide confirmation, shared data logic and centered empty states. Retain two-column collections and tag labels within their respective pages.

## Finish and verify

- [ ] Verify Home on a fresh install, existing data, restart, offline use, removed translations and empty Study/history.
- [x] Verify recent-item ordering/deduplication and unsaved note preservation with automated tests. Reader reference/position behaviour is implemented; confirm physical scrolling restoration on-device.
- [ ] Verify Collections/Tags tap, swipe, cancelled swipe, search reveal/dismissal, bottom controls, keyboard handling and appearance persistence in light/dark modes.
- [ ] Check phone/tablet layouts, large text, reduced motion and safe-area spacing. Confirm outside touches/navigation still dismiss menus without consuming the intended action.
- [x] Run the required release checks (`npm run check:release`) and platform exports. Add targeted tests for new Home selection/data rules and label metadata migration where needed.
- [x] Commit and push the completed implementation, then produce the next Pocket Metro bundle for phone testing. Mark only verified work complete.

## January 2027 revisit — outside V1

- Daily verses and their source/calendar behaviour.
- Heartlight or another permitted daily devotional feed. Heartlight is the current preference, not an approved integration.
- Downloadable devotional packs and an optional separate GitHub content repository. Resolve reusable content, attribution, permissions and distribution before selecting content.
- Further Home features only after using the simple personal dashboard.

Do not add daily content, online services, accounts, audio or new native dependencies as part of this finish list. The January date is a roadmap revisit, not a scheduled reminder.

Validation note: all 97 tests pass. Local browser smoke testing was attempted but could not launch because the installed Chromium wrapper has no browser binary. No device/visual checks are marked complete.
