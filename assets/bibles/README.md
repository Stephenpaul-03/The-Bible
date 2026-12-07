# Optional World English Bible starter

`web.json` contains the 66-book World English Bible, stable 2020 text edition, converted from the official `engwebp_usfm.zip` distribution retrieved on 2026-12-03:

- Source: https://ebible.org/Scriptures/engwebp_usfm.zip
- Edition: https://ebible.org/details.php?id=engwebp
- Public-domain declaration: https://worldenglish.bible/

World English Bible is an eBible.org trademark. The source's scripture wording is retained. USFM word attributes/formatting markers are removed from displayed text, paragraph boundaries are mapped to verse starts, and footnotes/cross-references are stored separately. Front matter, glossary and source publishing styles are excluded. The corpus has 66 books, 1,189 chapters and 31,103 numbered verse entries, including note-only variant entries. There is no automatic installation or network download at runtime.

To reproduce: extract scripture `.usfm` files (those containing `\\c` chapters), order by numeric filename prefix, concatenate, and call `parseBible(source, 'World English Bible')`. Set metadata to that in `web.json`; export through the native JSON serializer. Source files are not app dependencies.
