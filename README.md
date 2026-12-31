# The Reading Room
An iPhone-first, local-first personal book catalogue. Version 0.2.1.

## Install
Open the GitHub Pages site in Safari on iPhone and use Share → Add to Home Screen. Use the installed icon for the actual catalogue. Safari and the installed app can have separate local storage. Local data from a preview or another origin is not automatically transferred.

## Private backup
The public app repo contains only code. Book data lives locally or in a separate private repository named `the-reading-room-data`. Keep GitHub Pages disabled on that data repository. Create it with a README, generate an expiring fine-grained access token limited to that repository with Contents read/write, and enter it **only in the installed app** under More → Connect GitHub. The token remains in session memory; reconnect after closing the session. No token or private library data is committed to the public repo.
Test with Sample library first. Connect & check, then Back up now. Confirm the successful read-back, then review and restore the remote backup. On a new install, restore existing backups before writing; the app refuses to overwrite a different remote SHA or a public repository. Use a separate JSON export in Files/iCloud Drive too. Local-only and unsynced offline changes can be lost if the app is deleted. Sample and personal libraries have separate snapshots.

## Features
Persistent catalogue, ISBN lookup using Open Library (manual fallback), reading status, favourites, shelves, search, batch editing, reading queue, wishlist, recoverable deletion, CSV import/export and checksummed JSON backup and restore. Live camera scanning is planned. No real GitHub account token is included in source or tests.

## Tests
Run `node --test tests/core.test.cjs`.
