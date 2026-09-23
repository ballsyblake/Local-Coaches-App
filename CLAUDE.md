# Working on this repository

A coach recruitment platform for community sport clubs. Clubs post
vacancies, coaches build profiles with **verified** accreditations, and contact
details are shared only when both sides say yes to the same vacancy (double
opt-in). Verified credentials are the product; without them it's a job board.

Working name "Coach Finder" is a placeholder (`src/lib/brand.ts`, palette in
`src/app/globals.css`). No third-party branding anywhere.

---

## Scope

### In the MVP
- Magic-link sign-in, self-service sign-up as `COACH` or `CLUB_ADMIN`. `ADMIN`
  only via `ADMIN_EMAILS` at boot.
- Coach profile: name, suburb, travel radius, optional phone, experience,
  availability, bio, preferred age groups and levels, accreditations with
  evidence upload.
- Club profile: name, suburb, competition levels, contact person.
- Vacancies: title, age group, level, paid/volunteer, minimum accreditation,
  location, start date, status (open/filled/closed).
- Search both ways: radius, age group, level, accreditation, paid/volunteer.
- Interest → match → contact details unlocked → message thread.
- Email on new interest, new match and verification decisions.
- Admin verification queue (clubs, accreditations) and reference-data editor.
- Account deletion.

### Out of scope — don't build these without being asked
Swiping UI · payments · reviews or ratings · native mobile apps · video ·
multi-sport UI (the data model is multi-sport; the UI uses the first sport) ·
working-with-children check numbers (deliberately not stored, see below) ·
email on new messages · real-time chat.

---

## Rules that carry the product

1. **Every interest is for a (coach, vacancy) pair.** A club flags a coach *for*
   a vacancy. A `Match` exists only when both `Interest` rows exist, and is
   created in the same transaction as the second one (`src/lib/interest.ts`).
2. **Contact details are read in exactly one place**: `matchForUser` in
   `src/lib/matches.ts`. Search and profile queries `select` explicitly and
   never include email or phone. Keep it that way — a slip in a template can't
   leak what was never fetched.
3. **Before a match, a coach is "First L."** (`publicCoachName`).
4. **Only VERIFIED clubs** can post vacancies or express interest. Unverified
   clubs can browse coaches. Checked in the server actions, not just the UI.
5. **A requirement is met by a VERIFIED accreditation on the same ladder at the
   same or higher rank** (`src/lib/matching.ts`, pure and tested). Pending
   evidence never counts. Ranks aren't compared across ladders.
6. **Unverified is visible but badged.** Every coach and club shows a
   `VerifyBadge`.
7. **A person decides every verification.** Rejection requires a reason, which
   is shown to the subject, emailed and written to `AuditLog`.
8. **404, not 403**, wherever a 403 would confirm something exists (other
   people's matches, evidence files, admin pages).

## Personal data (Australian Privacy Act)

- Collect only what matching needs. **No Blue Card / WWCC numbers, no dates of
  birth, no street addresses.** Suburbs only. Clubs check clearances directly
  with the coach after matching; the match page says so.
- Nothing is public: every page except `/`, `/login`, `/signup` and `/privacy`
  requires sign-in, and `robots` is `noindex`.
- Evidence files: owner and admins only (`/api/files/[id]`).
- Notification emails carry a link, never contact details.
- Account deletion is a **hard delete**, immediate (`src/lib/accounts.ts`). A
  club goes with its last admin. `AuditLog` keeps the decision with the actor
  nulled. Any new table holding personal data must cascade from `User` (or from
  something that does), or deletion is broken.
- `/privacy` describes what the code does. Change it when behaviour changes.

## Sport-agnostic data

Sports, accreditation ladders and levels, age groups and competition levels are
rows, seeded from `prisma/reference.ts` (football only) and synced additively on
every boot. Enums are workflow states only. Never add a sport-specific enum or
hard-code a level name in code. Admins can add and rename reference rows,
never delete them.

---

## Stack and layout

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript strict ·
Tailwind v4 · Prisma 7 on SQLite locally / Turso in production · Zod · Resend
HTTP API for email · Docker on Render free tier.

```
prisma/schema.prisma          One schema, one migration history
prisma/reference.ts           Seeded reference data (football)
prisma/data/localities-sample.csv  49 sample suburbs, loaded if the table is empty
prisma/seed.ts                Fictional demo data, local only
scripts/boot.ts               Before the port opens: migrate, sync, admins
scripts/migrate.ts            Applies migrations (works on libsql://)
scripts/import-localities.ts  Full suburb list from CSV
src/lib/auth.ts               Magic links, sliding sessions, requireRole
src/lib/interest.ts           Double opt-in and notifications
src/lib/search.ts             Radius search both ways
src/lib/matches.ts            The only reader of contact details
src/lib/{geo,matching}.ts     Pure, tested (npm test)
src/app/(coach)/  (club)/  (admin)/   Role-guarded route groups
src/app/(member)/             Matches, messages, account: any signed-in user
```

## Traps

1. **Prisma 7's CLI can't talk to `libsql://`.** Migrations run through
   `scripts/migrate.ts` (`npm run db:deploy`). To add one: edit the schema, run
   `npx prisma migrate diff --from-migrations prisma/migrations --to-schema
   prisma/schema.prisma --script`, save it as
   `prisma/migrations/<timestamp>_<name>/migration.sql` with a comment saying
   why, then `npm run db:deploy && npx prisma generate`. Never edit a shipped
   migration.
2. **`cookies().set()` throws in a Server Component.** Sliding expiry is in the
   database (`getCurrentUser`).
3. **Never build a redirect from `request.url`** behind Render's proxy. Send a
   relative `Location`.
4. **React 19 resets uncontrolled forms after an action.** Forms return
   `values` + `nonce` on error and are re-keyed (`src/lib/forms.ts`).
5. **`||`, not `??`, for env fallbacks.** Blank dashboard vars arrive as `""`.
6. **Never reveal a sign-in link to the browser in production.**
   `canRevealLink()` gates it.
7. **Tailwind v4 `@apply` can't compose your own classes.** Repeat utilities.
8. **Keep the Prisma `omit` on `upload.data`** (`src/lib/db.ts`).
9. **Nothing slow before the port opens.** A full locality import belongs in a
   one-off run, not in `boot.ts`.
10. **Radius search is a lat/lng box in SQL, then exact distance in JS.** The
    box query takes 300 rows before the distance filter; if a region gets
    dense enough to hit that, paginate rather than raising it blindly.
11. **Resend cooldown**: a second sign-in link within 60s is silently not
    sent (same response, so it can't be used to probe accounts).
12. **Don't run `npm audit fix --force`**; the `overrides` block patches
    Prisma's transitive advisories in place.

## Verifying work

Compiling is not verifying. Run it and drive it:

```bash
npm run typecheck && npm test && npm run build
npm run boot && npm run db:seed && npm run dev
```

Chromium is at `/opt/pw-browsers/chromium-*/chrome-linux/chrome`; don't run
`playwright install`. With no `RESEND_API_KEY`, every email (sign-in links
included) is printed to the server log and `.mail-outbox.log`; in `next dev`
the link also appears on the login page. Check pages at 390px wide: no
horizontal scroll.

Say plainly what was verified and what wasn't.

## Conventions

- Comments explain **why**. Commit messages are prose and explain reasoning.
- A branch per change; never push to the default branch.
- Only one change touches `prisma/schema.prisma` at a time.
- Nothing is decided automatically that a person should decide.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices. `middleware` is now `proxy`; `params`, `searchParams` and `cookies()` are async only; `next lint` is gone (use `npm run typecheck`).

<!-- END:nextjs-agent-rules -->
