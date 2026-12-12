# Reading foundation milestone

Branch: `feat/offline-reading-foundation`, based on latest `main` at development start.

## Reader interface refinement

- Three-column book cards with scripture-themed icons, header translation abbreviation, collapsible search and the existing floating Resume action.
- Adaptive square chapter cells in a sheet with a book icon, subtitle and right-hand close action.
- WEB seeds an empty library once on first launch. Subsequent launches preserve deletion and existing libraries; failed initialization can retry.
- Compact translation cards, pinned Import Bible action, operation-specific progress, keyboard-aware metadata fields and slide-to-delete confirmation.
- Reader preferences precede Appearance, use shared sliding toggles and centered number steppers, and group typography/layout/display controls. All accents and support destinations are restored. Demo is removed from app navigation.
- Reader translation picker sits beside appearance; both chapter controls open the chapter picker. Fullscreen hides the status bar. History and comparison controls/modals are removed.
- Verse selection opens the shared app dropdown. Study actions are disabled placeholders. System Text Selection enables native selectable text; the user must then hold the text to open the OS menu. No native dependency was added for programmatic selection-menu control.

## Reader responsiveness and motion follow-up

- Book catalogue and a bounded set of chapters are cached; identical in-flight reads are shared. Chapter selection starts fetching during sheet exit; adjacent chapters prefetch after loading. Library changes invalidate caches.
- Warm chapter switches read synchronously from the cache, without clearing to a spinner. Cold reads show a pulsing scripture-line skeleton. This removes avoidable reads and blanking; device latency is not claimed without phone profiling.
- Scroll positions update a ref immediately and publish/persist after the debounce, avoiding full-screen rerenders for each scroll event.
- The reader toolbar no longer repeats the book/chapter label. The large chapter title and bottom chapter picker remain.
- Scripture groups stagger on entry (individual verses in verse layout, paragraphs in paragraph layout). Books and translation cards stagger without adding top padding.
- Resume includes book/chapter and stays mounted for its departure animation. Verse menus keep one selection, dismiss/clear outside, align to the left gutter, omit reference/clear actions and animate before unmounting.
- Reader preferences mount on demand, use standard grouped buttons and static group cards without the page-transition stagger wait.
- Interface is removed. Appearance owns a separate AMOLED card, Animations below it, all accents, and tablet-only rail placement below accents. Settings action icons have explicit individual colors.
- Shared main-header height and content top padding are reduced; bottom safe-area duplication in Library is removed.

## Implemented in this branch

| Phase | Implementation |
| --- | --- |
| 1 — foundation | Starter content cleanup, Study/Home/Bible navigation, Home landing, six offered accents on neutral surfaces, app modes, independent reader themes, Lora, shared modals and adaptive layouts |
| 2 — data | Dedicated models/repository, native SQLite transactions and schema versioning, indexed chapter retrieval, native FTS5 search, indexed IndexedDB adapter, source-defined canons and numbering, notes/references and separate personal storage; preview scripture removed |
| 3 — BYOB | File picker, native JSON, USFM, USX, Zefania XML, and thiagobodruk Bible JSON and XML. Imports include format detection, validation, gap notices, metadata review, progress, duplicate checks, and atomic writes. First launch installs the offline WEB starter. |
| 4 — library | Manage installed translations in Settings. Import, select a default, edit details, and confirm removal while another translation is installed. Removing a translation preserves history. |
| 5 — navigation | Source-driven grouped books and chapter counts, book search, shared scrollable chapter modal, actual available chapter numbers, last-read marker, translation switch and retained book-list scroll |
| 6 — reader | Stored scripture, previous/next and swipes, header pickers, exact reference mapping, paragraph/separate-verse layouts, headings/notes/references, quiet mode, Lora/sans, size/spacing/verse numbers, native awake/brightness, persisted position/preferences, resume and saved reading history (history/comparison UI removed) |

## Validation completed

- Font check, TypeScript, ESLint and automated tests.
- Native SQL tests run the production migration/query code against Node SQLite through an Expo API harness. They verify atomic rollback, deletion cleanup, duplicates, indexed chapter retrieval, FTS search and reopening persistence.
- Web repository tests use fake-indexeddb and cover the same import/export/delete/reopen contract.
- Full optional WEB corpus validation and native import/export test: 66 books, 1,189 chapters, 31,103 numbered entries, including note-only variant entries.
- Real browser smoke check: WEB first-launch installation, grouped books/chapter picker, scripture rendering, Sepia/font change, reload to Home, and Resume restored the reading scroll position and appearance.
- Web, Android and iOS JavaScript exports are checked separately from native APK compilation.

These are implementation/automated-check results. Device behavior must still be validated before considering the installation milestone accepted.

## Open acceptance checks

- [ ] Install fresh Android APK; import from Android's file picker.
- [ ] Airplane-mode reading and starter installation after a cold start.
- [ ] Scroll, close/reopen, Resume; verify the saved location and reader settings on a physical device.
- [ ] Native brightness restoration, screen-awake lifecycle and horizontal swipe/vertical scroll interaction.
- [ ] iOS build/file picker/share sheet and native SQLite behavior on macOS/Xcode.
- [ ] Phone/tablet/landscape and accessibility review on actual devices.
- [x] Real browser starter-install/read/customize/reload/resume smoke check.
- [ ] Broader browser end-to-end interaction, storage quotas and offline hosting behavior.
- [ ] Large-import timing/memory on lower-spec phones. Host SQLite timing is not a phone performance claim.
- [ ] Production APK/signing verification in the release preparation phase.

## Deliberate boundaries

Generic JSON, ZIP/folder import and merging book files into an existing translation are not implemented. Import a complete combined source file or keep single-book imports separate. Advanced publisher-specific markup may require conversion to native JSON. Metadata and gap checks cannot prove full canon completeness without a manifest. Paragraph starts are represented at verse boundaries, so a paragraph break inside one verse is flattened.

Different canons/numbering can be stored, but cross-system verse alignment is not inferred. Comparison shows matching book/chapter IDs with source numbering and explicit missing-chapter feedback. Web text search uses filtering instead of FTS5, and the web build has no offline service worker.

## Later phases

Study bookmarks, highlights, notes, collections/tags and reader Copy/Share actions are implemented. Remaining later work includes verse images, dedicated scripture search, Home features, backup/restore/PDF, final branding, accessibility/device qualification and production release. Audio, accounts, cloud sync, AI, interlinear, Strong's and external commentary imports remain deferred.

## Study milestone

- Study replaces its placeholder with Bookmarks, Highlights and Notes. The header expands the selected icon/title and keeps the other sections as icon tabs, with rounded outlined shoulders joining the content panel. Home remains a placeholder.
- Cards include reference, scripture snapshot, translation, note/highlight and collection/tag labels. Notes open an editor; bookmarks/highlights open the reader at the saved verse’s paragraph with the verse marked. Missing translations remain readable as snapshots and require reimport to open scripture.
- Search includes note/scripture text, references and collection/tag names. Filters combine book, collection, tag and translation; sorting supports newest, oldest and biblical/source book order. Cards use a virtualized list.
- Collections and tags can be created, renamed, assigned and deleted. Removing a label removes associations only. Saved items use slide confirmation for deletion.
- Reader actions support copy/reference text, system sharing, bookmark, highlight colour and verse notes. Saved marks appear in the reader. Editors use keyboard-aware sheets and retain drafts on failed writes.
- Study uses independent versioned local storage and serialized durable writes. Scripture deletion never deletes Study data; corrupt data is not silently overwritten.
- Native keyboard, share sheet, exact-verse scrolling and the connected header need physical device acceptance.

## Label and header refinement

- Initial pager layout explicitly positions Home before UI-thread animated styles arrive. Study header cards stay hidden on the initial Home frame and share one selection timeline with fixed label measurement.
- Collection/tag creation and editing live in Settings → Collections & Tags and use dedicated keyboard-aware bottom sheets, with new-name focus after opening. Inline name fields are removed from management and item editors; Create actions sit beside the group headings.
- One search filters both label groups. Each group is bounded to three rows with independent scrolling; larger text scales row height. Parent form scroll implementations stay mounted while child editors take keyboard ownership.
- Bible’s header now offers an expanding testament slider; the list shows the selected section and resets to its top when switching. Source-defined custom canon sections are preserved.

### Study organisation follow-up

- Collections & Tags has a dedicated Settings route. Shared search, two-column collections and tag labels remain; creation, editing and slide-confirm deletion stay on this page. Study filters continue to use these labels.
- Saved-item editors use compact header buttons showing assignment counts. Selection-only bottom sheets preserve the unsaved note/highlight and return keyboard ownership after closing. Saving commits assignments with the entry.
- Overflow menus dismiss on outside touches without consuming the touch, page gestures and navigation changes, while preserving staggered exit. Opening a second menu dismisses the first.
