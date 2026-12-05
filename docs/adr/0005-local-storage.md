# ADR 0005: IndexedDB behind a small interface for all on-device data

**Status:** accepted. Profile, attempts and the session log live in IndexedDB (`LocalStore` interface, `IdbStore` implementation, in-memory IndexedDB in tests). It works unchanged in Electron and in the Android WebView with no native plugin.

**Risk and exit:** Android can clear WebView storage under extreme storage pressure or when the user clears app data. If device testing shows data loss, switch the implementation to an SQLite plugin behind the same interface and add an export/import file.

**Rules:** schema changes bump `DB_VERSION` and add an upgrade branch that preserves data; every attempt records its case, scoring-rules and simulator versions; the privacy notice says local data is not encrypted by the app. See docs/LOCAL_STORAGE.md.
