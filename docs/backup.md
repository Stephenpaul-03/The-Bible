# Backup and restore

Open **Settings → Backup & restore** to create or restore a local backup.

Choose Bookmarks, Highlights, Notes, and/or Bibles. Any study selection automatically includes all collections and tags, with their IDs, names, colours and icons. Every item's collection and tag arrays are preserved, including multiple tags per item.

- **One backup file:** selected sections in a versioned JSON document.
- **Separate section files:** one JSON document per selected category, packaged in a ZIP. Each study document includes its label dependencies, so it works by itself.
- Restore accepts one or more JSON files or ZIPs. A preview shows filenames, export time, size and section counts. Users choose sections again and slide to confirm before any writes.
- Files contain local data only. Preferences, reading history, resume state, cached Home content and onboarding state are excluded. Backups are ordinary unencrypted JSON/ZIP files saved through Android’s folder picker, the iOS share sheet, or a browser download. Cancelling the folder picker does not write a file.

## Portable study records

Study exports do not contain verse text or scroll offsets. For example, a highlight stores its canonical book/chapter/verse reference and colour, along with the source Bible ID, display metadata, item ID, dates, and collection/tag IDs. Only notes include the user's note body. Bible exports contain the complete normalized Bible, including its metadata, chapters and verses.

The format marker is `the-bible-backup`, version `1`. `sections` lists the category arrays present: `bookmarks`, `highlights`, `notes`, `bibles`. `collections` and `tags` must exist whenever any study category is present. Unsupported versions, broken label references, duplicate IDs and malformed Bibles are rejected before restore.

## Restore rules

Restore adds data and never clears unselected categories. It merges study items by type and canonical book/chapter/verse reference, including items edited in a different Bible. The newer edit wins; existing item IDs and all collection/tag links are retained. Colliding label IDs are remapped, and existing labels with the same name are reused. Repeating an import does not create duplicate study items.

Identical Bible content reuses the installed Bible and remaps incoming references to its ID. If an incoming ID belongs to different installed content, the incoming Bible receives a fresh ID; existing scripture is kept. New Bibles are installed transactionally, one at a time. If a later install or the final durable study write fails, newly installed Bibles are removed. The flow requires an installed Bible (as guaranteed by onboarding) so rollback can keep at least one Bible. If rollback itself fails, the error reports that some new Bibles remain and the import can be retried.

Study verse snapshots are rebuilt from locally installed Bibles during restore. If a source Bible is missing, references, note bodies and labels are still restored. Study cards display that same reference in the currently selected Bible, without translating or changing the user’s note. The saved source Bible remains available for recovery. If the selected Bible lacks the passage, the app explains why and offers a verified compatible Bible or the library for importing one.

Inputs are limited to 16 files and 128 MB in total; ZIP expansion is limited to 128 MB and 16 recognized root section files. Conflicting copies selected together must be imported separately. Native ZIP output uses stored entries because Hermes has no Web Workers; browser ZIP output can use worker compression.

## Validation

`npm run check:release` includes backup round trips, selective sections, dependency preservation, multiple tags, collision remapping, repeat imports, version validation, ZIP expansion bounds, missing-Bible restoration, write failures and rollback. Native SQLite and browser IndexedDB integration tests exercise restore through the real repositories and reopen the resulting data.
