# Address Deduplicator (Thunderbird)

Thunderbird add-on (Manifest V3, Thunderbird 128+) that removes duplicate addresses.

- **Manager page** (button in the Address Book toolbar): scans address books, previews, then removes duplicate mailing-list members and, optionally, duplicate contacts (same e-mail).

## Install
Package and load:

    zip -r address-deduplicator.xpi manifest.json *.js *.html icon.svg

Add-ons Manager → gear → *Install Add-on From File…*, or *Debug Add-ons* → *Load Temporary Add-on* → `manifest.json`.

## Test
    node tests/dedupe.test.js
