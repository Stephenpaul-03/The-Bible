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
2. Home must be the landing page, with Study left and Bible right. Home and Study remain placeholders; Library is inside Settings. The component gallery remains available from Settings.
3. Open Manage Bibles, install the optional WEB starter in airplane mode, select it as default, browse grouped books, search for Psalms, and open chapter 150. Test back navigation, list scroll retention and chapter swipes across book boundaries.
4. Import native JSON, USFM, USX and Zefania files, including Tamil/other non-Latin scripture, verse bridges, notes, sparse chapters and alternative canon sections. Review metadata and notices. Duplicate IDs and identical scripture must fail without new records; a malformed/empty file must fail before writing.
5. Try a missing chapter when switching translations; current scripture must remain visible with an explanation. Compare two installed translations on both narrow and wide layouts. Their source numbering must remain intact.
6. Change reader theme independently of app mode, typography, spacing and verse numbers. Scroll halfway through a chapter, return to Books and Resume; force-close and restart the app, then Resume again. Check history.
7. Verify native brightness returns to its previous level after leaving Reader; device brightness should resume when selected. Keep-awake should release on navigation/backgrounding. Test horizontal swipes without interfering with vertical scrolling.
8. Export/reimport a translation, edit details, remove the default translation with confirmation, and delete the last Bible. The empty state and default fallback should be correct; personal history remains and becomes navigable after reimporting that ID.
9. Check keyboard, safe areas, small phones, portrait/landscape tablets, reduced motion, screen readers and large accessibility text. Browser storage depends on browser retention/quota; test a full corpus in a real browser.
10. Device and production-build acceptance are pending until observed; see `docs/reading-milestone.md`.
