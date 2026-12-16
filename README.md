# The Bible

**Offline Bible reading and personal study.**

The Bible keeps your scripture, reading position and study notes together on your device. Start with the included World English Bible, or bring your own translation and make it your default.

Built for Android, iOS and web. No account, cloud sync or analytics.

<!-- App screenshots will be added here when supplied. -->

## Features

### Pick up where you left off

Home puts Continue Reading first, with your last book, chapter, translation and a passage preview. Recent Chapters brings back your last three distinct chapters, while Recent Study surfaces your two most recently updated notes, highlights or bookmarks.

Your reading position is saved between visits. If you're opening the app for the first time, Start Reading takes you straight to your Bible.

### Read your Bible, your way

- Browse books in a three-column grid, switch between testaments, or search book names across the whole translation.
- Open a book's chapter sheet and jump directly to a chapter.
- Move between chapters with the reader controls or a swipe, and switch translations from the reader.
- Choose paragraphs or separate verses, show or hide verse numbers, and adjust fonts, text size and spacing.
- Use light, dark, system or sepia reader themes, or enter distraction-free reading mode.

### Keep your study close

Tap a verse to bookmark it, highlight it, write a note, copy it or share it. Find saved material in Study, with search, filters and sorting.

Group your saved material into collections and tags. Collections have custom icons; tags have custom icons and colours. Manage them from **Settings → Collections & Tags**, then assign them from the compact pickers in saved-item editors.

### Back up what matters

Use **Settings → Backup & restore** to export bookmarks, highlights, notes and Bibles independently. Save one JSON backup or a ZIP containing separate section files. Selecting study items automatically includes collections and tags, including all assignments when an item has multiple tags.

Study backups store verse references and colours rather than scripture text; notes also include their note body. Restore previews the file before confirmation, merges with existing data and handles duplicate items and label identifiers. See the [backup guide](docs/backup.md) for restore rules and file details.

### Bring your own Bible

The World English Bible is installed automatically on first launch. Add other translations through **Settings → Manage Bibles**.

| Format | Files |
| --- | --- |
| The Bible JSON | `.json` |
| USFM | `.usfm`, `.sfm` |
| USX | `.usx` |
| Zefania XML | `.xml` |
| [thiagobodruk Bible](https://github.com/thiagobodruk/bible) | `.json`, `.xml` |

Imports are validated before installation. Review a translation's details, choose its icon, or make it the default. You can remove a translation while another Bible is installed. Removing a translation keeps your saved Study entries. Reimport that translation to open their scripture again.

See the [Bible format guide](docs/bible-format.md) for the JSON schema and supported import details. Only import and share translations you have permission to use.

### Make it comfortable

Choose light, dark or system appearance, an AMOLED dark option, accent colours and optional animations. Reader preferences are separate from the app theme. Compatible native builds also offer keep-awake and brightness controls.

## Getting started

1. On first launch, confirm your app language, import a Bible file or choose the included World English Bible, and pick an accent color. Then open Home.
2. Pick a book, then a chapter.
3. Tap a verse to save it or add a note. Open **Study** to return to your saved material.
4. Use **Settings** to change reading preferences, manage translations, or organise collections and tags.

Scripture, Study entries and preferences are stored locally. On web, data lives in browser storage; offline page loading depends on how the web build is hosted. The app does not currently include a service worker.

## Next up

- [ ] UI polish and bug fixes following device testing.

The [V1 todo](docs/v1-todo.md) tracks these tasks and remaining device checks. Daily verses, devotionals and downloadable devotional packs are deferred for a January 2027 revisit.

## Build and development

<details>
<summary>Run locally, build an APK or export a Pocket Metro bundle</summary>

Use Node.js 22 and npm. Android builds need JDK 17 and the Android SDK; iOS builds need macOS and Xcode.

```sh
npm ci
npm run check:release
npm run android
# Other targets:
npm run ios
npm run web
npm run build:web
```

`check:release` verifies bundled fonts, TypeScript, linting and tests. It covers Bible formats and storage, chapter navigation, reading preferences, Home history, Study persistence and label appearance.

In GitHub Actions:

- **Android Debug APK** builds an ARM64 development client. Run it manually from `main`.
- **Android Release Test APK** builds an optimized, standalone APK with bundled JavaScript and assets. No Metro server, EAS account or signing secrets are needed.
- **Pocket Metro Bundle** exports JavaScript, assets and app metadata. Set `source_branch` to `main`.

To get a release test build:

1. Open **Actions → Android Release Test APK → Run workflow**.
2. Leave `source_ref` as `main` for the latest app, or enter a branch, tag or commit. Use `arm64-v8a` for most current Android phones; choose `universal` to include all supported architectures.
3. Once the run succeeds, download `the-bible-release-test-<architecture>-<run number>` from **Artifacts**, unzip it and install the `*-test-signed.apk` file. The artifact also includes its SHA-256 checksum and R8 mapping, when generated, for debugging release-only issues.

This is a release-mode build signed with the development key for testing. Its application ID ends in `.releasecheck`, so it installs alongside the regular app with separate data. Use a proper release signing key for publication.

A Pocket Metro ZIP is an update for a compatible host, not an installable APK. The host must include this app's native modules, including SQLite, file-system, document picker, brightness and keep-awake support. Changes to native modules require rebuilding the host.

See [implementation notes](docs/reading-milestone.md) and [device testing](docs/testing.md) for architecture, validation and platform limitations. Android/iOS/web exports and automated checks pass; device visual, keyboard and gesture validation remains in progress.

</details>

### App interface translations

**Settings → App language** offers System, English (US), English (UK), Tamil and Hindi. The app saves this choice separately from the selected Bible translation.

Use [the US English dictionary](src/i18n/locales/en-US.json) as the reference when translating the interface. Keep its keys and placeholders such as `{language}` and `{appName}` as written, and translate the message values. Missing messages use US English. English (UK) uses this fallback for shared wording.

To add a language, put its JSON dictionary in `src/i18n/locales/`, add its code and display name in `src/i18n/language.ts`, and register its dictionary in `src/i18n/messages.ts`. The dictionaries cover Home, Bible browsing and reading controls, Study, Settings, and the Bible import and editing forms. Scripture, Bible translation metadata, and user-entered content come from their original sources.

## Credits and licence

Created by Stephen Paul, using the Tally application foundation.

Application code is licensed under **GPL-3.0-only**. The bundled World English Bible scripture is public domain; World English Bible is an eBible.org trademark. Imported translations retain their own licensing terms. Figtree, Bebas Neue, Lora, Noto Sans Tamil and Noto Sans Devanagari are bundled under the SIL Open Font License.

See [LICENSE](LICENSE), [NOTICE](NOTICE), [third-party notices](THIRD_PARTY_NOTICES.md) and [WEB provenance](assets/bibles/README.md).
