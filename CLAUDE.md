# Paryavaran Mitra — Gujarat Civic & Environmental Bridge

Zero-backend, Gujarati-first Vite + React + TypeScript app that routes a citizen's location and
issue to an escalation ladder and drafts the complaint letter in the browser. Reference spec:
`ParyavaranMitraGujaratCivicBridgeBlueprint.pdf`.

**Separate-project guardrail:** this repository is strictly the Gujarat Civic & Environmental
Bridge for Paryavaran Mitra. Never mix in code, data, branding or requirements from any other
NGO or student platform.

## Non-negotiables

1. **Do not degrade or redesign the luxury UI/UX.** Preserve Dark Archival Forest
   (`#111d14` / `#18291c`), Warm Alabaster (`#faf8f3`), Khadi Sand (`#efe9dc`), Terracotta
   (`#c87965`); Lora / Noto Serif Gujarati + DM Sans / Noto Sans Gujarati; AdaptiveHero
   (3D watershed + Lite Static fallback); floating frosted mobile dock; stationery print CSS.
2. **Zero fabricated data.** Never invent or guess an Indian government phone number, email,
   officer name, street address or portal URL. An unverified field stays `null` / omitted, or the
   record is tagged `verificationStatus: "needs_review"`. Naming conventions such as
   `collector-<code>@gujarat.gov.in` are not verification.
3. **34 Gujarat districts** (2025/2026, including Vav-Tharad carved from Banaskantha). Always use
   stable slug IDs (`gj-panchmahal`, `gj-vav-tharad`), never array indices.

## Model-tier delegation

| Tier | Use for |
| --- | --- |
| Opus | Architecture only: Blueprint-vs-code gap analysis, JSON schema decisions, final architectural sign-off |
| Sonnet | Primary engineering: TypeScript/React refactoring, data loader, validation scripts, unit tests |
| Haiku | Housekeeping and Git: init/commits, formatting, lint/typecheck runs, changelog |

## Commands

| Task | Command |
| --- | --- |
| Dev server (port 3000) | `npm run dev` |
| Production build | `npm run build` |
| Typecheck | `npx tsc --noEmit` |
| Unit tests | `npm test` |
| Data validation | `npm run validate:data` |

## Data rules

- Directory data lives in `public/data/`; the app reads it through `src/utils/dataLoader.ts`.
  Do not move directory data back into the JS bundle.
- Run `npm run validate:data` after every data edit.
- Never commit `.env*` (except `.env.example`) or `*.key` files.
