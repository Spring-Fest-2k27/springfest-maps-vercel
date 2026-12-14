# PostgreSQL/PostGIS setup

The migrations enable PostGIS and create the venue, event, category, pedestrian-network, entrance, preference, saved-event, audit, and data-import tables. `scripts/migrate.ts` applies every pending SQL file in filename order and records applied files in `schema_migrations`.

Required environment variable:

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/spring_fest
```

Run migrations with `npm run db:migrate`. The optional development seed is explicitly opt-in through `npm run db:seed`; it inserts records marked as illustrative and must not be run against production.

## Diagnose a local login failure

Run `npm run db:check`. It tests the URL without printing the password, then reports whether PostGIS, migrations and published events are present. A PostgreSQL `28P01` result means PostgreSQL rejected the role login: the role may be missing, or the password in `.env.local` does not match PostgreSQL. Changing only the file will not change the PostgreSQL role password.

On Ubuntu, repair the local role interactively:

```bash
pg_lsclusters
pg_isready
sudo -u postgres psql
```

At the `postgres=#` prompt, run `\du spring_fest_app` and `\l spring_fest`. If the role is missing, run `CREATE ROLE spring_fest_app LOGIN;`. If the database is missing, run `CREATE DATABASE spring_fest OWNER spring_fest_app;`. Then run `\password spring_fest_app` and enter a new, separate database password twice. The prompt hides the password. Run `\q` to exit. Use your Linux sudo password for `sudo`; this password is separate from both the PostgreSQL role password and the website admin password.

Edit `.env.local` so its `DATABASE_URL` uses that exact new database password. Use only letters and digits for the simplest URL, or percent-encode special characters. Do not put your Linux or email password in this file. Never paste `.env.local` into chat or commit it.

Enable the required extensions with the local PostgreSQL administrator:

```bash
sudo -u postgres psql -d spring_fest -c 'CREATE EXTENSION IF NOT EXISTS postgis;'
sudo -u postgres psql -d spring_fest -c 'CREATE EXTENSION IF NOT EXISTS pgcrypto;'
npm run db:check
npm run db:migrate
npm run db:check
npm run geo:landmarks
```

The first `db:check` may report missing maps tables; that is expected until `db:migrate` finishes. After changing `.env.local`, restart `npm run dev` so Next.js reloads it. A successful database connection alone does not create official event records. Administrators can publish real events later.

## Local four-day preview data

Run this only with a local development database:

```bash
MAPS_SEED_MODE=illustrative MAPS_SEED_PUBLISH=1 npm run db:seed
npm run geo:landmarks
npm run db:check
```

The seed creates 14 demo venues and 40 visible events labelled `DEMO ·` over Day 0–3. It starts on the current Asia/Kolkata date unless you set `MAPS_SEED_START_DATE=YYYY-MM-DD`. Without `MAPS_SEED_PUBLISH=1`, events remain drafts. Repeating with the same date does not duplicate records. It never runs with `NODE_ENV=production`. The four-corner venue editor stores reviewable polygons in `venue_area`; it does not claim that room positions have been verified.

Before importing the official schedule, remove the preview data in a development database with a backup and an explicit check of the affected rows:

```sql
SELECT count(*) FROM events WHERE organiser_name = 'Spring Fest demo data';
SELECT count(*) FROM venues WHERE source_provenance @> '{"illustrative":true}'::jsonb;
BEGIN;
DELETE FROM events WHERE organiser_name = 'Spring Fest demo data';
DELETE FROM venues WHERE source_provenance @> '{"illustrative":true}'::jsonb;
COMMIT;
```
