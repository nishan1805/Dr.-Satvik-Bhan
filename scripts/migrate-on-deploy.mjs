// Applies new migrations during a production build on Vercel, before `next build`.
import { spawnSync } from "node:child_process";

const { VERCEL_ENV, SUPABASE_DB_URL } = process.env;

/** A connection string holds the password, so it must not reach the build log. */
const hidden = (text = "") => text.replace(/postgres(ql)?:\/\/\S+/g, "<database-url>");

function migrate() {
  // Preview and local builds must never change the database.
  if (VERCEL_ENV !== "production") {
    console.log("Migrations skipped: not a production deploy.");
    return 0;
  }
  if (!SUPABASE_DB_URL) {
    console.error("SUPABASE_DB_URL is not set, so migrations cannot run.");
    return 1;
  }
  const args = ["exec", "supabase", "db", "push", "--db-url", SUPABASE_DB_URL, "--yes"];
  const result = spawnSync("pnpm", args, { encoding: "utf8" });
  process.stdout.write(hidden(result.stdout));
  process.stderr.write(hidden(result.stderr));
  return result.status ?? 1;
}

// A failed migration fails the build, so the new code is not published without it.
process.exit(migrate());
