import { existsSync } from "node:fs";
import pg from "pg";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  else if (existsSync("../.env.local")) process.loadEnvFile("../.env.local");
const raw = process.env.DATABASE_URL;
if (!raw) {
  console.error("DATABASE_URL is missing. Copy .env.example to .env.local and set a real PostgreSQL connection URL.");
  process.exit(1);
}

let url;
try {
  url = new URL(raw);
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.username || !url.pathname.slice(1)) throw new Error("Invalid PostgreSQL URL");
} catch {
  console.error("DATABASE_URL is malformed. Use postgresql://USER:PASSWORD@localhost:5432/DB_NAME and URL-encode special password characters.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: raw, connectionTimeoutMillis: 4000 });
try {
  await client.connect();
  const identity = await client.query("SELECT current_database() AS database, current_user AS role");
  console.log(`Connection OK: database ${identity.rows[0].database}, role ${identity.rows[0].role}.`);
  const extensions = await client.query("SELECT extname, extversion FROM pg_extension WHERE extname IN ('postgis', 'pgcrypto') ORDER BY extname");
  console.log(`Extensions: ${extensions.rows.length ? extensions.rows.map((row) => `${row.extname} ${row.extversion}`).join(", ") : "not enabled"}.`);
  const schema = await client.query("SELECT to_regclass('public.schema_migrations') AS migrations, to_regclass('public.venues') AS venues, to_regclass('public.events') AS events");
  if (!schema.rows[0].migrations || !schema.rows[0].venues || !schema.rows[0].events || !extensions.rows.some((row) => row.extname === "postgis")) {
    console.log("Maps schema is incomplete. Run: npm run db:migrate");
    process.exitCode = 1;
  } else {
    const versions = await client.query("SELECT version FROM schema_migrations ORDER BY version");
    const counts = await client.query("SELECT (SELECT count(*) FROM venues) AS venues, (SELECT count(*) FROM events WHERE publication_status = 'published') AS published_events");
    console.log(`Migrations: ${versions.rows.map((row) => row.version).join(", ") || "none"}.`);
    console.log(`Data: ${counts.rows[0].venues} venues; ${counts.rows[0].published_events} published events.`);
    if (Number(counts.rows[0].published_events) === 0) console.log("The public timeline will be empty until an administrator publishes official events.");
  }
} catch (error) {
  const code = error?.code;
  if (code === "28P01" || code === "28000") console.error("PostgreSQL rejected the app role login. Check that spring_fest_app exists and reset its password with sudo -u postgres psql; then update .env.local. See db/README.md.");
  else if (code === "ECONNREFUSED" || code === "ETIMEDOUT") console.error("PostgreSQL is not accepting connections. Check: sudo systemctl status postgresql and pg_isready");
  else if (code === "3D000") console.error("The database named in DATABASE_URL does not exist. Create it as the postgres administrator.");
  else if (code === "42P01") console.error("The maps tables are missing. Run: npm run db:migrate");
  else console.error(`Database check failed${code ? ` (${code})` : ""}. Check db/README.md.`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
