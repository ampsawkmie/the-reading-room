# The Reading Room
An iPhone-first, local-first personal book catalogue. Version 0.2.13.

## Install
Open the GitHub Pages site in Safari on iPhone and use Share → Add to Home Screen. Use the installed icon for the actual catalogue. Safari and the installed app can have separate local storage. Local data from a preview or another origin is not automatically transferred.

## Private backup
The public app repo contains only code. Book data lives locally or in a separate private repository named `the-reading-room-data`. Keep GitHub Pages disabled on that data repository. Create it with a README, generate an expiring fine-grained access token limited to that repository with Contents read/write, and enter it **only in the installed app** under More → Connect GitHub. The token remains in session memory; reconnect after closing the session. No token or private library data is committed to the public repo.
Connect & check, then Back up now. Confirm the successful read-back, then review and restore the remote backup. On a new install, restore existing backups before writing; the app refuses to overwrite a different remote SHA or a public repository. Use a separate JSON export in Files/iCloud Drive too. Local-only and unsynced offline changes can be lost if the app is deleted. The two active libraries have separate snapshots.

## Features
Persistent catalogue, ISBN lookup using Open Library (manual fallback), reading status, favourites, shelves, search, batch editing, reading queue, wishlist, recoverable deletion, CSV import/export and checksummed JSON backup and restore. Live camera scanning is planned. No real GitHub account token is included in source or tests.

## Tests
Run `node --test tests/core.test.cjs`.

## Version 0.2.2
More → Library mode includes a separate Niece’s library. All three library modes keep independent catalogue records, reading status, queue, wishlist, deleted books, and recovery files. Existing personal/sample backups retain their original paths. The niece’s backup uses `reading-room-niece-backup.json` in the same private data repository. Switch to the intended library before connecting and importing. The app never sends a personal catalogue into the niece’s backup. Add → Paste book titles supports one title per line, with optional author after a vertical bar.

## Version 0.2.3
The sample library is no longer available in the app; existing sample data and backup files are retained. More → Libraries → Rename libraries lets you choose two private names. Names are persisted locally and in each library’s next verified private backup; previous backup formats, filenames and catalogue IDs remain compatible.

## Version 0.2.4
Library → Find book covers reviews likely cover matches using Open Library. Only titles, authors and ISBNs needed for lookup are sent; skip or correct uncertain editions. Existing covers are untouched. A book’s details also let you select a cover by ISBN or attach a compressed photograph; photographs stay on the device and in its private backups.

## Version 0.2.5
Allows the Open Library image service’s official Internet Archive image redirects and waits for previews to load before saving available matches.

## Version 0.2.6
Filter Missing covers to show only books without a cover. Search Google Books from a book detail, then paste a matching volume link to preview its cover without an account. Automatic Google Books searches require an optional user-supplied Books API key held only for the session. No key is in the public code or backup.

## Version 0.2.7
More → Update ISBNs & covers accepts a separate CSV containing Title, Author, ISBN, Cover and optional Note and Source columns. Matches only unique existing books. Fills blank ISBNs and missing covers; existing covers are opt-in replacements. Reading statuses, queues, favourites, notes and existing ISBNs are unchanged.

## Version 0.2.8
Home begins with partly read books. Each library has independent colour preferences (Oxblood, Indigo, or Forest), saved privately. Metadata updates can offer an alternate cover if the first image is unavailable; see the preview before confirming.

## Version 0.2.9
The catalogue is redesigned with a compact search toolbar, a filter sheet for reading status, subject, location, sort and missing covers, visible active filters, and an options sheet for adding books, bulk selection and cover updates. No catalogue or backup data is migrated.

## Version 0.2.10
Refined the inline catalogue search icon alignment.

## Version 0.2.11
Grouped shelf view (author, subject, series, location); optional series metadata; daily rediscovery and shuffle; long press/right-click book actions; collection portrait; batch ISBN camera, image and paste intake with duplicates excluded from the preview; backup health for both independent catalogues. Camera frames and uploaded barcode photos are decoded locally (native BarcodeDetector if supported, EAN-13 scanline fallback otherwise). Only the chosen ISBNs are sent to Open Library for bibliographic lookup. Physical camera performance depends on lighting, angle, device and browser; paste ISBN is always available. Existing backups remain compatible; series is optional.

## Version 0.2.12
Aligned all three library view controls inside the segmented selector; the shelf icon now uses matching line artwork. No data changes.

## Version 0.2.13
Top library badge opens a direct two-library switcher, the Night palette is saved independently per library, cover images cache locally via a bounded service-worker cache, and book details now focus on artwork and reading actions. More → Install & offline → Keep covers offline warms saved cover links (up to 240 across the device, subject to browser storage quota). Embedded cover photos remain in backups; downloaded external covers do not. Existing catalogue, backup checksums and privacy safeguards remain intact.
