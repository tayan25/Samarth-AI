import { createDecipheriv } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { join } from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
const keyPath = process.argv[2] || join(homedir(), "Downloads", "samarth-env.key");
const apps = ["backend", "frontend"];
const targets = apps.map(app => join(root, app, ".env"));
if (targets.some(file => existsSync(file))) {
  console.error("An .env file already exists. Move existing files to a safe location first.");
  process.exit(1);
}

function unlock(app, key) {
  const data = readFileSync(new URL(app + ".env.enc", import.meta.url));
  const decipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
  decipher.setAAD(Buffer.from(app));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
}

let files;
try {
  const key = Buffer.from(readFileSync(keyPath, "utf8").trim(), "base64");
  files = apps.map(app => unlock(app, key));
} catch {
  console.error("Could not unlock the files. Check the key path and confirm the key matches this branch.");
  process.exit(1);
}
targets.forEach((file, i) => writeFileSync(file, files[i], { flag: "wx", mode: 0o600 }));
console.log("Created backend/.env and frontend/.env.");
