# Changelog

## Unreleased

### Batch 1 districts and submission guidance
- Panchmahal, Ahmedabad, Vadodara, Surat, Rajkot, Gandhinagar and Vav-Tharad populated from official pages (talukas, offices, PINs, village lists where published).
- "Where and how to submit" guidance on authority cards and the letter preview; Gujarat (₹20) and Central (₹10) RTI kept apart.
- Escalation tiers and wait times follow Blueprint section 04.
- Anonymous filing offered only for GPCB and the NGO; Paryavaran Mitra is phone and email only; PIN 382445 routes to GPCB Ahmedabad East.

### Changed
- Directory data moved from the JS bundle to split static JSON in `public/data/`, loaded on demand by `src/utils/dataLoader.ts` (only the selected district is downloaded).
- Contacts, addresses and check dates aligned with the Blueprint; unsupported details removed or marked `needs_review`.
- Helplines removed from the legal Acts cited in letters.
- Gauchar 90-day trigger now names the TDO.

### Added
- `npm run validate:data` schema validator, and tests for the loader and data integrity.
- Loading skeleton and offline retry card.

### Security
- Anonymity is no longer switched off silently when the recipient office requires identity.
- CSV export of outdated-contact flags neutralises spreadsheet formulas.
