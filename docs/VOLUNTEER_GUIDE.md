# Volunteer guide: keeping the directory correct

Rule above all: **never guess**. If you cannot confirm a value, leave it out.

## 1. Get your checklist
Open the site, go to **Boards & Tracker → Directory**, and press **Export Verification Gap List (CSV)**.
It lists districts with no SP office, records marked "needs review", village lists that are missing or
unconfirmed, and pages still to be checked.

## 2. Verify
Find the value on an official `.gov.in` or `.nic.in` page (`.gipl.in` pages are not accepted), and phone the number if you can.
A phone call alone is not enough for a new value: record the official page as well.

## 3. Enter it in the Sheet
Use a Google Sheet owned by the NGO's own dedicated Google account, with exactly these columns:

| record_id | field | value | source_url | verified_by | verified_on |
|---|---|---|---|---|---|
| pan-collector | phones | 02672-242800 | https://panchmahals.nic.in/about-district/whos-who/ | PM-07 | 2026-12-25 |
| pan-collector | verificationStatus | verified | https://panchmahals.nic.in/about-district/whos-who/ | PM-07 | 2026-12-25 |

* `record_id` comes from the checklist. `field` is `phones`, `emails`, `address` or `verificationStatus`.
* For `phones` and `emails`, the rows for one record **replace** its whole list, so include the values that stay.
* Write phone numbers with the STD code (`02672-242800`).
* The sync cannot add new offices, villages or PINs. Send those to the maintainer.

## 4. Sync (maintainer)
The sync runs on your own computer; there is no automated GitHub job.
1. In the Sheet: **File → Download → Comma-separated values**.
2. Preview: `npm run sync:sheets -- export.csv --dry-run`.
3. Apply: `npm run sync:sheets -- export.csv`, then `npm run validate:data` and `npm test`.
4. Read `git diff` line by line before committing.

**Before you sync**

- `verified_by` is a volunteer code such as `PM-07`, never a name. Keep the code list outside the sheet, and give edit access only to trusted volunteers.
- The sync opens each `source_url` and stops unless the page prints the value. Use the final address of the page (redirects are refused). PDF and image sources must be added by hand, as must pages whose address contains `?` or `#`.
- A `verified` row needs every number and email the record keeps to be on that page. Read lines marked **NEW SOURCE** with extra care.
