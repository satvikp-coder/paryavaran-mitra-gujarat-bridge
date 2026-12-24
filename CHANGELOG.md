# Changelog

## 2026-12-25 — Phase 2.4: data audit, offline app, volunteer sync

- Audited all 34 districts; withheld contacts that failed verification (wrong STD code, truncated, or repeated across talukas or districts).
- Legal text: SWM Rules 2026 replace the 2016 rules; the Section 19 notice is offered only on named letters to GPCB and states the Rule 11 requirements (Form IV, registered post).
- No taluka is pre-selected; a letter never asserts a place the citizen did not choose.
- Offline-first PWA with an offline indicator; 48px controls on phones.
- Volunteer gap CSV export, Google Sheets sync scaffold, Vercel and GitHub Pages configuration.
- Playwright end-to-end suite (`npm run test:e2e`).

## Unreleased

### Batch 3: all 34 districts
- The last 14 Saurashtra and South Gujarat districts populated from official pages; Rajkot gram panchayat lists added for seven talukas.
- `npm run check:links` audits every portal link without affecting the build.
- Print, copy, email, share and save stay off while the description is unedited sample text.
- Where a district has two regional offices and no published boundary (Kutch, Bharuch, Valsad), the citizen picks the office; known towns are pre-selected.
- Filling the sample no longer invents a village or time, and Ctrl+P does not print a blocked letter.
- Statewide audit fixes: contacts on the wrong officer or shared between districts removed or corrected; village lists re-read so names stay in their own taluka.
- Jamnagar, Junagadh and Surendranagar Municipal Corporations added; an unusable Kalavad mailbox and a truncated Bavla number removed.

### Village picker and Batch 2
- Searchable village field in the Authority Router (English, Gujarati and Hindi names; free text always allowed).
- 13 Central, North Gujarat and Kutch districts populated from official pages.
- A blank description now gives a placeholder and keeps print, copy, email, share and save off.
- Ranjitnagar listed under Ghoghamba only; the last `wa.me` link to a Paryavaran Mitra number removed.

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
