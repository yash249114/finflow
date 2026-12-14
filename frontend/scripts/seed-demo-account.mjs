#!/usr/bin/env node
// Creates (or resets) the interview demo account on the top plan (MAX / Diamond).
// Required env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DEMO_PASSWORD
// Optional env: DEMO_EMAIL (default demo@finflow.app), DATABASE_URL (seeds plan + transactions in the API DB via psql)
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = (process.env.DEMO_EMAIL || "demo@finflow.app").toLowerCase();
const password = process.env.DEMO_PASSWORD;
const dbUrl = process.env.DATABASE_URL;

const fail = (msg) => { console.error(`✖ ${msg}`); process.exit(1); };
if (!url || !serviceKey) fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
if (!password || password.length < 12) fail("DEMO_PASSWORD is required (min 12 chars). Do not commit it.");

const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
const attrs = {
  password,
  email_confirm: true,
  user_metadata: { full_name: "Demo Founder", company: "Demo Labs", plan: "max" },
  app_metadata: { plan: "max", demo: true },
};

async function findUser() {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`listUsers: ${error.message}`);
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

let user = await findUser();
if (user) {
  const { data, error } = await admin.auth.admin.updateUserById(user.id, attrs);
  if (error) fail(`updateUser: ${error.message}`);
  user = data.user;
  console.log(`✔ Updated Supabase user ${email} (${user.id})`);
} else {
  const { data, error } = await admin.auth.admin.createUser({ email, ...attrs });
  if (error) fail(`createUser: ${error.message}`);
  user = data.user;
  console.log(`✔ Created Supabase user ${email} (${user.id})`);
}

if (!dbUrl) {
  console.warn("⚠ DATABASE_URL not set: skipped API DB seed. Run infra/db/seed/demo_account.sql manually:");
  console.warn(`  psql "$DATABASE_URL" -v user_id=${user.id} -v email=${email} -f infra/db/seed/demo_account.sql`);
  process.exit(0);
}

const sqlFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../infra/db/seed/demo_account.sql");
const res = spawnSync("psql", [dbUrl, "-v", `user_id=${user.id}`, "-v", `email=${email}`, "-f", sqlFile], { stdio: "inherit" });
if (res.error) fail(`psql not found or failed to start: ${res.error.message}`);
if (res.status !== 0) fail("psql seed failed.");
console.log(`✔ Demo account ready on MAX plan. Log in at /login with ${email}.`);
console.log("  If Redis is running, plan changes appear within 5 minutes (user cache TTL) or after: redis-cli DEL user:" + user.id);
