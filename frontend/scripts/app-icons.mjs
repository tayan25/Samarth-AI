// Rasterize the same vector mark as the website, with space for Android masks.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const source = readFileSync("src/components/common/Brand.jsx", "utf8");
const svg = source
  .match(/<svg[^>]*>[\s\S]*?<\/svg>/)[0]
  .replaceAll("strokeWidth", "stroke-width")
  .replaceAll("strokeLinecap", "stroke-linecap")
  .replaceAll("strokeLinejoin", "stroke-linejoin");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  for (const size of [180, 192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<style>body{margin:0;display:grid;place-items:center;height:100vh;background:radial-gradient(circle at 35% 15%,#386850,#1f4b3f 48%,#12362e);color:#ffda83}svg{width:82%;height:82%}</style>${svg}`,
    );
    await page.screenshot({ path: "public/samarth-" + size + ".png" });
  }
} finally {
  await browser.close();
}
