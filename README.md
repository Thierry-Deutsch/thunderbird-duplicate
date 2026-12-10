# Address Deduplicator (Thunderbird)

Thunderbird add-on (Manifest V3, Thunderbird 128+) that removes duplicate addresses.

- **Compose window**: the "Dedupe" button removes duplicate recipients across To / Cc / Bcc (case-insensitive, display name ignored; first occurrence wins: To > Cc > Bcc).
- **Manager page** (main toolbar button): scans address books, previews, then removes duplicate mailing-list members and, optionally, duplicate contacts (same e-mail).

## Install
Package and load:

    zip -r address-deduplicator.xpi manifest.json *.js *.html icon.svg

Add-ons Manager → gear → *Install Add-on From File…*, or *Debug Add-ons* → *Load Temporary Add-on* → `manifest.json`.

## Test
    node tests/dedupe.test.js
