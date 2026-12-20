// No connection string: both databases live entirely in disposable WASM memory.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const root = new URL("../../supabase/", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const migrations = readdirSync(new URL("migrations/", root))
  .filter((f) => f.endsWith(".sql"))
  .sort();
const tests = readdirSync(new URL("tests/", root)).filter(
  (f) => f.endsWith(".sql") && f !== "fixture.sql",
);
const staging = await PGlite.create();
let backup;
try {
  await staging.exec(read("tests/fixture.sql"));
  for (const file of migrations) await staging.exec(read("migrations/" + file));
  for (const file of tests) await staging.exec(read("tests/" + file));
  await staging.exec(`insert into auth.users values('30000000-0000-0000-0000-000000000001');
 insert into public.application_checklists(user_id,program,ready) values('30000000-0000-0000-0000-000000000001','pmkisan',array['mobile']);`);
  backup = await staging.dumpDataDir();
  await staging.exec("delete from auth.users");
  assert.equal(
    (await staging.query("select * from application_checklists")).rows.length,
    0,
  );
} finally {
  await staging.close();
}
const restored = await PGlite.create({ loadDataDir: backup });
try {
  const list = await restored.query(
    "select program, ready from application_checklists",
  );
  assert.deepEqual(list.rows, [{ program: "pmkisan", ready: ["mobile"] }]);
  await restored.exec("delete from auth.users");
  for (const file of tests) await restored.exec(read("tests/" + file));
  console.log(
    "Backup restored after simulated loss. All",
    migrations.length,
    "migrations and",
    tests.length,
    "isolation suites passed.",
  );
} finally {
  await restored.close();
}
