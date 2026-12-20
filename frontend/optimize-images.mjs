import { mkdir, readdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";

const source = "src/assets/images";
for (const name of await readdir(source, { recursive: true })) {
  if (!name.endsWith(".jpg")) continue;
  const file = join(source, name);
  const original = await stat(file);
  const { width } = await sharp(file).metadata();
  for (const size of [640, 1280, 1920]) {
    if (width < size) break;
    const out = join("src/assets/optimized", name.replace(/\.jpg$/, "-" + size + ".webp"));
    const cached = await stat(out).catch(() => null);
    if (cached && cached.mtimeMs >= original.mtimeMs) continue;
    await mkdir(dirname(out), {recursive:true});
    await sharp(file).rotate().resize({width:size}).webp({quality:82}).toFile(out);
  }
}
