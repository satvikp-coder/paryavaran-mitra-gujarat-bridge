# Data collectors

Python 3 scripts that turn official pages into `public/data/`. They need `curl` and `pdftotext`
on the PATH. Downloaded pages are cached in `.cache/` (ignored by Git); delete it to refetch.

Run from the repository root with `python -I`.

| Script | Use |
| --- | --- |
| `web.py` | Fetch and parse a page (cached) |
| `common.py` | Shared helpers: record builders, village rows, Gujarati transliteration |
| `verify.py <repo>` | Check every phone, email and address appears on its cited page |
| `batch2.py <repo>` | 13 Central, North Gujarat and Kutch districts; merges into current data |
| `register.py <repo>` | Add new Batch 2 sources to `dataIntegrity.test.ts` |
| `batch1_build.py`, `batch1_curate.py` | Record of how Batch 1 was made. They expect the data as of commit `a8d850a`, so do not run them on current data |

After any run: `npm run validate:data` and `npm test`.
Never fill a gap by guessing. Leave the field empty or mark the record `needs_review`.
