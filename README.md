# Coach Finder (working name)

Coach recruitment for community football clubs. Clubs post vacancies, coaches
build profiles with verified qualifications, and contact details are shared
only when both sides express interest in the same role.

See `CLAUDE.md` for scope, rules and conventions.

## Local development

```bash
npm install
cp .env.example .env
npm run boot        # migrate, seed reference data and sample suburbs, print an admin link
npm run db:seed     # optional: fictional demo clubs, coaches and vacancies
npm run dev
```

With no `RESEND_API_KEY`, sign-in links print to the console and appear on the
login page.

## Deploying to Render (free)

1. Create a Turso database and token (`turso db create`, `turso db show --url`,
   `turso db tokens create`).
2. Create a Resend account, verify a sending domain and make an API key.
3. In Render: **New → Blueprint** and point it at this repo. Fill in
   `ADMIN_EMAILS`, `DATABASE_URL`, `TURSO_AUTH_TOKEN`, `RESEND_API_KEY` and
   `MAIL_FROM`.
4. The first deploy prints a sign-in link for each admin to the log.

## Suburbs

Only 49 sample suburbs ship (South-East Queensland plus a few capitals), with
approximate centroids. Before launch, load the full list:

```bash
DATABASE_URL=libsql://… TURSO_AUTH_TOKEN=… npm run localities:import -- localities.csv
```

The CSV needs the header `name,state,postcode,lat,lng`. The recommended source
is the ABS Suburbs and Localities (SAL) boundaries (CC BY 4.0), reduced to one
centroid per suburb.
