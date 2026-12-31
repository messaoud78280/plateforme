import assert from "node:assert/strict";
import { sessionLockDatabaseUrl } from "./cron-lock";

const pooled = sessionLockDatabaseUrl(
  "postgresql://user:pass@aws-1-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require",
);
const parsed = new URL(pooled);
assert.equal(parsed.port, "5432");
assert.equal(parsed.searchParams.get("pgbouncer"), null);
assert.equal(parsed.searchParams.get("connection_limit"), "1");
assert.equal(parsed.searchParams.get("sslmode"), "require");

const direct = sessionLockDatabaseUrl(
  "postgresql://user:pass@db.example.supabase.co:5432/postgres?sslmode=require",
);
assert.equal(new URL(direct).port, "5432");
assert.equal(new URL(direct).hostname, "db.example.supabase.co");
assert.notEqual(new URL(pooled).port, "6543");

console.log("cron-lock session url ok");
