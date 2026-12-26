// Creates one admin account: `pnpm admin:create`. Asks for the details; nothing is logged.
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { createClient } from "@supabase/supabase-js";
import { ADMIN_ROLES } from "../src/constants/enum.ts";
import { PASSWORD_LENGTH } from "../src/constants/index.ts";
import { PASSWORD_RULES } from "../src/constants/regex.ts";

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;

/** Asks the questions on one interface, hiding what is typed for the password. */
async function askDetails() {
  let isMuted = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!isMuted) process.stdout.write(chunk);
      done();
    },
  });
  const prompt = createInterface({ input: process.stdin, output, terminal: true });
  const email = (await prompt.question("Email: ")).trim().toLowerCase();
  const fullName = (await prompt.question("Full name: ")).trim();
  const role = (await prompt.question("Role (SUPER_ADMIN/ADMIN) [ADMIN]: ")).trim() || "ADMIN";
  process.stdout.write("Password (hidden): ");
  isMuted = true;
  const password = await prompt.question("");
  prompt.close();
  process.stdout.write("\n");
  return { email, fullName, role, password };
}

async function createAdmin({ email, fullName, role, password }) {
  const client = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw new Error(error.message);
  const profile = { id: data.user.id, full_name: fullName, role };
  const inserted = await client.from("admin_profiles").insert(profile);
  if (!inserted.error) return;
  // Do not leave a sign-in without a profile behind.
  await client.auth.admin.deleteUser(data.user.id);
  throw new Error(inserted.error.message);
}

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env first.");
  process.exit(1);
}

const details = await askDetails();
const isValid =
  details.email.includes("@") &&
  details.fullName &&
  ADMIN_ROLES.includes(details.role) &&
  details.password.length >= PASSWORD_LENGTH.min &&
  details.password.length <= PASSWORD_LENGTH.max &&
  Object.values(PASSWORD_RULES).every((rule) => rule.test(details.password));
if (!isValid) {
  console.error(
    `Check the values; the password needs ${PASSWORD_LENGTH.min}+ characters with ` +
      "uppercase, lowercase, number and special character.",
  );
  process.exit(1);
}
await createAdmin(details);
console.log("Admin created.");
