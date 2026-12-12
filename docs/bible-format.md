# Bring Your Own Bible format, version 1

Native JSON is the lossless application interchange format. UTF-8 files up to 64 MiB are accepted. There is no mandatory canon or book-count check: partial translations are valid and explicitly reviewed before installation.

```json
{
  "format": "the-bible",
  "version": 1,
  "id": "my-translation",
  "name": "My Translation",
  "abbreviation": "MT",
  "language": "en",
  "canon": "custom",
  "versification": "source",
  "license": "Attribution and source license",
  "books": [{
    "id": "GEN",
    "name": "Genesis",
    "section": "Old Testament",
    "chapters": [{
      "number": 1,
      "verses": [{
        "number": "1",
        "text": "Scripture text from your source.",
        "paragraph": true,
        "heading": "An optional heading",
        "annotations": [{"kind": "footnote", "text": "Optional note"}]
      }]
    }]
  }]
}
```

Metadata strings are required except `license`; lengths must be 1–2,000 characters. Book IDs must be unique within the translation. Use standard USFM IDs (GEN, PSA, JHN, etc.) when applicable so translation switching can match references. Custom canon books may use other stable IDs. Sections and book order come from the file.

Chapter numbers must be positive integers, unique and increasing. Only actual supplied chapters appear in the picker. Verse labels are strings: numeric, suffixed (`3a`) or bridged (`3-4`). Labels must be unique per chapter. Text is required, except a note-only verse may have empty text plus annotations to preserve a source textual-variant marker. Annotations accept `footnote` or `crossReference`. Gap warnings do not assume a fixed canon or particular chapter/verse counts. A missing end portion cannot be detected without an external manifest; review source completeness yourself.

`paragraph`, `heading` and `annotations` are optional. Headings begin a new rendered paragraph. Non-text markup is not rendered as HTML. Cross-references are displayed as source text; interactive linking belongs to the study/search work.

## Other formats

- JSON: the native format above and the thiagobodruk format below.
- thiagobodruk Bible: import an individual translation from the repository’s `json` or `xml` folder. JSON uses book arrays with `abbrev`, `name`, and `chapters`. XML uses `<bible>` with `<b>`, `<c>`, and `<v>` elements. The importer preserves book order, localized names, and chapter and verse numbering, and maps known book abbreviations to USFM IDs. Blank entries are skipped while subsequent entries keep their source numbers. Filenames such as `en_kjv.json` prefill the language and edition code. The translation catalog and book-name index are reference files. [Upstream formats and licensing](https://github.com/thiagobodruk/bible#how-the-files-are-structured)
- USFM: one or more `\\id` books, chapter/verse markers, paragraph and heading markers, inline character formatting, notes and cross-references. Word attributes and alignment milestones are omitted from reading text. Figures are omitted. No ZIP or folder import is implied.
- USX: `<usx>` XML, book/chapter/verse milestones, paragraph headings, inline text, notes and references. Both start-only verse markers and USX 3 end milestones are supported.
- Zefania: `<XMLBIBLE>` with `<BIBLEBOOK>`, `<CHAPTER>`, `<VERS>`, inline `<STYLE>`, captions and notes. Standard numeric book IDs 1–66 map to USFM IDs; other identifiers are preserved. If a source uses another numeric convention, convert to native JSON with explicit IDs before comparing translations.

Formats are detected from contents, independent of filename. XML declarations are accepted; DTD/entity declarations are rejected. These adapters preserve supported reading content, not every publisher's layout or every advanced markup extension. Review import notes and check representative chapters when using an unfamiliar source.

USFM/USX files often contain a single book. A single-book import stays a separate translation; combining folders/archives or merging book imports is not implemented. Convert or combine a full translation into one supported file before installation. Missing language/canon metadata is shown as `und`/`custom` for review.

## Integrity and ownership

All parsing and validation happen before storage. A SHA-256 fingerprint of book IDs and chapter/verse scripture content detects duplicate scripture even after metadata changes. A matching translation ID is also rejected. Native writes run in an exclusive SQLite transaction; browser writes run in one IndexedDB transaction across translation, book and chapter stores. Both commit everything or nothing.

Scripture and personal data have independent storage. Deleting a Bible removes its text and search index, preserves history, and selects another default if needed. At least one installed Bible must remain. Reimporting the same ID reconnects preserved reading references. Back up valuable source files before clearing app/browser data.

Comparison matches book ID and chapter. It does not infer alignments across different versification systems; both chapters retain their own numbering.
