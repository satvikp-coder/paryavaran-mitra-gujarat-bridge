# Data collectors

Python 3 scripts that turn official pages into `public/data/`. They need `curl` and `pdftotext`
on the PATH. Downloaded pages are cached in `.cache/` (ignored by Git); delete it to refetch.

Run from the repository root with `python -I`.

| Script | Use |
| --- | --- |
| `web.py` | Fetch and parse a page (cached) |
| `common.py` | Shared helpers: record builders, village rows, Gujarati transliteration |
| `verify.py <repo>` | Check every phone, email and address appears on its cited page |
| `engine.py` | District collector shared by the batch configurations |
| `batch2.py <repo>` | 13 Central, North Gujarat and Kutch districts; merges into current data |
| `batch3.py <repo>` | 14 Saurashtra and South Gujarat districts |
| `batch1_gaps.py <repo>` | Rajkot gram panchayat lists |
| `register.py <repo> <batch>` | Add new sources (`batch2`, `batch3`, `batch1-gaps`) to `dataIntegrity.test.ts`. It does not merge into a URL already listed |
| `batch1_build.py`, `batch1_curate.py` | Record of how Batch 1 was made. They expect the data as of commit `a8d850a`, so do not run them on current data |

After any run: `npm run validate:data` and `npm test`.
Never fill a gap by guessing. Leave the field empty or mark the record `needs_review`.

`audit_fixes.py <repo>` applies the statewide audit's verdicts (values printed on official pages that
cannot be right). Run it after any collector, then `npm run validate:data` and `npm run audit:data`.
