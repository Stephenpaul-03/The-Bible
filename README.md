# The Bible

An offline-first Bible reader for Android, iOS and web. Bring your own scripture in JSON, USFM, USX or Zefania XML, with the bundled World English Bible installed on first launch. No account, cloud synchronization, analytics, audio or AI services.

The current development milestone is the reading foundation (roadmap Phases 1–6). Home opens by default; Study, Home and Bible retain their agreed order. Home provides Continue Reading, three recent chapters and two recent Study entries; Study provides saved bookmarks, highlights and notes with collections and tags. Open Settings → Manage Bibles to install scripture.

V1 implementation and remaining device validation are tracked in the editable [V1 finish list](docs/v1-todo.md). Daily verses and devotionals are deferred for a January 2027 revisit.

## Reading foundation

- Neutral surfaces with Mono, Olive, Gold, Terracotta, Blue and Slate accents; Light, Dark and System application modes.
- Native SQLite with transactions, migrations, indexed chapter retrieval and FTS5 scripture search; IndexedDB with indexed book/chapter lookup on web.
- Independent, validated format adapters, metadata review, duplicate protection, import progress and atomic writes.
- Library metadata, default translation, native JSON export and confirmed deletion. Reading history survives translation removal.
- Grouped searchable books, actual installed chapter numbers, chapter modal and quick translation selection.
- Reader with previous/next and horizontal swipes, header chapter/translation selection, paragraphs or separate verses, headings, notes and cross-references.
- Bundled Lora or sans serif, font size, line and paragraph spacing, verse numbers, independent reader themes, distraction-free mode, native keep-awake and brightness, and verse actions for copying, sharing, bookmarks, highlights and notes.
- Persistent preferences and reading position. Resume is available from Bible after restarting; the app still lands on Home.

## Run and check

Use Node.js 22 and npm. Android development needs JDK 17 and the Android SDK; iOS needs macOS/Xcode.

```sh
npm ci
npm run check:release
npm run android
# Or:
npm run ios
npm run web
npm run build:web
```

`check:release` runs font verification, TypeScript, ESLint and tests, including format validation, SQLite migrations/rollback, IndexedDB persistence, chapter navigation, translation mapping, preference restoration and a full WEB import/export.

Run **Android Debug APK** on the feature branch to get an installable ARM64 development build. This branch also starts that workflow on push. Device testing and a production APK remain release gates. The GitHub Checks workflow runs on pushes and PRs.

## Pocket Metro

**This milestone needs a fresh native APK once:** it adds `expo-document-picker` for system file selection. SQLite, file-system, brightness and keep-awake modules must also exist in the host. The picker loads only when requested; an older host can still use the bundled starter and reader, while file import explains that a new APK is needed. Once the new host is installed, JavaScript-only updates retain Pocket Metro compatibility.

Run **Pocket Metro Bundle**, enter `feat/offline-reading-foundation` as `source_branch`, and download `the-bible-pocket-metro.zip`. The ZIP contains JavaScript, fonts/assets, metadata, asset map and public app configuration.

## Formats and architecture

See [Bible format](docs/bible-format.md), [milestone status](docs/reading-milestone.md) and [device checks](docs/testing.md).

| Location | Responsibility |
| --- | --- |
| `src/bible/model.ts`, `validation.ts`, `personal.ts` | Entities, validation, reference navigation and personal data rules |
| `src/bible/parsers/` | Independent JSON, USFM, USX and Zefania adapters |
| `src/bible/data/` | Repository contract, SQLite schema/migrations and web adapter |
| `src/bible/BibleProvider.tsx` | Application state and separate personal preference/history persistence |
| `src/bible/files*` | Platform file selection and export |
| `src/screens/`, `src/settings/` | Presentation and application navigation |
| `components/`, `theme/` | Existing shared controls, modals, adaptive layouts and visual language |

The web adapter performs bounded text filtering rather than FTS5 tokenization; search semantics may differ. A dedicated search screen is a later roadmap phase. Web data persists in browser storage; offline page loading depends on how the web build is hosted (there is no service worker in this milestone).

## Attribution

The optional WEB starter comes from the official [eBible.org USFM distribution](https://ebible.org/Scriptures/engwebp_usfm.zip). Scripture text is public domain; World English Bible is an eBible.org trademark. See [starter provenance](assets/bibles/README.md). Imported translations retain the user's supplied licensing metadata; the application does not supply copyrighted translations.

Derived from Tally by Stephen Paul. Application code: GPL-3.0-only. Figtree, Bebas Neue and Lora: SIL Open Font License. See [LICENSE](LICENSE), [NOTICE](NOTICE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
