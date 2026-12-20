import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 0 },
});
const origin = "http://127.0.0.1:" + server.httpServer.address().port;
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    viewport: { width: 360, height: 760 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6500);
  const photos = [];
  page.on("request", (r) => {
    if (/\.(jpg|webp)/i.test(r.url())) photos.push(r.url());
  });
  page.on("pageerror", (err) => console.error(err.message));
  await page.goto(origin + "/", { waitUntil: "domcontentloaded" });
  const cdp=await context.newCDPSession(page);
  const manifest=await cdp.send("Page.getAppManifest");
  assert.deepEqual(manifest.errors,[]);
  const app=JSON.parse(manifest.data);
  assert.equal(app.display,"standalone");
  assert.equal(app.start_url,"/");
  for(const icon of app.icons){
    const image=await page.request.get(origin+icon.src);
    const bytes=await image.body();
    assert.equal(bytes.readUInt32BE(16)+"x"+bytes.readUInt32BE(20),icon.sizes);
  }
  await page.evaluate(()=>{
    const event=new Event("beforeinstallprompt",{cancelable:true});
    event.prompt=async()=>{window.installRequested=true};
    event.userChoice=Promise.resolve({outcome:"accepted"});
    window.dispatchEvent(event);
  });
  const settings = page.locator(".reading-button").first();
  await page.waitForSelector(".landing-fields.is-current");
  assert.match(await page.locator(".landing-fields.is-current").evaluate(img => img.currentSrc),/640.*webp/);
  assert((await page.locator(".landing-fields").count()) <= 2);
  await settings.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox").first().waitFor();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await page.keyboard.press("Escape");
  assert(await settings.evaluate((el) => el === document.activeElement));
  await page.waitForSelector("html.samarth-lite.samarth-large");
  await settings.click();
  const mode = (value) => dialog.locator('input[name="theme"][value="' + value + '"]');
  const expectTheme = async (name) => {
    await page.waitForSelector('html[data-theme="' + name + '"]');
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      name === "dark" ? "rgb(14, 32, 28)" : "rgb(247, 243, 232)");
  };
  assert(await mode("system").isChecked());
  await page.emulateMedia({colorScheme:"dark"});
  await expectTheme("dark");
  await mode("light").check();
  await expectTheme("light");
  await page.emulateMedia({colorScheme:"light"});
  await mode("dark").check();
  await expectTheme("dark");
  await dialog.getByRole("checkbox", {name:"High contrast"}).check();
  assert(await dialog.getByRole("checkbox", {name:"Data Saver"}).isChecked());
  await dialog.getByRole("checkbox", {name:"Use current page for answers"}).uncheck();
  await page.waitForSelector("html.samarth-contrast.samarth-lite");
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),"rgb(3, 14, 11)");
  await dialog.locator(".install-app").click();
  assert(await page.evaluate(()=>window.installRequested));
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    localStorage.setItem("samarth.lite", "false");
    localStorage.setItem("samarth.still", "true");
  });
  photos.length = 0;
  await page.reload({ waitUntil: "domcontentloaded" });
  await settings.waitFor();
  await page.waitForSelector('html[data-theme="dark"].samarth-contrast.samarth-lite');
  assert.equal(await page.locator("html.samarth-pageAware").count(),0);
  await page.waitForTimeout(350);
  assert(await page.locator(".landing-poster").isVisible());
  for (const route of [
    "start-business",
    "loan-support",
    "government-schemes",
    "call-support",
  ]) {
    await page.goto(origin + "/" + route, { waitUntil: "domcontentloaded" });
    await settings.waitFor();
    assert.equal(await page.locator(".service-backdrop").count(), 0);
  }
  assert.deepEqual(photos, []);
  await page.goto(origin + "/home-farming?plant=tomato", {
    waitUntil: "domcontentloaded",
  });
  await page
    .getByText("Voice needs internet. Read the guides offline.")
    .waitFor();
  assert.deepEqual(photos, []);
  const picker = page.locator(".language-picker select");
  for (const code of await picker
    .locator("option")
    .evaluateAll((nodes) => nodes.map((el) => el.value))) {
    await picker.selectOption(code);
    await page.waitForSelector("html[lang=" + code + "] .garden-guide");
    await page.waitForFunction(
      () =>
        document.querySelector(".garden-page [role=status]")?.textContent
          .length > 0,
    );
    const metrics = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      parseFloat(
        getComputedStyle(document.querySelector(".garden-guide p")).fontSize,
      ),
      ...Array.from(
        document.querySelectorAll(".garden-picker a,.reading-button"),
        (el) => el.offsetHeight,
      ),
    ]);
    assert(
      metrics[0] <= 360 &&
        metrics[1] >= 20 &&
        metrics.slice(2).every((n) => n >= 40),
      code + metrics,
    );
    assert.match(await settings.ariaSnapshot(), /button ".+"/);
    assert.match(
      await page.locator(".garden-picker").ariaSnapshot(),
      /navigation ".+"/,
    );
  }
  await picker.selectOption("bn");
  await page.waitForSelector("html[lang=bn] .garden-guide");
  await page.waitForFunction(
    () =>
      document.querySelector(".garden-page [role=status]")?.textContent.length >
      0,
  );
  const name = await page.locator(".garden-guide h2").innerText();
  const keys = await page.evaluate(async () => {
    const c = await caches.open("samarth-public-guides-v1");
    return (await c.keys()).map((r) => r.url);
  });
  assert.equal(keys.length, 7);
  assert(
    keys.every(
      (k) =>
        /^\/offline-reader\/[a-z]+$/.test(new URL(k).pathname) &&
        !new URL(k).search,
    ),
  );
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
    "rgb(14, 32, 28)");
  assert.equal(await page.locator("h1").innerText(), name);
  assert.equal(await page.locator("form,script,input,img").count(), 0);
  await page.locator("nav a").first().click();
  await page.waitForURL("**/home-farming?plant=marigold");
  assert.notEqual(await page.locator("h1").innerText(), name);
  for(const path of ["/","/dashboard"]){
    await page.goto(origin+path,{waitUntil:"domcontentloaded"});
    assert.equal(await page.locator("nav a").count(),6);
    assert.equal(await page.locator("form,script,input,img").count(),0);
    assert.equal(await page.locator("html").getAttribute("lang"),"bn");
  }
  console.log(
    "Keyboard, data saving, 13 languages, accessible names, mobile layout and offline guides passed",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
