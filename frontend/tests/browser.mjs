import { chromium } from "playwright-core";
import { PNG } from "pngjs";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { legacyPaths } from "../src/config/paths.js";
import { loadEnv, preview } from "vite";

const original = process.argv[2];
const paths = Object.keys(legacyPaths).map((path) => path.slice(1));
if (!process.env.TEST_DEV) {
  assert.deepEqual(
    fs
      .readdirSync("dist", { recursive: true })
      .filter((file) => file.endsWith(".html")),
    ["index.html"],
  );
}
const output = "test-results";
fs.mkdirSync(output, { recursive: true });
const env = loadEnv("production", process.cwd());
const storageKey =
  "sb-" + new URL(env.VITE_SUPABASE_URL).hostname.split(".")[0] + "-auth-token";
const user = {
  id: "test-user",
  email: "example@example.com",
  user_metadata: { full_name: "Test User" },
  aud: "authenticated",
};
const profile = {
  id: user.id,
  full_name: "Test User",
  village: "Kolkata",
  state: "West Bengal",
};
const auth = {
  user,
  access_token: "test-token",
  refresh_token: "test-refresh",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  token_type: "bearer",
};
const weather = {
  location: "Kolkata, West Bengal",
  temperature: 31,
  condition: "Rain",
  humidity: 72,
  rain_chance: 70,
  wind_speed: 8,
  spraying_recommendation: "Not ideal",
  advice: "Test advice",
};
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--disable-gpu",
    "--disable-partial-raster",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
// Exercise actual SPA fallback on direct links and refreshes, on a separate
// port from the user's development server.
const server = process.env.TEST_DEV
  ? null
  : await preview({
      configFile: false,
      preview: { host: "127.0.0.1", port: 0 },
    });
const origin =
  "http://127.0.0.1:" + (server?.httpServer.address().port ?? 5500);
let failures = 0;
const fonts = new Map();
const errors = [];
async function setup(width, legacy = false, signedIn = false, transcript = ["Hello"]) {
  const context = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 900 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    geolocation: { latitude: 22.5726, longitude: 88.3639 },
    permissions: ["geolocation", "microphone"],
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5500);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (dialog) => dialog.dismiss());
  await page.addInitScript(
    ({ storageKey, auth, signedIn }) => {
      if (signedIn) localStorage.setItem(storageKey, JSON.stringify(auth));
    },
    { storageKey, auth, signedIn },
  );
  const events = [];
  let saved;
  let farm, history = [];
  let plots=[];
  let ledger=[];
  let observations=[];
  let pushEnabled=false;
  let applications=[];
  await page.routeWebSocket("**/*", (ws) => {
    events.push(ws.url());
    ws.onMessage((msg) => {
      if (typeof msg !== "string") {
        events.push("pcm");
        return;
      }
      const value = JSON.parse(msg);
      events.push(value);
      if (value.text === "Dropped turn") {
        ws.close({code:1011,reason:"Simulated disconnect"});
        return;
      }
      if (value.type === "auth") {
        assert.equal(value.access_token, auth.access_token);
        ws.send(JSON.stringify({type:"connected"}));
        return;
      }
      if (value.text || value.audio_end) {
        if (value.text==="How often?") {
          ws.send(JSON.stringify({type:"evidence",status:"available",sources:[
            {name:"ICAR",url:"https://icar.gov.in/",state:"India",checked:"2026-09-05"},
            {name:"Bad URL",url:"javascript:void(0)"}
          ]}));
        }
        if (value.audio_end)
          for (const text of transcript) ws.send(JSON.stringify({ type: "transcript", text }));
        ws.send(
          JSON.stringify({ type: "assistant_transcript", text: "Test " }),
        );
        ws.send(
          JSON.stringify({ type: "assistant_transcript", text: "answer" }),
        );
        if (events.includes("signal-test")) {
          const tone = Buffer.alloc(48000);
          for (let i = 0; i < 24000; i++)
            tone.writeInt16LE(Math.round(7000 * Math.sin(i * .09)), i * 2);
          ws.send(tone);
        } else ws.send(Buffer.alloc(events.includes("interrupt-test") && events.filter(e=>e.audio_end).length===1 ? 96000 : 1024));
        ws.send(JSON.stringify({ type: "turn_complete" }));
      }
    });
  });
  await page.context().route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url()),
      p = url.pathname;
    if (url.origin === origin) {
      if (!legacy) return route.continue();
      const file = path.join(original, p.slice(1));
      if (!fs.existsSync(file)) return route.abort();
      return route.fulfill({
        path: file,
        contentType: file.endsWith(".html")
          ? "text/html; charset=utf-8"
          : undefined,
      });
    }
    if (url.host === "cdn.jsdelivr.net")
      return route.fulfill({
        path: "node_modules/@supabase/supabase-js/dist/umd/supabase.js",
      });
    if (url.host === "www.youtube.com")
      return route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><body style='background:#111'>",
      });
    if (
      url.host === "fonts.googleapis.com" ||
      url.host === "fonts.gstatic.com"
    ) {
      if (!fonts.has(url.href)) {
        // Share each response across both tabs, even on simultaneous first loads.
        fonts.set(
          url.href,
          (async () => {
            try {
              const res = await route.fetch({ timeout: 6000 });
              if (!res.ok()) throw new Error("Font HTTP " + res.status());
              return {
                contentType: res.headers()["content-type"],
                headers: { "access-control-allow-origin": "*" },
                body: await res.body(),
              };
            } catch {
              return null;
            }
          })(),
        );
      }
      const cached = await fonts.get(url.href);
      return cached ? route.fulfill(cached) : route.abort();
    }
    const cors = {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    };
    if (req.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers: cors });
    let json = {};
    if(p==="/push/key")json={key:"A".repeat(87)};
    if(p.startsWith("/push/")&&req.method()==="POST"){
      assert.equal(req.headers().authorization,"Bearer "+auth.access_token);
      if(p==="/push/enable")pushEnabled=true;
      if(p==="/push/disable")pushEnabled=false;
      json={enabled:pushEnabled};
    }
    if(p.endsWith("/plant_observations")){
      if(req.method()==="GET"){
        assert.equal(url.searchParams.get("user_id"),"eq."+user.id);
        cors["access-control-expose-headers"]="content-range";
        cors["content-range"]="*/"+observations.length;
        json=observations;
      }else if(req.method()==="POST"){
        const row=req.postDataJSON();
        assert.deepEqual(Object.keys(row).sort(),["crop","damage","finding","plant","symptoms","user_id"]);
        observations.unshift({...row,id:String(observations.length+1),observed_at:new Date().toISOString()});
        json=[observations[0]];
      }else if(req.method()==="DELETE"){
        json=observations.filter(r=>url.searchParams.get("id")==="eq."+r.id);
        observations=observations.filter(r=>!json.includes(r));
      }
    }
    if(p==="/ledger/draft"){
      assert.equal(req.headers().authorization,"Bearer "+auth.access_token);
      json={crop:"Rice",rupees:"450.75",note:"Seeds"};
    }
    if(p.endsWith("/farm_ledger")){
      const matched=ledger.filter(row=>["id","user_id","revision"].every(k=>url.searchParams.get(k)==="eq."+row[k]));
      if(req.method()==="GET"){
        assert.equal(url.searchParams.get("user_id"),"eq."+user.id);
        json=ledger.filter(row=>url.searchParams.getAll("entry_day").every(filter=>filter.startsWith("gte.")?row.entry_day>=filter.slice(4):row.entry_day<filter.slice(3)));
        cors["access-control-expose-headers"]="content-range";
        cors["content-range"]="*/"+json.length;
      }else if(req.method()==="POST"){
        const row={...req.postDataJSON(),revision:"first"};
        ledger.push(row);json=[row];
      }else if(req.method()==="PATCH"){
        matched.forEach(row=>Object.assign(row,req.postDataJSON()));json=matched;
      }else if(req.method()==="DELETE"){
        ledger=ledger.filter(row=>!matched.includes(row));json=matched;
      }
    }
    if (p === "/weather") {
      // The dashboard clock is sampled before the mock request completes.
      const time=Math.floor(Date.now()/1000)-30;
      json={...weather,forecast:{time,hours:[1,2,3,4].map(i=>({time:(Math.floor(time/3600)+i)*3600,chance:70}))}};
    }
    if(p.endsWith("/application_checklists")){
      const matched=applications.filter(row=>["program","user_id","revision"].every(key=>url.searchParams.get(key)==="eq."+row[key]));
      if(req.method()==="POST"){
        const row={...req.postDataJSON(),revision:"initial"};
        applications.push(row);json=[row];
      }else if(req.method()==="PATCH"){
        matched.forEach(row=>Object.assign(row,req.postDataJSON()));
        json=matched;
      }else if(req.method()==="DELETE"){
        applications=applications.filter(row=>!matched.includes(row));json=matched;
      }else json=applications.filter(row=>url.searchParams.get("user_id")==="eq."+row.user_id);
    }
    if(p.endsWith("/farm_plots")){
      const matched=plots.filter(row=>url.searchParams.get("id")==="eq."+row.id&&url.searchParams.get("next_due")==="eq."+row.next_due);
      if(req.method()==="POST"){
        const row={...req.postDataJSON(),id:String(plots.length+1)};
        plots.push(row);json=[row];
      }else if(req.method()==="PATCH"){
        matched.forEach(row=>Object.assign(row,req.postDataJSON()));
        json=matched;
      }else if(req.method()==="DELETE"){
        plots=plots.filter(row=>!matched.includes(row));json=matched;
      }else json=plots;
    }
    if (p === "/health") json = { status: "ok" };
    if (p.endsWith("/auth/v1/settings")) json={external:{phone:true},phone_autoconfirm:false};
    if (p.endsWith("/verify")) json = auth;
    if (p.endsWith("/user")) json = user;
    if (p.endsWith("/farm_preferences")) {
      if (req.method() === "POST") farm = req.postDataJSON();
      json = farm ? [farm] : [];
    }
    if (p.endsWith("/farm_exchanges")) {
      if (req.method() === "POST") {
        history.unshift({...req.postDataJSON(), id:String(history.length+1), created_at:new Date().toISOString()});
        events.push("saved-turn");
      }
      if (req.method() === "DELETE") history = history.filter(row=>url.searchParams.has("id")&&url.searchParams.get("id")!=="eq."+row.id);
      json = history;
    }
    if (p.endsWith("/profiles")) {
      if (req.method() === "POST") {
        saved = req.postDataJSON();
        json = saved;
      } else json = profile;
    }
    return route.fulfill({ headers: cors, json });
  });
  return { page, events, saved: () => saved };
}
const address = (file) => origin + "/" + file;
async function capture(file, width, legacy, state) {
  const { page } = await setup(width, legacy, file !== "pages/login.html");
  try {
    const url = legacy ? address(file) : origin + legacyPaths["/" + file];
    await page.goto(url, { timeout: 20000 });
    await page.waitForSelector("body :is(header,h1)");
    if (file === "samarthAI.html")
      await page.waitForFunction(() =>
        document.querySelector(".weather-mini")?.textContent.includes("31°C"),
      );
    if (file === "pages/profile.html")
      await page.waitForSelector("#profileContent", { state: "visible" });
    await page.addStyleTag({
      content:
        "*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }",
    });
    await page.waitForFunction(
      () =>
        !document.querySelector(
          'link[rel="stylesheet"][href*="fonts.googleapis"]',
        ) ||
        Array.from(document.styleSheets).some((s) =>
          s.href?.includes("fonts.googleapis"),
        ),
    );
    await page.evaluate(async () => {
      document.body.getBoundingClientRect();
      await document.fonts.ready;
    });
    if (state === "otp") {
      await page.fill("#phone", "9123456789");
      await page.click("#phoneForm button");
      await page.waitForSelector("#otpScreen.active");
    }
    if (state === "weather" || state === "menu") {
      await page.evaluate(
        (id) => document.getElementById(id).click(),
        state === "menu" ? "dashboardMenuBtn" : "weatherToggle",
      );
    }
    if (state === "chat") {
      await page.locator(".quick-question").first().click();
      await page.keyboard.press("Enter");
      await page.getByText("Test answer", { exact: true }).waitFor();
    }
    if (state === "voice") {
      await page.evaluate(() => document.querySelector("#orbBtn").click());
      await page.waitForTimeout(650);
      await page.evaluate(() => document.querySelector("#orbBtn").click());
      await page.getByText("Test answer", { exact: true }).waitFor();
    }
    await page.mouse.move(0, 0);
    // Repaint the full document after the font swap to avoid comparing stale tiles.
    await page.evaluate(async () => {
      document.body.style.visibility = "hidden";
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      document.body.style.removeProperty("visibility");
    });
    await page.evaluate(async () => {
      document.body.getBoundingClientRect();
      await document.fonts.ready;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    });
    const layout = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll("body *:not(script,style,#root)"),
      ).map((node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return [
          node.tagName,
          node.className?.baseVal ?? node.className,
          x,
          y,
          width,
          height,
        ];
      }),
    );
    const png = await page.screenshot({
      fullPage: true,
      animations: "disabled",
    });
    return { png, layout };
  } finally {
    await page.context().close();
  }
}
async function compare(file, width, state = "initial") {
  const [before, after] = await Promise.all([
    capture(file, width, true, state),
    capture(file, width, false, state),
  ]);
  const a = PNG.sync.read(before.png),
    b = PNG.sync.read(after.png);
  let count = 0;
  for (let i = 0; i < Math.min(a.data.length, b.data.length); i += 4)
    if (a.data.readUInt32LE(i) !== b.data.readUInt32LE(i)) count++;
  if (count || a.height !== b.height || a.width !== b.width) {
    failures++;
    const name =
      output + "/" + width + "-" + path.basename(file, ".html") + "-" + state;
    fs.writeFileSync(name + "-before.png", before.png);
    fs.writeFileSync(name + "-after.png", after.png);
    const i = before.layout.findIndex(
      (item, i) => JSON.stringify(item) !== JSON.stringify(after.layout[i]),
    );
    console.log(
      "DIFF",
      state,
      file,
      width,
      count,
      a.height,
      b.height,
      before.layout[i],
      after.layout[i],
    );
  } else console.log("MATCH", width, file, state);
}
try {
  if (original) {
    // Optional historical comparison. The shared theme intentionally differs
    // from the original HTML. Normal runs check the current theme below.
    for (const file of paths.filter(
      (file) =>
        file !== "index.html" &&
        (!process.env.ONLY || file === process.env.ONLY),
    )) {
      for (const width of [1440, 390]) {
        try {
          if (!process.env.STATES_ONLY) await compare(file, width);
          if (file === "pages/login.html") await compare(file, width, "otp");
          if (file === "pages/business-chat.html")
            await compare(file, width, "chat");
          if (file === "samarthAI.html") {
            for (const state of ["weather", "menu", "voice"])
              await compare(file, width, state);
          }
        } catch (e) {
          console.error(file, width, e.message, errors.slice(-1));
          failures++;
        }
      }
    }
    console.log(
      "Font resources loaded",
      (await Promise.all(fonts.values())).filter(Boolean).length,
      "of",
      fonts.size,
    );
  }
  if(process.env.MEMORY_ONLY) await checkMemories();
  else if(process.env.ARROW_ONLY) await checkDockArrow();
  else if(process.env.NAV_ONLY) await checkVoiceNavigation();
  else if(process.env.FIELD_ONLY) await checkFields();
  else if(process.env.PERSONAL_ONLY) await checkPersonal();
  else if(process.env.PAGE_ONLY) await checkPageContext();
  else if(process.env.ATTACHMENT_ONLY) await checkAttachment();
  else if(process.env.MOBILE_ONLY) await checkMobile();
  else if(process.env.MOTION_ONLY) await checkMotion();
  else if(process.env.TEAM_ONLY) await checkTeam();
  else if(process.env.COMMUNITY_ONLY) await checkCommunity();
  else if(process.env.PUSH_ONLY) await checkPush();
  else if(process.env.LEDGER_ONLY) await checkLedger();
  else if(process.env.WEATHER_ONLY) await checkOutlook();
  else if(process.env.PHONE_ONLY) await checkPhone();
  else if(process.env.PILOT_ONLY) await checkPilot();
  else if(process.env.PHOTO_ONLY) await checkPhoto();
  else if(process.env.APPLICATIONS_ONLY) await checkApplications();
  else if(process.env.PLAN_ONLY) await checkPlan();
  else if(process.env.ACTION_ONLY) await checkActions();
  else if (process.env.LANDING_ONLY) {
    for (const width of [1440, 390, 320]) await landing(width);
  }
  else if (process.env.VOICE_ONLY) await checkAutoVoice();
  else if (process.env.MEMORY_ONLY) await flows();
  else if (!process.env.SKIP_FLOWS) {
    await checkTheme();
    await checkMotion();
    await checkFields();
    await checkPersonal();
    await checkPageContext();
    await checkAttachment();
    await checkMobile();
    await checkLanguages();
    await checkPhone();
    await checkGarden();
    await checkOutlook();
    await checkPilot();
    await checkPhoto();
    await checkApplications();
    await checkPlan();
    await checkLedger();
    await checkPush();
    await checkCommunity();
    await checkTeam();
    await checkAutoVoice();
    for (const width of [1440, 390, 320]) await landing(width);
    await flows();
  }
  assert.deepEqual(errors, []);
  assert.equal(failures, 0);
} finally {
  await browser.close();
  await server?.close();
}
async function checkOutlook(){
  const {page}=await setup(320,false,true);
  try{
    await page.addInitScript(()=>{
      Object.defineProperty(window,"speechSynthesis",{value:{
        getVoices:()=>[{lang:"en-IN"}],speak:msg=>{window.spoken=msg.text},cancel:()=>{window.spoken=""}
      }});
      window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
    });
    const time=Math.floor(Date.now()/1000)-30;
    const midnight=Math.floor((time+19800)/86400)*86400-19800;
    const days=Array.from({length:7},(_,i)=>{
      const date=midnight+i*86400;
      return {time:date,high:31,low:20,chance:73,mm:4,rise:date+21600,set:date+64800};
    });
    const hours=Array.from({length:168},(_,i)=>({
      time:midnight+(i+1)*3600,temp:25,humidity:64,wind:7,gust:12,code:1,mm:0,chance:10
    })).filter(h=>h.time>time);
    hours[0].code=95;
    hours[0].chance=80;
    let stale=false;
    await page.route("**/weather?*",r=>r.fulfill({headers:{"access-control-allow-origin":"*"},json:{
      ...weather,forecast:{time,hours},outlook:{zone:"Asia/Kolkata",hours,days,time:stale?time-7200:time}
    }}));
    await page.goto(address("dashboard"));
    const panel=page.locator("#farm-weather");
    await panel.locator(".forecast-days button").last().waitFor();
    const mandi=page.locator("#mandi");
    const advisor=page.locator("#crop-advisor");
    const plot={location:"Nadia",climate:"Cool",water:"Irrigated",season:"Winter",soil:"Loam",demand:"Unknown",acres:0.5,budget:15000};
    let cropRequest;
    await page.route("**/crops/recommend",r=>{
      cropRequest=r.request();
      return r.fulfill({headers:{"access-control-allow-origin":"*"},json:{crops:[{
        name:"Test crop",fit:"Suitable",risk:"Check demand",cost:[10000,20000],price:[10,25],
        days:[90,120],kg:[500,1000],profit:[-15000,15000],over:true
      }]}});
    });
    for(const [name,value] of Object.entries(plot)) await advisor.locator('[name="'+name+'"]').fill(String(value));
    await advisor.getByText("Suggest crops").click();
    await advisor.getByText("Upper cost exceeds budget").waitFor();
    assert.deepEqual(cropRequest.postDataJSON(),{...plot,locale:"en"});
    assert.equal(cropRequest.headers().authorization,"Bearer "+auth.access_token);
    assert.match(await advisor.innerText("article"),/-₹15,000/);
    await advisor.locator("[name=budget]").fill("30000");
    assert.equal(await advisor.locator("article").count(),0);
    await page.route("**/crops/recommend",r=>r.fulfill({headers:{"access-control-allow-origin":"*"},json:{crops:[]}}));
    await advisor.getByText("Suggest crops").click();
    await advisor.getByText(/No suitable crop/).waitFor();
    const sample={market:"One",district:"Test",date:"2026-12-14",variety:"Fine",grade:"FAQ",price:2000};
    await page.route("**/mandi?*",r=>r.fulfill({headers:{"access-control-allow-origin":"*"},json:{rows:[sample,{...sample,market:"Two",price:2100},{...sample,grade:"Other"}]}}));
    await mandi.locator("[name=crop]").fill("Rice");
    await mandi.locator("[name=state]").fill("West Bengal");
    await mandi.getByText("Find prices").click();
    await mandi.getByText("Use price A").first().click();
    await mandi.getByText("Use price B").nth(1).click();
    await mandi.getByLabel("Quantity in kg").fill("200");
    await mandi.getByLabel("Total transport and fees").last().fill("300");
    assert.match(await mandi.innerText("output"),/100.*Market A/);
    await mandi.getByText("Use price B").last().click();
    assert.match(await mandi.innerText("output"),/Compare the same crop/);
    await mandi.getByLabel("Price per 100 kg").last().fill("2300");
    assert.match(await mandi.innerText("output"),/300.*Market B/);
    await page.click("#weatherToggle");
    await page.click('#weatherCard a[href="#farm-weather"]');
    assert.equal(await panel.locator(".forecast-days button").count(),7);
    await panel.getByText(/Thunderstorm/).waitFor();
    await panel.locator(".forecast-days button").nth(1).click();
    await panel.locator("summary").click();
    assert.equal(await panel.locator("tbody tr").count(),24);
    assert.match(await panel.innerText(".forecast-work"),/08:00/);
    await panel.getByText("Listen to forecast").click();
    assert.match(await page.evaluate(()=>window.spoken),/Thunderstorm/);
    await panel.getByText("Stop",{exact:true}).click();
    assert.equal(await page.evaluate(()=>window.spoken),"");
    const picker=page.locator(".language-picker select");
    for(const code of await picker.locator("option").evaluateAll(items=>items.map(i=>i.value))){
      await picker.selectOption(code);
      await page.waitForSelector("html[lang="+code+"] .forecast-days");
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),code);
    }
    await page.setViewportSize({width:1440,height:900});
    await picker.selectOption("en");
    await page.waitForSelector("html[lang=en] #crop-advisor");
    await page.context().clearPermissions();
    await page.reload();
    await panel.getByText(/Example location only/).waitFor();
    assert.equal(await panel.locator(".forecast-work,aside,.forecast-top button").count(),0);
    stale=true;
    await page.reload();
    await panel.getByText(/Forecast out of date/).waitFor();
    assert.equal(await panel.locator(".forecast-days").count(),0);
    console.log("Seven days, hourly table, risks, speech, time windows, 13 languages, fallback and expiry passed");
  }finally{await page.context().close()}
}
async function checkPhone(){
  const {page}=await setup(390);
  const requests=[];
  const cors={"access-control-allow-origin":"*"};
  try{
    await page.clock.install();
    await page.route("**/auth/v1/settings",r=>r.fulfill({headers:cors,json:{external:{phone:false}}}));
    await page.on("request",r=>{if(new URL(r.url()).pathname.endsWith("/otp"))requests.push(r.postDataJSON())});
    await page.goto(address("login"));
    await page.getByText("SMS login is unavailable. Please use Google.").waitFor();
    assert(await page.isDisabled("#phoneForm button"));
    assert(await page.isEnabled("#googleButton"));
    await page.unroute("**/auth/v1/settings");
    await page.reload();
    await page.fill("#phone","1234567890");
    await page.click("#phoneForm button");
    await page.locator("#phoneForm [role=alert]").waitFor();
    assert.equal(requests.length,0);
    await page.fill("#phone","+91 ৯১২৩৪ ৫৬৭৮৯");
    await page.click("#phoneForm button");
    await page.waitForSelector("#otpScreen.active");
    assert.equal(requests[0].phone,"+919123456789");
    assert.equal(requests[0].channel,"sms");
    assert(await page.isDisabled("#resendButton"));
    await page.clock.fastForward(61000);
    await page.click("#resendButton");
    await page.waitForFunction(()=>!document.querySelector("#verifyButton").disabled);
    assert.equal(requests.length,2);
    await page.route("**/auth/v1/verify",r=>r.fulfill({headers:cors,status:403,json:{error_code:"otp_expired",msg:"Expired"}}),{times:1});
    await page.locator(".otp-input").first().fill("123456");
    await page.click("#verifyButton");
    await page.locator("#otpScreen [role=alert]").waitFor();
    await page.locator(".otp-input").first().fill("१२३४५६");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#orbBtn");
    console.log("Phone provider disabled, validation, resend timer, failed OTP, autofill and login passed");
  }finally{await page.context().close()}
  const {page:first}=await setup(390);
  try{
    await first.route("**/rest/v1/profiles?*",r=>r.fulfill({headers:cors,json:[]}));
    await first.goto(address("login?next=home-farming"));
    await first.fill("#phone","9123456789");
    await first.click("#phoneForm button");
    await first.waitForSelector("#otpScreen.active");
    await first.keyboard.type("123456");
    await first.click("#verifyButton");
    await first.waitForURL(address("profile-setup?next=home-farming"));
    console.log("New phone user reached profile setup with return path");
  }finally{await first.context().close()}
}
async function checkPilot(){
  const {page}=await setup(390,false,true);
  try {
    await page.goto(address("dashboard"));
    await page.waitForSelector("#orbBtn");
    assert.equal(await page.locator("#pilot").count(),0);
    await page.goto(address("dashboard?pilot=1#pilot"));
    const panel=page.locator("#pilot");
    await panel.locator("select").selectOption("checklist");
    await panel.getByText("Start pilot").click();
    await panel.getByText("Cancel").click();
    await panel.getByText("Start pilot").click();
    await page.selectOption(".language-picker select","bn");
    await page.waitForSelector("html[lang=bn] #pilot");
    await panel.locator('[name=completed][value=yes]').check();
    await panel.locator('[name=helpful][value=no]').check();
    const [download]=await Promise.all([page.waitForEvent("download"),panel.locator("button[type=submit]").click()]);
    const report=JSON.parse(fs.readFileSync(await download.path(),"utf8"));
    assert.match(report.id,/^[0-9a-f-]{36}$/);
    assert.deepEqual(report,{version:1,id:report.id,locale:"bn",task:"checklist",completed:true,helpful:false,turns:0,failed:0});
    await download.delete();
    console.log("Opt-in, cancel, Bengali feedback and bounded export passed");
  }finally{await page.context().close()}
}
async function checkPhoto(){
  const {page}=await setup(320,false,true);
  try {
    const sent=[];
    await page.route("**/plants/check",route=>{
      const req=route.request();
      sent.push(req);
      return route.fulfill({headers:{"access-control-allow-origin":"*"},json:{result:"uncertain"}});
    });
    const jpg=fs.readFileSync("src/assets/images/home-farming/tomato.jpg");
    const exif=Buffer.from("Exif\0\0Fake-GPS");
    const buffer=Buffer.concat([jpg.subarray(0,2),Buffer.from([255,225,0,exif.length+2]),exif,jpg.subarray(2)]);
    await page.goto(address("home-farming?plant=tomato"));
    const modal=page.locator(".plant-dialog");
    async function choose(){
      await page.click("#plant-photo button");
      await modal.locator("input[type=file]").setInputFiles({name:"private.jpg",mimeType:"image/jpeg",buffer});
      await modal.locator("img").waitFor();
      assert.equal(await modal.getByLabel("Crop").inputValue(),"Tomato");
      await modal.locator("textarea").fill("Leaf spots");
      await modal.getByLabel("Since when?").fill("Yesterday");
      assert(await modal.locator(".plant-send").isDisabled());
      await modal.getByRole("checkbox").check();
    }
    await choose();
    await modal.getByText("Cancel").click();
    await modal.waitFor({state:"detached"});
    await choose();
    assert.equal(sent.length,0);
    const src=await modal.locator("img").getAttribute("src");
    await modal.locator(".plant-send").click();
    await modal.getByText(/cause is unclear/).waitFor();
    assert.equal(sent.length,1);
    assert.equal(sent[0].headers().authorization,"Bearer "+auth.access_token);
    const body=sent[0].postDataJSON();
    assert.deepEqual(body,{jpeg:src.split(",")[1],crop:"Tomato",symptoms:"Leaf spots",since:"Yesterday",consent:true});
    assert(!Buffer.from(body.jpeg,"base64").includes("Fake-GPS"));
    assert(!await modal.getByRole("checkbox").isChecked());
    assert(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth));
    const saveObservation=async damage=>{
      await modal.getByLabel("Plant or plot label").fill("Roof");
      await modal.locator(".plant-journal select").selectOption(damage);
      await modal.getByText("Save observation",{exact:true}).click();
      await modal.getByText("Observation saved").waitFor();
    };
    await saveObservation("2");
    await modal.getByText(/First observation/).waitFor();
    await modal.getByRole("checkbox").check();
    await modal.locator("input[type=file]").setInputFiles(["src/assets/images/home-farming/mint.jpg","src/assets/images/home-farming/rose.jpg"]);
    await modal.locator(".plant-views img").nth(2).waitFor();
    assert(!await modal.getByRole("checkbox").isChecked());
    await modal.getByRole("checkbox").check();
    await modal.locator(".plant-send").click();
    await modal.getByText(/cause is unclear/).first().waitFor();
    assert.equal(sent[1].postDataJSON().views.length,2);
    await saveObservation("1");
    await modal.getByText(/Less damage reported/).waitFor();
    await modal.getByLabel("District").fill("Nadia");
    assert.match(await modal.locator('a[href*="maps"]').getAttribute("href"),/Nadia/);
    assert(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth));
    page.removeAllListeners("dialog");
    page.once("dialog",d=>d.accept());
    await modal.getByText("Delete observation").first().click();
    await modal.getByText(/Less damage reported/).waitFor({state:"detached"});
    await page.keyboard.press("Escape");
    await page.setViewportSize({width:1440,height:900});
    await page.goto(address("dashboard"));
    await page.click("#plant-photo button");
    assert.equal(await modal.locator("img").count(),0);
    await page.keyboard.press("Escape");
    await page.goto(address("home-farming?plant=tomato"));
    await choose();
    await page.context().setOffline(true);
    await modal.locator(".plant-send").click();
    await modal.getByText("Offline",{exact:true}).waitFor();
    assert.equal(sent.length,2);
    await page.context().setOffline(false);
    console.log("Photo preview, cancel, metadata, consent, signed upload and mobile layout passed");
  }finally{await page.context().close()}
}
async function checkApplications(){
 const {page}=await setup(320,false,true);
 try{
  await page.goto(address("dashboard"));
  const pm=page.locator(".application-list button").first();
  const modal=page.locator(".application-dialog");
  await pm.click();
  const box=modal.getByRole("checkbox").first();
  await box.check();
  assert.equal(await modal.locator("a").getAttribute("href"),"https://pmkisan.gov.in/");
  assert.equal(await modal.locator("input[type=date]").inputValue(),"");
  assert(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await modal.locator("input[type=date]").fill(new Date(Date.now()+19800000).toISOString().slice(0,10));
  await modal.locator("button[type=submit]").click();
  await modal.getByRole("status").waitFor();
  await page.keyboard.press("Escape");
  await page.reload();
  await page.locator(".application-list .due").waitFor();
  await pm.click();
  assert(await box.isChecked());
  await modal.locator("select").last().selectOption("closed");
  await modal.locator("button[type=submit]").click();
  await modal.getByRole("status").waitFor();
  await page.keyboard.press("Escape");
  await pm.getByText(/Closed by me/).waitFor();
  assert.equal(await page.locator(".application-list .due").count(),0);
  await pm.click();
  page.removeAllListeners("dialog");
  page.once("dialog",d=>d.accept());
  await modal.getByText("Delete",{exact:true}).click();
  await pm.locator("small").waitFor({state:"detached"});
  await page.locator(".application-list button").nth(1).click();
  await box.check();
  assert.equal(await modal.locator("a").getAttribute("href"),"https://www.jansamarth.in/");
  await page.route("**/application_checklists*",route=>route.fulfill({
    status:403,headers:{"access-control-allow-origin":"*"},json:{message:"Test failure"}
  }));
  await modal.locator("button[type=submit]").click();
  await modal.getByRole("alert").waitFor();
  assert(await box.isChecked());
  await page.keyboard.press("Escape");
  await pm.click();
  await modal.getByRole("alert").waitFor();
  await modal.getByText("Land records").waitFor();
  assert.equal(await modal.locator("a").getAttribute("href"),"https://pmkisan.gov.in/");
  console.log("Checklist save, reload, due date, update, delete, failed save and mobile passed");
 }finally{await page.context().close()}
}
async function checkActions(){
 const {page}=await setup(1280,false,true,["Mark task ", "done."]);
 try {
  await simulateMic(page);
  const writes=[];
  page.on("request",req=>{
    if(req.url().includes("/farm_plots?") && req.method()==="PATCH") writes.push(req);
  });
  await page.goto(address("home-farming?plant=tomato"));
  await page.click(".plan-guide-link");
  await page.fill(".plot-form [name=label]","Test bed");
  await page.click(".plot-form .plan-primary");
  await page.locator(".plot-row").filter({hasText:"Test bed"}).waitFor();
  await page.click("#orbBtn");
  const dialog=page.locator(".plan-review[open]");
  const confirm=dialog.locator(".plan-confirm");
  await dialog.waitFor();
  assert.equal(await dialog.locator("select").first().inputValue(),"done");
  assert.ok(await confirm.isDisabled());
  await dialog.locator("select").last().selectOption({index:1});
  await dialog.locator(".plan-effect").getByText(/Next check/).waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"hidden"});
  assert.equal(writes.length,0);
  const field=page.locator("#voiceConversation .chat-compose > form textarea");
  for(const [command,expected] of [["Turn on plot reminders",{remind:true}],["Postpone task",{last_action:"postponed"}]]){
    await field.fill(command);
    await field.press("Enter");
    await dialog.locator("select").last().selectOption({index:1});
    const before=writes.length;
    await confirm.click();
    await dialog.getByText(/Saved/).waitFor();
    assert.equal(writes.length,before+1);
    const req=writes.at(-1);
    for(const [k,v] of Object.entries(expected))assert.equal(req.postDataJSON()[k],v);
    for(const key of ["user_id","id","next_due","remind","interval_days","label","crop"])
      assert.ok(new URL(req.url()).searchParams.has(key));
    await dialog.getByText("Done",{exact:true}).click();
  }
  await page.setViewportSize({width:360,height:740});
  await page.locator("#voiceConversation").getByText("Farm actions",{exact:true}).click();
  await dialog.locator("select").first().selectOption("disable");
  await dialog.locator("select").last().selectOption({index:1});
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.route("**/farm_plots?*",route=>route.request().method()==="PATCH"
    ? route.fulfill({json:[]}) : route.fallback());
  await confirm.click();
  await dialog.locator("[role=alert]").waitFor();
  assert.ok(await confirm.isDisabled());
  console.log("Farm action review, cancellation, confirmation and stale write passed");
 }finally{await page.context().close();}
}
async function checkPlan(){
 await checkActions();
 const {page}=await setup(390,false,true);
 try{
  await page.addInitScript(()=>{
    window.alertsSent=[];
    Object.defineProperty(window,"Notification",{value:class {
      static permission="granted";
      static async requestPermission(){return "granted"}
      constructor(title,options){window.alertsSent.push(options.body)}
    }});
  });
  await page.goto(address("home-farming?plant=tomato"));
  await page.click(".plan-guide-link");
  await page.waitForSelector(".plot-form");
  assert.equal(await page.inputValue(".plot-form select[name=crop]"),"tomato");
  assert.equal(await page.isChecked(".plot-form input[type=checkbox]"),false);
  await page.fill(".plot-form [name=label]","Roof pot");
  await page.selectOption(".plot-form [name=interval]","3");
  await page.check(".plot-form input[type=checkbox]");
  await page.click(".plot-form .plan-primary");
  await page.waitForSelector(".plan-reminder");
  const advice=page.locator(".farm-advice");
  await advice.getByText(/Rain expected/).waitFor();
  await advice.getByText("Hide for today").click();
  await page.locator(".advice-restore").click();
  await advice.getByText("Ask Samarth",{exact:true}).click();
  const draft=page.locator("#voiceConversation .chat-compose > form textarea");
  assert.match(await draft.inputValue(),/Rain expected/);
  assert.doesNotMatch(await draft.inputValue(),/Roof pot/);
  await draft.fill("Unfinished question");
  await page.click(".chat-handle");
  await advice.getByText("Ask Samarth",{exact:true}).click();
  assert.equal(await draft.inputValue(),"Unfinished question");
  await draft.fill("");
  await page.click(".chat-handle");
  assert.ok(await advice.evaluate(el=>el.scrollWidth<=el.clientWidth));
  const alerts=page.locator("#notifications");
  await alerts.locator("summary").click();
  await alerts.getByText(/Roof pot/).waitFor();
  await alerts.locator("input[type=checkbox]").check();
  await page.waitForFunction(()=>window.alertsSent.length===1);
  await alerts.locator("select").selectOption("fertilizer");
  await alerts.locator("[name=label]").fill("Test bed");
  await alerts.locator("[name=repeat]").fill("7");
  await alerts.locator("form button").click();
  const bed=alerts.locator("li").filter({hasText:"Test bed"});
  await bed.getByText("Complete reminder").click();
  await alerts.getByText("Upcoming",{exact:true}).waitFor();
  await alerts.locator("summary").click();
  await page.click(".plan-heading .plan-primary");
  await page.selectOption(".plot-form [name=crop]","mint");
  await page.fill(".plot-form [name=label]","Garden");
  await page.click(".plot-form .plan-primary");
  const roof=page.locator(".plot-row").filter({hasText:"Roof pot"});
  const garden=page.locator(".plot-row").filter({hasText:"Garden"});
  await garden.locator(".plan-rain").waitFor();
  await roof.getByText("Done",{exact:true}).click();
  await page.waitForSelector(".plan-reminder",{state:"detached"});
  await page.reload();
  await roof.getByText(/Completed/).waitFor();
  await alerts.locator("summary").click();
  await bed.getByText("Remove reminder").click();
  assert.equal(await bed.count(),0);
  await alerts.locator("summary").click();
  await garden.getByText("Tomorrow",{exact:true}).click();
  await garden.getByText(/Postponed/).waitFor();
  await page.click(".plan-calendar summary");
  assert.equal(await page.locator(".plan-calendar>div").count(),7);
  await page.click(".reading-button");
  await page.getByRole("checkbox",{name:/Data Saver/}).check();
  await page.getByRole("checkbox",{name:"Large text"}).check();
  await page.keyboard.press("Escape");
  const photoRequests = [];
  page.on("request",r=>{if(/\.jpg/i.test(r.url())) photoRequests.push(r.url())});
  await page.reload();
  await roof.getByText(/Completed/).waitFor();
  assert.deepEqual(photoRequests, []);
  assert.equal(await page.locator(".dashboard-farm,.garden-scene img").count(),0);
  await page.click(".plan-calendar summary");
  await page.setViewportSize({width:320,height:740});
  for(const code of ["en","bn","hi"]){
   await page.selectOption(".language-picker select",code);
   await page.waitForFunction(c=>document.documentElement.lang===c,code);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  console.log("Plot creation, reminders, independent progress, calendar, forecast and mobile layout passed");
 }finally{await page.context().close()}
}
async function checkGarden() {
  const { page: guest } = await setup(390);
  try {
    await guest.goto(address(""));
    await guest.waitForSelector("#services + #home-farming + #how-it-works");
    const banner = guest.locator(".landing-garden");
    assert.equal(await banner.locator("span").innerText(), "Log in");
    await banner.locator("img").evaluate(img => img.decode());
    await banner.click({position: {x: 350, y: 50}});
    await guest.waitForURL(address("login?next=home-farming"));
    await guest.fill("#phone", "9123456789");
    await guest.click("#phoneForm button");
    await guest.waitForSelector("#otpScreen.active");
    await guest.keyboard.type("123456");
    await guest.click("#verifyButton");
    await guest.waitForURL(address("home-farming"));
  } finally {
    await guest.context().close();
  }
  const { page } = await setup(390, false, true);
  try {
    await page.goto(address(""));
    await page.click(".landing-garden");
    await page.waitForURL(address("home-farming"));
    await page.goto(address("dashboard"));
    await page.waitForSelector("#features + .wrap:has(> .community-link) + #applications + #home-farming + .how");
    const names = ["marigold", "tomato", "rose", "mint", "chilli", "brinjal"];
    for (const [i, name] of names.entries()) {
      await page.locator(".garden-dots button").nth(i).click();
      await page.click(".garden-scene");
      await page.waitForURL("**/home-farming?plant=" + name);
      await page.waitForFunction(() => document.querySelector(".garden-guide img")?.naturalWidth > 0);
      assert.equal((await page.textContent(".garden-guide h2")).toLowerCase(), name);
      if (i < names.length - 1) await page.click(".garden-return");
    }
    for (const locale of ["bn", "hi"]) {
      await page.locator(".language-picker select").selectOption(locale);
      await page.waitForFunction(code => document.documentElement.lang === code, locale);
      assert.notEqual(await page.textContent(".garden-guide h2"), "Brinjal");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    console.log("Home Farming placement, six photo links and translated guides passed");
  } finally {
    await page.context().close();
  }
}
async function checkFields() {
  const {page,events} = await setup(1280,false,true);
  try {
    page.setDefaultTimeout(5500);
    async function ask() {
      if (!await page.locator(".samarth-panel").isVisible()) await page.click(".samarth-trigger");
      await page.fill(".samarth-panel .chat-compose > form textarea","What goes here?");
      await page.click(".samarth-panel .chat-compose > form button[type=submit]");
      await page.waitForFunction(()=>document.querySelector(".samarth-panel .chat-compose > form textarea").value==="");
      await page.locator(".samarth-panel").getByText("Samarth is ready",{exact:true}).waitFor();
      return events.findLast(e=>e.type==="auth").page;
    }
    await page.goto(address("loan-support"));
    const guide = page.locator(".form-guide");
    const click = name => guide.getByRole("button",{name,exact:true}).click();
    const answer = guide.locator('input:not([type=checkbox])');
    await click("Help me fill this form");
    await guide.locator("select").selectOption("Buying equipment");
    await click("Next");
    await answer.fill("दो लाख रुपये");
    await click("Review answers");
    await page.selectOption("#loan-purpose","Other");
    assert.equal(await guide.locator("input[type=checkbox]").count(),1);
    const posts=[];
    page.on("request",r=>{if(r.method()==="POST")posts.push(r.url())});
    await click("Apply selected answers");
    assert.equal(await page.inputValue("#loan-purpose"),"Other");
    assert.match(await page.inputValue("#loan-amount"),/1 lakh/);
    assert.deepEqual(posts,[]);
    await click("Undo");
    assert.equal(await page.inputValue("#loan-amount"),"");
    await page.goto(address("start-business"));
    await click("Help me fill this form");
    await answer.fill("Shop");
    await click("Review answers");
    await guide.locator(".fg-row").first().getByRole("button").click();
    await answer.fill("Dairy");
    await click("Next");
    await click("Cancel");
    assert.equal(await page.inputValue("#idea"),"");
    await page.goto(address("loan-support"));
    await page.click("#loanForm button[type=submit]");
    assert.deepEqual((await ask()).field,{key:"loan-purpose",choice:0,issue:"valueMissing"});
    await page.selectOption("#loan-purpose","Buying equipment");
    assert.deepEqual((await ask()).field,{key:"loan-purpose",choice:3});
    await page.fill("#location","private fixture");
    assert.deepEqual((await ask()).field,{key:"location"});
    await page.selectOption("#monthly-income",{index:2});
    assert.deepEqual((await ask()).field,{key:"monthly-income"});
    assert.match(await page.innerText(".field-topic"),/monthly income/i);
    await page.goto(address("dashboard#crop-advisor"));
    await page.fill('#crop-advisor input[name="acres"]',"0");
    assert.deepEqual(await ask(),{page:"dashboard", section:"crop-advisor",
      field:{key:"acres",issue:"rangeUnderflow"}});
    await page.locator("#contact").evaluate(el=>el.scrollIntoView({behavior:"instant"}));
    await page.locator(".field-topic").waitFor({state:"detached"});
    assert.equal((await ask()).field,undefined);
    await page.setViewportSize({width:390,height:800});
    await page.goto(address("government-schemes"));
    await page.locator("#annual-income").scrollIntoViewIfNeeded();
    await page.selectOption("#annual-income",{index:1});
    assert.deepEqual((await ask()).field,{key:"annual-income"});
    assert(!JSON.stringify(events).includes("private fixture"));
    await page.goto(address("start-business"));
    await page.click(".samarth-trigger");
    for(const command of ["Help me fill this business form","Answer Dairy"]){
      const compose=page.locator(".samarth-panel .chat-compose > form");
      await compose.locator("textarea").fill(command);
      await compose.locator("button[type=submit]").click();
      await page.waitForFunction(()=>document.querySelector(".samarth-panel .chat-compose > form textarea").value==="");
    }
    assert.equal(await answer.inputValue(),"Dairy");
    assert.equal(await page.inputValue("#idea"),"");
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log("Field context, validation, private choices and mobile chat passed");
  } finally {await page.context().close();}
}
async function checkPersonal() {
  const {page, events} = await setup(390,false,true);
  try {
    page.setDefaultTimeout(6000);
    await page.route("**/farm_plots?*", route => {
      const query = new URL(route.request().url()).searchParams;
      assert.equal(query.get("user_id"),"eq.test-user");
      assert.equal(query.get("select"),"crop,next_due");
      return route.fulfill({headers:{"access-control-allow-origin":"*"},
        json:[{crop:"mint",next_due:"2026-12-19",label:"private"}]});
    });
    await page.goto(address("profile"));
    const options = page.locator(".personal-answers input");
    await page.locator(".personal-answers li").waitFor();
    assert.equal(await options.count(),2);
    assert.equal(await options.first().isChecked(),false);
    assert.equal(await options.last().isChecked(),false);
    await options.first().check();
    await options.last().check();
    await page.reload();
    await options.last().waitFor();
    assert(await options.first().isChecked() && await options.last().isChecked());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    await page.setViewportSize({width:1280,height:900});
    async function ask() {
      await page.goto(address("loan-support"));
      await page.click(".samarth-trigger");
      await page.fill(".samarth-panel .chat-compose > form textarea","What needs checking?");
      await page.click(".samarth-panel .chat-compose > form button[type=submit]");
      await page.locator(".samarth-panel").getByText(/Test answer/).first().waitFor();
      return events.findLast(e=>e.type==="auth").personal;
    }
    assert.deepEqual(await ask(),{state:"West Bengal",checks:[{crop:"mint",next_due:"2026-12-19"}],more:false});
    await page.goto(address("profile"));
    await options.first().uncheck();
    await options.last().uncheck();
    assert.equal(await ask(),undefined);
    console.log("Farmer preview, opt-in, scoped fields and revocation passed");
  } finally { await page.context().close(); }
}
async function checkPageContext() {
  const {page,events} = await setup(1280,false,true);
  try {
    page.setDefaultTimeout(6000);
    await page.goto(address("home-farming?plant=mint&secret=private"));
    await page.click(".samarth-trigger");
    async function ask(text) {
      await page.fill(".samarth-panel .chat-compose > form textarea",text);
      await page.click(".samarth-panel .chat-compose > form button[type=submit]");
      await page.locator(".samarth-panel").getByText(text,{exact:false}).last().waitFor();
      await page.locator(".samarth-panel").getByText("Samarth is ready",{exact:true}).waitFor();
      return events.findLast(e=>e.type==="auth").page;
    }
    assert.deepEqual(await ask("How do I grow this?"),{page:"home-farming",plant:"mint"});
    await page.click('.garden-picker a[href*="tomato"]');
    assert.deepEqual(await ask("And this one?"),{page:"home-farming",plant:"tomato"});
    await page.goto(address("government-schemes"));
    await page.click(".samarth-trigger");
    const schemes = await ask("What are these schemes?");
    assert.equal(schemes.page,"government-schemes");
    assert(schemes.schemes.includes("kisan"));
    await page.goto(address("dashboard#farm-ledger"));
    await page.waitForSelector("#farm-ledger details[open]");
    await page.click(".samarth-trigger");
    assert.equal((await ask("How does this work?")).section,"farm-ledger");
    await page.click(".reading-button");
    await page.getByRole("checkbox",{name:"Use current page for answers"}).uncheck();
    await page.keyboard.press("Escape");
    assert.equal(await ask("Try without context"),undefined);
    console.log("Page context, changed guide and opt-out passed");
  } finally {await page.context().close();}
}
async function checkMemories(){
  const {page,events}=await setup(1280,false,true);
  let notes=[];
  try{
    await page.route("**/conversation_memories?*",route=>{
      const req=route.request();
      if(req.method()==="POST")notes=[{...req.postDataJSON(),id:"one",revision:1}];
      if(req.method()==="PATCH")notes=[{...notes[0],...req.postDataJSON()}];
      const data=notes;
      if(req.method()==="DELETE")notes=[];
      return route.fulfill({json:data});
    });
    async function enable(value){
      await page.goto(address("profile"));
      await page.getByRole("checkbox",{name:"Use saved facts in new conversations"}).setChecked(value);
      await page.click(".farm-panel form button[type=submit]");
      await page.getByText("Changes saved").waitFor();
    }
    async function ask(){
      await page.goto(address("dashboard"));
      await page.click(".chat-handle");
      const input=page.locator("#voiceConversation .chat-compose > form textarea");
      await input.fill("I grow tomatoes in pots");
      await input.press("Enter");
      await page.locator("#voiceConversation").getByText("Test answer").first().waitFor();
      return events.findLast(e=>e.type==="auth").recall_enabled;
    }
    assert.ok(!await ask());
    await enable(true);
    assert.ok(await ask());
    const review=page.locator("#voiceConversation").getByText("Remember this?",{exact:true});
    await review.click();
    await page.locator(".note-review").getByText("Cancel").click();
    assert.equal(notes.length,0);
    await ask();
    await review.click();
    await page.fill(".note-review textarea","I grow mint");
    await page.click(".note-review button[type=submit]");
    await page.locator(".note-review").waitFor({state:"hidden"});
    assert.equal(notes[0].note,"I grow mint");
    await page.goto(address("memories"));
    await page.locator(".memory-list article").waitFor();
    await page.fill(".memory-list input","rose");
    assert.equal(await page.locator(".memory-list article").count(),0);
    await page.fill(".memory-list input","mint");
    await page.locator(".memory-list article").getByText("Edit").click();
    await page.fill(".note-review textarea","I grow roses");
    await page.click(".note-review button[type=submit]");
    await page.fill(".memory-list input","");
    await page.getByText("I grow roses",{exact:true}).waitFor();
    await enable(false);
    assert.ok(!await ask());
    await page.goto(address("memories"));
    await page.locator(".memory-list article").getByText("Forget").click();
    assert.equal(notes.length,1);
    page.removeAllListeners("dialog");
    page.once("dialog", d=>d.accept());
    await page.locator(".memory-list article").getByText("Forget").click();
    await page.locator(".memory-list article").waitFor({state:"detached"});
    assert.equal(notes.length,0);
    await enable(true);
    await page.setViewportSize({width:360,height:760});
    await page.goto(address("memories"));
    await page.locator(".memory-list").getByText("Add a fact").click();
    await page.fill(".note-review textarea","I grow mint");
    await page.fill(".note-review input[type=date]","2000-01-01");
    assert.ok(await page.locator(".note-review button[type=submit]").isDisabled());
    await page.fill(".note-review input[type=date]","2099-01-01");
    await page.click(".note-review button[type=submit]");
    await page.locator(".memory-list article").waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    page.once("dialog",d=>d.accept());
    await page.getByText("Delete all conversation memories?",{exact:true}).click();
    await page.locator(".memory-list article").waitFor({state:"detached"});
    assert.equal(notes.length,0);
    console.log("Memory opt-in, rejection, approval, search, correction, opt-out and deletion passed");
  } finally {await page.context().close();}
}
async function checkDockArrow() {
  await checkMemories();
  const {page}=await setup(1280,false,true);
  try {
    await page.addInitScript(()=>{
      window.micCalls=0;
      navigator.mediaDevices.getUserMedia=async()=>{window.micCalls++; throw Error();};
    });
    await page.goto(address("dashboard"));
    await page.locator("#features").evaluate(el=>el.scrollIntoView({behavior:"instant"}));
    for(const width of [1280,390]){
      await page.setViewportSize({width,height:800});
      const arrow=page.locator(".samarth-dock .dock-chevron");
      await arrow.waitFor();
      const up=await arrow.boundingBox();
      const mic=await page.locator(".samarth-actions .samarth-trigger").boundingBox();
      assert.ok(up.y+up.height<=mic.y && Math.abs(up.x+up.width/2-mic.x-mic.width/2)<8);
      const field=page.locator(".samarth-panel .chat-compose > form textarea");
      await arrow.click();
      await field.fill("Unsent draft");
      await arrow.click();
      await field.waitFor({state:"hidden"});
      await arrow.click();
      assert.equal(await field.inputValue(),"Unsent draft");
      await field.fill("Check my crop " + width);
      if (width === 390) await field.press("Enter");
      else await page.click(".samarth-panel .chat-compose > form button");
      await page.locator(".samarth-panel .dock-bubble[data-speaker=user]").getByText("Check my crop "+width).waitFor();
      await page.locator(".samarth-panel .dock-bubble[data-speaker=samarth]").getByText("Test answer").first().waitFor();
      assert.equal(await field.inputValue(),"");
      assert.ok(await field.evaluate(el=>el.clientWidth>80 && el.getBoundingClientRect().right<innerWidth));
      await arrow.click();
      assert.equal(await page.evaluate(()=>window.micCalls),0);
    }
    console.log("Desktop and mobile dock arrow, draft retention and microphone checks passed");
  } finally {await page.context().close();}
}
async function checkAttachment() {
  await checkDockArrow();
  const {page} = await setup(1440,false,true);
  try {
    page.setDefaultTimeout(6000);
    const sent = [];
    await page.route("**/chat/analyze",route=>{
      sent.push(route.request().postDataJSON());
      return route.fulfill({headers:{"access-control-allow-origin":"*"},json:{answer:"Analysis complete"}});
    });
    await page.goto(address("dashboard"));
    const handle = page.locator(".chat-handle");
    await handle.waitFor();
    await page.locator("#features").evaluate(el=>el.scrollIntoView({behavior:"instant"}));
    await handle.waitFor({state:"hidden"});
    await page.locator(".dock-chevron").waitFor();
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
    await handle.click();
    const draft = page.locator("#voiceConversation .chat-compose > form textarea");
    await draft.fill("Keep this");
    await handle.click();
    await draft.waitFor({state:"hidden"});
    await handle.click();
    assert.equal(await draft.inputValue(),"Keep this");
    await draft.fill("");
    await draft.press("Escape");
    await draft.waitFor({state:"hidden"});
    await page.click("#orbBtn");
    await page.click("#voiceConversation .attach-trigger");
    const dialog = page.locator(".file-editor[open]");
    const picker = dialog.locator("input");
    await picker.setInputFiles({name:"bad.pdf",mimeType:"application/pdf",buffer:Buffer.from("bad")});
    await dialog.locator("[role=alert]").waitFor();
    await picker.setInputFiles("src/assets/images/home-farming/tomato.jpg");
    await dialog.locator("img").waitFor();
    await dialog.getByText("Remove",{exact:true}).click();
    assert.equal(sent.length,0);
    await picker.setInputFiles("src/assets/images/home-farming/tomato.jpg");
    await dialog.locator("textarea").fill("What is this?");
    await dialog.locator("button[type=submit]").click();
    await page.locator("#voiceConversation").getByText("Analysis complete").waitFor();
    assert.equal(sent.length,1);
    assert.equal(sent[0].question,"What is this?");
    assert.equal(sent[0].mime,"image/jpeg");
    assert.equal(sent[0].page.section,"home");
    const bar = page.locator("#voiceConversation .chat-compose");
    const field = bar.locator("> form textarea");
    const send = bar.locator("> form button");
    await field.fill("   ");
    assert.ok(await send.isDisabled());
    await field.fill("Water tomatoes?");
    await field.press("Shift+Enter");
    assert.equal(await field.inputValue(),"Water tomatoes?\n");
    await field.press("Enter");
    await page.locator("#voiceConversation").getByText("Water tomatoes?",{exact:true}).first().waitFor();
    await page.setViewportSize({width:390,height:800});
    await field.fill("When to harvest?");
    await send.click();
    await page.locator("#voiceConversation").getByText("When to harvest?",{exact:true}).first().waitFor();
    assert.equal(await field.inputValue(),"");
    assert.ok(await bar.evaluate(el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth));
    await handle.click();
    await draft.waitFor({state:"hidden"});
    assert.ok(sent[0].data && !sent[0].name);
    await page.setViewportSize({width:360,height:760});
    await page.locator(".samarth-actions .samarth-trigger").click();
    await page.locator(".mobile-session .attach-trigger").click();
    await picker.setInputFiles({name:"report.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\n%%EOF")});
    await dialog.getByText("report.pdf").waitFor();
    assert.equal(sent.length,1);
    await dialog.locator("button[type=submit]").click();
    await dialog.waitFor({state:"hidden"});
    assert.equal(sent[1].mime,"application/pdf");
    assert.equal(sent[1].question,"");
    console.log("Attachment selection, removal, validation and chat reply passed");
  } finally { await page.context().close(); }
}
async function checkMobile() {
  const {page} = await setup(320,false,true);
  const bar = page.locator('.samarth-actions[role="navigation"]');
  try {
    await page.addInitScript(() => {
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async options => {
        const stream = await original(options);
        window.mobileMic = stream.getAudioTracks()[0];
        return stream;
      };
    });
    await page.goto(address("dashboard"));
    await bar.waitFor();
    assert.equal(await bar.locator(":scope > a,:scope > button").count(), 5);
    const rail = page.locator(".farm-hub > .hub-grid");
    assert(await rail.evaluate(el=>el.scrollWidth>el.clientWidth));
    await bar.locator('[aria-haspopup="dialog"]').click();
    await page.locator('.mobile-tools[open] a[href="/community"]').click();
    await page.waitForURL(address("community"));
    await bar.locator('[aria-haspopup="dialog"]').click();
    await page.locator('.mobile-tools[open] a[href="/dashboard#farm-ledger"]').click();
    await page.waitForSelector("#farm-ledger details[open]");
    await bar.locator(".samarth-trigger").click();
    await page.waitForSelector(".mobile-session[open] .mobile-listener");
    await page.waitForFunction(()=>window.mobileMic?.readyState==="live");
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>window.mobileMic?.readyState==="ended");
    await bar.waitFor();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1280,height:900});
    await bar.waitFor({state:"hidden"});
    console.log("Mobile navigation, swipe rail, tools, full-screen voice and microphone release passed");
  } finally {
    await page.context().close();
  }
}
async function checkMotion() {
  const { page } = await setup(1280, false, true);
  try {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(address(""));
    const photo = page.locator(".landing-fields.is-current");
    await photo.waitFor();
    assert.equal(await photo.evaluate(el => getComputedStyle(el).animationName), "field-zoom");
    await page.getByRole("button", {name:"Pause slideshow"}).click();
    assert.equal(await photo.evaluate(el => getComputedStyle(el).animationPlayState), "paused");
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await photo.evaluate(el => getComputedStyle(el).animationName), "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(address("dashboard"));
    const more = page.locator(".farm-hub summary");
    await more.click();
    const link = page.locator('.farm-hub details a[href="#notifications"]');
    await link.click();
    await page.waitForSelector("#notifications details[open]");
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), "auto");
    await more.click();
    assert.equal(await link.isVisible(), false);
    console.log("Photo zoom, pause, dashboard expansion and reduced motion passed");
  } finally {
    await page.context().close();
  }
}
async function checkTeam(){
 const {page}=await setup(360,false,true);
 let staff=false, rated=false;
 try{
 await page.route("**/rpc/team_*",async route=>{
 const req=route.request();
 const headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"POST,OPTIONS"};
 if(req.method()==="OPTIONS")return route.fulfill({headers,status:204});
 assert.equal(req.headers().authorization,"Bearer "+auth.access_token);
 const visit=req.url().endsWith("team_visit");
 if(visit&&req.postDataJSON().rating===true)rated=true;
 const json=visit?staff:staff?{registered:32,daily:[{day:"2026-12-17",active:12,positive:4,negative:2}],languages:[{locale:"bn",total:12}],usage:[{feature:"Voice",requests:6,calls:5,failures:1}]}:{code:"42501"};
 return route.fulfill({headers,status:staff||visit?200:403,contentType:"application/json",body:JSON.stringify(json)});
 });
 await page.goto(address("admin"));
 await page.getByText(/Only authorised/).waitFor();
 assert.equal(await page.locator(".team-grid").count(),0);
 staff=true;
 await page.emulateMedia({reducedMotion:"no-preference"});
 await page.goto(address("dashboard"));
 await page.locator(".team-rating button").first().click();
 await page.waitForSelector(".team-rating [aria-pressed=true]");
 assert.ok(rated);
 await page.locator(".team-rating a").click();
 await page.getByLabel("Voice rate").fill("0.25");
 await page.getByText("Estimated total ₹1.25").waitFor();
 await page.waitForFunction(()=>document.querySelector(".team-grid .motion-count [aria-hidden]")?.textContent==="32");
 assert.equal(await page.locator(".team-grid .count-final").first().textContent(),"32");
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 staff=false;
 await page.locator(".team header button").click();
 await page.getByText(/Only authorised/).waitFor();
 console.log("Staff access, rating, mobile costs and revocation passed");
 }finally{await page.context().close()}
}
async function checkCommunity(){
  const guest=await setup(390);
  await guest.page.goto(address("community"));
  await guest.page.waitForURL(address("login")+"*");
  await guest.page.context().close();
  const {page}=await setup(320,false,true);
  try{
    const initial={id:"root",alias_code:"1234",created_at:new Date().toISOString(),region:"Nadia",lang:"bn",category:"question",body:"ধান",replies:0,expert_name:"Fixture",specialty:"Rice"};
    let posts=[initial];
    await page.route("**/rpc/community_*",async route=>{
      const req=route.request();
      const headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"POST,OPTIONS"};
      if(req.method()==="OPTIONS")return route.fulfill({headers,status:204});
      assert.equal(req.headers().authorization,"Bearer "+auth.access_token);
      const v=req.postDataJSON();
      let json;
      if(req.url().endsWith("community_feed")){
        json=posts.filter(p=>(p.parent||null)===v.thread_id&&(!v.area||p.region===v.area)&&(!v.topic||v.topic===p.category)&&(!v.language_code||p.lang===v.language_code));
      }else if(req.url().endsWith("community_publish")){
        json="p"+posts.length;
        posts.unshift({...initial,id:json,parent:v.thread_id,mine:true,expert_name:null,region:v.area||"Nadia",lang:v.language_code,category:v.topic||"question",body:v.content});
      }else{
        if(v.operation==="delete")posts=posts.filter(p=>p.id!==v.target);
        json=true;
      }
      await route.fulfill({headers,body:JSON.stringify(json),contentType:"application/json"});
    });
    await page.goto(address("dashboard"));
    await page.locator(".community-link").click();
    await page.getByText(/Verified agricultural expert/).waitFor();
    await page.getByText(/Replies \(0\)/).click();
    await page.locator(".community-thread textarea").fill("Example answer");
    await page.getByText("Publish reply",{exact:true}).click();
    await page.getByText("Example answer").waitFor();
    await page.locator(".start-post").click();
    const form=page.locator(".community-feed>form:not(.community-search)");
    await form.locator("[name=area]").fill("Kolkata");
    await form.locator("[name=topic]").selectOption("story");
    await form.locator("[name=language_code]").selectOption("hi");
    await form.locator("textarea").fill("मेरी कहानी");
    await form.locator("button").click();
    await page.getByText("मेरी कहानी").waitFor();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator(".community-search [name=area]").fill("Nadia");
    await page.getByText("Filter posts").click();
    await page.getByText("मेरी कहानी").waitFor({state:"detached"});
    page.removeAllListeners("dialog");
    page.on("dialog",d=>d.accept());
    await page.getByText("Report post").click();
    await page.getByText("Reported",{exact:true}).waitFor();
    await page.getByText("Clear filters").click();
    await page.getByText("Delete post",{exact:true}).click();
    await page.getByText("मेरी कहानी").waitFor({state:"detached"});
    console.log("Community access, expert, reply, story, language, region, report and removal passed");
  }finally{await page.context().close()}
}
async function checkPush(){
  const {page}=await setup(360,false,true);
  try{
    await page.addInitScript(()=>{
      Object.defineProperty(Notification,"requestPermission",{value:async()=>"granted"});
      let current=null;
      PushManager.prototype.getSubscription=async()=>current;
      PushManager.prototype.subscribe=async(options)=>{
        window.pushKeySize=options.applicationServerKey.length;
        current={endpoint:"https://example.invalid/mock",toJSON(){return {endpoint:this.endpoint}},
          unsubscribe:async()=>{current=null;window.unsubscribed=true}};
        return current;
      };
    });
    await page.goto(address("dashboard"));
    await page.locator(".farm-brief h1").filter({hasText:"Test"}).waitFor();
    await page.locator('.farm-hub .hub-grid a[href="/community"]').click();
    await page.waitForURL(address("community"));
    await page.goBack();
    await page.locator('.hub-recent a[href="/community"]').waitFor();
    await page.locator(".farm-hub summary").click();
    await page.locator('.farm-hub .hub-grid a[href="#notifications"]').click();
    await page.locator('.hub-recent a[href="#notifications"]').waitFor();
    const reminders=page.locator("#notifications");
    await reminders.getByText("Enable background reminders",{exact:true}).click();
    await reminders.getByText("Turn off background reminders",{exact:true}).click();
    await page.waitForFunction(()=>window.unsubscribed);
    assert.equal(await page.evaluate(()=>window.pushKeySize),65);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log("Mobile shortcuts and opt-in Web Push subscription and removal passed");
  }finally{await page.context().close()}
}
async function checkLedger(){
 const {page}=await setup(320,false,true);
 try{
  await page.addInitScript(()=>{
    navigator.mediaDevices.getUserMedia=async()=>{
      const audio=new AudioContext();
      const stream=audio.createMediaStreamDestination().stream;
      window.expenseTrack=stream.getAudioTracks()[0];
      return stream;
    };
  });
  await page.goto(address("dashboard"));
  const panel=page.locator("#farm-ledger");
  const field=name=>panel.locator('[name="'+name+'"]');
  const click=text=>panel.getByRole("button",{name:text,exact:true}).first().click();
  await panel.locator("summary").click();
  await panel.getByText("No entries this month.").waitFor();
  await click("Record expense");
  await click("Stop recording");
  await panel.getByText(/Review the crop/).waitFor();
  assert.equal(await page.evaluate(()=>window.expenseTrack.readyState),"ended");
  assert.equal(await panel.locator(".ledger-line").count(),0);
  await click("Save entry");
  await panel.locator(".ledger-line").waitFor();
  await field("kind").selectOption("sale");
  await field("crop").fill("rice");
  await field("rupees").fill("900");
  await click("Save entry");
  await panel.getByText("₹449.25").first().waitFor();
  assert.equal(await panel.locator("article").count(),1);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const file=page.waitForEvent("download");
  await click("Download PDF");
  const pdf=fs.readFileSync(await (await file).path());
  assert.equal(pdf.subarray(0,5).toString(),"%PDF-");
  await click("Edit entry");
  await field("rupees").fill("500");
  await click("Save changes");
  await panel.getByText("₹400.00").first().waitFor();
  page.removeAllListeners("dialog");
  page.once("dialog",d=>d.accept());
  await click("Delete entry");
  await panel.getByText("₹900.00",{exact:true}).nth(2).waitFor();
  assert.equal(await panel.locator(".ledger-line").count(),1);
  await panel.locator("input[type=month]").fill("2020-01");
  await panel.getByText("No entries this month.").waitFor();
  console.log("Ledger voice review, sale, totals, PDF, editing, removal and month change passed");
 }finally{await page.context().close()}
}
async function checkVoiceNavigation() {
  const {page} = await setup(1280, false, true, ["Open wea", "ther."]);
  try {
    await simulateMic(page);
    await page.goto(address("dashboard"));
    await page.click("#orbBtn");
    await page.waitForURL("**/dashboard#farm-weather");
    await page.waitForSelector("#voiceConversation",{state:"hidden"});
    await page.waitForFunction(()=>window.testMic.readyState === "ended");
    assert.ok(await page.locator("#farm-weather").evaluate(el=>Math.abs(el.getBoundingClientRect().top)<180));
    await page.click(".dock-chevron");
    const field=page.locator(".samarth-panel .chat-compose > form textarea");
    await field.fill("মণ্ডি খোলো");
    await field.press("Enter");
    await page.waitForURL("**/dashboard#mandi");
    await page.click(".dock-chevron");
    page.removeAllListeners("dialog");
    page.once("dialog", d=>d.dismiss());
    await field.fill("Open loans");
    await field.press("Enter");
    await page.waitForFunction(()=>document.querySelector(".samarth-panel .chat-compose > form textarea").value==="");
    assert.ok(page.url().endsWith("#mandi"));
    page.once("dialog", d=>d.accept());
    await field.fill("Open loans");
    await field.press("Enter");
    await page.waitForURL("**/loan-support");
    console.log("Spoken navigation, Bengali command and page confirmation passed");
  } finally {await page.context().close();}
}
async function simulateMic(page) {
    // Two bursts separated by a short pause, then silence. No physical mic.
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        const source = new AudioContext();
        await source.resume();
        const output = source.createMediaStreamDestination();
        const track = output.stream.getAudioTracks()[0];
        window.testMic = track;
        const stop = track.stop.bind(track);
        track.stop = () => {
          stop();
          source.close();
        };
        for (const delay of [0.2, 0.95, 4, 7.5]) {
          const tone = source.createOscillator();
          tone.connect(output);
          tone.start(source.currentTime + delay);
          tone.stop(source.currentTime + delay + 0.3);
        }
        return output.stream;
      };
    });
}
async function checkAutoVoice() {
  const { page, events } = await setup(390, false, true);
  try {
    await simulateMic(page);
    await checkVoiceNavigation();
    for (const [route, selector] of [
      ["dashboard", "#orbBtn"],
      ["dashboard", ".samarth-trigger"],
      ["", ".ask-emblem"],
      ["loan-support", ".samarth-trigger"],
    ]) {
      await page.goto(address(route));
      if (route === "dashboard" && selector === ".samarth-trigger") {
        await page.locator("#features").scrollIntoViewIfNeeded();
        await page
          .locator("#features")
          .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      }
      events.length = 0;
        const animate = selector === "#orbBtn" || selector === ".ask-emblem";
        await page.emulateMedia({ reducedMotion: animate ? "no-preference" : "reduce" });
        if (animate) events.push("signal-test");
      await page.click(selector);
        const signal = selector + " .orb-signal";
        await page.waitForSelector(signal + '[data-state="listening"]');
        if (animate) {
          await page.waitForFunction(s => Number(document.querySelector(s)?.style.getPropertyValue("--energy")) > .1, signal);
          await page.waitForFunction(s => {
            const node = document.querySelector(s);
            return node?.dataset.state === "speaking" && Number(node.style.getPropertyValue("--energy")) > .1;
          }, signal);
        } else {
          assert.equal(await page.locator(signal).evaluate(el => el.style.getPropertyValue("--energy")), "");
        }
      await page.waitForFunction(() => window.testMic?.readyState === "ended");
      await page.waitForSelector(selector + '[aria-pressed="false"]');
      if (route !== "")
        await page
          .locator(selector === "#orbBtn" ? "#voiceConversation" : ".samarth-panel")
          .filter({ hasText: "Test answer" })
          .waitFor();
      assert.equal(events.filter((e) => e.activity_start).length, 1, selector);
      assert.equal(events.filter((e) => e.audio_end).length, 1, selector);
      assert(events.filter((e) => e === "pcm").length > 65);
    }
    console.log(
      "One-tap voice turns passed for both main orbs and floating controls",
    );
    for (const [route, selector] of [
      ["dashboard", ".voice-stage .live-talk"],
      ["", ".ask-float .live-talk"],
      ["loan-support", ".samarth-dock .live-talk"],
    ]) {
      await page.goto(address(route));
      events.length = 0;
      if(route==="dashboard")events.push("interrupt-test");
      await page.click(selector, { timeout: 5000 });
      await page.waitForFunction(() => window.testMic?.enabled === false);
      if(route==="dashboard"){
        await page.locator("#voiceConversation").getByRole("button",{name:"Interrupt and speak"}).click();
      }
      await page.waitForFunction(() => window.testMic?.enabled === true);
      await page.waitForFunction(() => window.testMic?.enabled === false);
      await page.waitForFunction(() => window.testMic?.enabled === true);
      await page.waitForFunction(() => window.testMic?.enabled === false);
      await page.click(selector);
      await page.waitForFunction(() => window.testMic?.readyState === "ended");
      assert.equal(events.filter((e) => e.audio_end).length, 3, selector);
      assert.equal(await page.getAttribute(selector, "aria-pressed"), "false");
    }
    console.log("Live Talk passed three turns, interruption and microphone release");
    await page.click(".samarth-panel .voice-edit");
    const question=page.locator(".samarth-panel .chat-compose > form textarea");
    assert.equal(await question.inputValue(),"Hello");
    await question.fill("ধান crop के बारे में");
    await page.context().setOffline(true);
    await page.waitForSelector(".samarth-panel .chat-compose > form button[type=submit]:disabled");
    await page.context().setOffline(false);
    await page.click(".samarth-panel .chat-compose > form button[type=submit]");
    await page.waitForFunction(()=>document.querySelector(".samarth-panel .chat-compose > form textarea").value==="");
    assert.equal(events.filter(e=>e.text==="ধান crop के बारे में").length,1);
    await page.waitForSelector(".samarth-panel .voice-edit");
    await page.click(".samarth-panel .voice-edit");
    await question.fill("Dropped turn");
    await page.click(".samarth-panel .chat-compose > form button[type=submit]");
    await page.locator(".samarth-panel").getByText("Connection lost. Tap to try again.").waitFor();
    assert.equal(events.filter(e=>e.text==="Dropped turn").length,1);
    await page.click(".samarth-panel .voice-edit");
    assert.equal(await question.inputValue(),"Dropped turn");
    await question.fill("Retry once");
    await page.click(".samarth-panel .chat-compose > form button[type=submit]");
    await page.locator(".samarth-panel").getByText("Samarth is ready",{exact:true}).waitFor();
    assert.equal(events.filter(e=>e.text==="Retry once").length,1);
    const metrics=await page.evaluate(()=>JSON.parse(sessionStorage.getItem("samarth.voice.metrics.v1")));
    assert(metrics.en.audioTurns>=10);
    assert(!JSON.stringify(metrics).includes("Hello"));
    await page.click(".samarth-trigger");
    await page.waitForFunction(()=>window.testMic.readyState==="live");
    await page.context().setOffline(true);
    await page.waitForFunction(()=>window.testMic.readyState==="ended");
    await page.context().setOffline(false);
    assert.equal(events.filter(e=>e.audio_end).length,3);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(address("dashboard"));
    const live = page.locator(".voice-stage .live-talk");
    await live.click();
    await page.waitForFunction(() => window.testMic?.enabled);
    await live.click();
    await page.waitForFunction(() => window.testMic?.readyState === "ended");
    assert.equal(await live.getAttribute("aria-pressed"), "false");
  } finally {
    await page.context().close();
  }
}
async function checkLanguages() {
  const { page } = await setup(390);
  try {
    const picker = page.locator(".language-picker select");
    await page.goto(address(""));
    await picker.selectOption("bn");
    await page
      .locator("h1")
      .filter({ hasText: /গ্রামীণ/ })
      .waitFor();
    await page.locator(".login-btn").click();
    await page.waitForSelector("#phone");
    assert.equal(await picker.inputValue(), "bn");
    await page.fill("#phone", "12345");
    await picker.selectOption("hi");
    await page.waitForFunction(() => document.documentElement.lang === "hi");
    assert.equal(await page.inputValue("#phone"), "12345");
    assert.match(await page.locator("#loginScreen h1").innerText(), /स्वागत/);
    await page.goto(address("start-business"));
    assert.equal(await picker.inputValue(), "hi");
    await page.fill("#idea", "Local shop");
    await page.selectOption("#type", "Shop");
    await picker.selectOption("bn");
    await page.waitForFunction(() => document.documentElement.lang === "bn");
    assert.equal(await page.inputValue("#idea"), "Local shop");
    assert.equal(await page.inputValue("#type"), "Shop");
    assert.equal(
      (await page.locator("#type option:checked").innerText()).trim(),
      "দোকান",
    );
    await page.reload();
    await page.waitForSelector("#idea");
    assert.equal(await picker.inputValue(), "bn");
    await page.evaluate(() =>
      window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
    );
    assert((await picker.boundingBox()).y < 40);
    await picker.selectOption("en");
    await page.waitForFunction(() => document.documentElement.lang === "en");
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    console.log("Language switching, saved preference and form state passed");
  } finally {
    await page.context().close();
  }
}
async function checkTheme() {
  const routes = [...new Set(Object.values(legacyPaths)), "/home-farming", "/missing"];
  const landingLayout = new Map();
  for (const signedIn of [false, true]) {
    const { page } = await setup(1440, false, signedIn);
    try {
      for (const route of routes) {
        if (signedIn === ["/", "/login"].includes(route)) continue;
        await page.goto(origin + route, { timeout: 20000 });
        await page.waitForSelector("h1, .welcome-message h2");
        assert.equal(new URL(page.url()).pathname, route);
        for (const width of [1440, 390, 320]) {
          await page.setViewportSize({ width, height: 900 });
          const theme = await page.evaluate(async () => {
            const heading = document.querySelector("h1, .welcome-message h2");
            const title = getComputedStyle(heading);
            const body = getComputedStyle(document.body);
            heading.getBoundingClientRect();
            await document.fonts.ready;
            const mismatches = [];
            function check(selector, expected) {
              for (const el of document.querySelectorAll(selector)) {
                const style = getComputedStyle(el);
                for (const [key, value] of Object.entries(expected)) {
                  if (!style[key].startsWith(value))
                    mismatches.push([el.className, key, style[key]]);
                }
              }
            }
            check(".brand-name,h1,h2,h3", { fontFamily: "Fraunces" });
            check(".orb-title,.ask-emblem > span:first-of-type", {
              fontFamily: "Hind",
              fontWeight: "700",
              fontSize: innerWidth <= 900 ? "17px" : "21px",
              letterSpacing: "normal",
            });
            const action = {
              fontFamily: "Hind",
              fontWeight: "600",
              fontSize: "14.5px",
              letterSpacing: "normal",
            };
            check(
              ".cta-btn,.submit-btn,.login-btn,.landing-primary,.primary-btn,.support-btn,.primary-button,.continue-button,.premium-button,.diagnostics button",
              { ...action, backgroundColor: "rgb(31, 75, 63)" },
            );
            check(
              ".pill-btn,.back-link,.back-button,.google-button,.quick-question,.landing-watch",
              { ...action, backgroundColor: "rgb(237, 230, 211)" },
            );
            return {
              mismatches,
              heading: title.fontFamily,
              body: body.fontFamily,
              background: body.backgroundColor,
              width: document.documentElement.scrollWidth,
              size: title.fontSize,
              homeLayout: [
                document.querySelector("header")?.offsetHeight,
                heading.getBoundingClientRect().left,
                document.querySelector(".ask-emblem, .orb-core")?.offsetWidth,
              ],
            };
          });
          const label = route + " at " + width;
          assert.match(theme.heading, /Fraunces/, label);
          assert.match(theme.body, /Hind/, label);
          assert.equal(theme.background, "rgb(247, 243, 232)", label);
          assert.equal(theme.width, width, label);
          assert.deepEqual(theme.mismatches, [], label);
          if (route === "/") landingLayout.set(width, theme.homeLayout);
          if (route === "/dashboard")
            assert.deepEqual(theme.homeLayout, landingLayout.get(width), label);
          if (["/", "/dashboard", "/loan-support"].includes(route))
            assert.equal(theme.size, width === 1440 ? "54px" : "34px", label);
        }
        const picker = page.locator(".language-picker select");
        assert.equal(await picker.locator("option").count(), 13);
        for (const [lang, script] of [
          ["as", /[\u0980-\u09ff]/],
          ["bn", /[\u0980-\u09ff]/],
          ["gu", /[\u0a80-\u0aff]/],
          ["hi", /[\u0900-\u097f]/],
          ["kn", /[\u0c80-\u0cff]/],
          ["ml", /[\u0d00-\u0d7f]/],
          ["mr", /[\u0900-\u097f]/],
          ["mni", /[\uabc0-\uabff]/],
          ["or", /[\u0b00-\u0b7f]/],
          ["pa", /[\u0a00-\u0a7f]/],
          ["ta", /[\u0b80-\u0bff]/],
          ["te", /[\u0c00-\u0c7f]/],
        ]) {
          await picker.selectOption(lang);
          await page.waitForFunction(
            (code) => document.documentElement.lang === code,
            lang,
          );
          assert.match(await page.title(), script, route);
          assert.match(
            await page.locator("h1, .welcome-message h2").first().textContent(),
            script,
            route,
          );
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth),
            320,
            route + " " + lang,
          );
        }
        await picker.selectOption("en");
      }
    } finally {
      await page.context().close();
    }
  }
  console.log(
    "Shared theme and responsive widths passed on",
    routes.length,
    "routes",
  );
}
async function landing(width) {
  const { page } = await setup(width);
  try {
    await page.goto(address("index.html"), { timeout: 20000 });
    await page.waitForSelector(".ask-emblem");
    assert.equal(page.url(), address(""));
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.querySelectorAll(".landing-fields"), (img) =>
          img.decode(),
        ),
      );
    });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    for (const link of await page
      .locator(".login-btn, .landing-primary")
      .all()) {
      assert.equal(await link.getAttribute("href"), "/login");
    }
    const animation = () =>
      page
        .locator(".ask-wave i")
        .first()
        .evaluate((node) => getComputedStyle(node).animationName);
    assert.equal(await animation(), "none");
    const rings = page.locator(".ask-float .orb-rings i");
    const rippleNames = () =>
      rings.evaluateAll((nodes) =>
        nodes.map((node) => getComputedStyle(node).animationName),
      );
    assert.deepEqual(await rippleNames(), Array(3).fill("none"));
    const photos = page.locator(".farm-controls button[aria-pressed]");
    assert.equal(await photos.count(), 6);
    await page.getByRole("button", { name: "Play slideshow" }).waitFor();
    for (const photo of await photos.all()) {
      await photo.click();
      assert.equal(await photo.getAttribute("aria-pressed"), "true");
      await page.locator(".landing-fields.is-current").evaluate(img => img.decode());
    }
    await page.emulateMedia({ reducedMotion: "no-preference" });
    assert.equal(await animation(), "samarth-pulse");
    assert.deepEqual(await rippleNames(), Array(3).fill("samarth-orb-pulse"));
    if (width === 1440) {
      await page
        .locator(".landing-fields:first-child.is-current")
        .waitFor({ timeout: 8500 });
    }
    await page.getByRole("button", { name: "Pause slideshow" }).click();
    await page.getByRole("button", { name: "Play slideshow" }).waitFor();
    await page.emulateMedia({ reducedMotion: "reduce" });

    const player = page.locator("dialog[open] iframe");
    assert.equal(await page.locator("iframe").count(), 0);
    await page.click(".landing-watch");
    await player.waitFor();
    assert.match(
      await player.getAttribute("src"),
      /^https:\/\/www\.youtube\.com\/embed\/odDVg6e5sKo/,
    );
    await page.keyboard.press("Escape");
    await page.locator("dialog").waitFor({ state: "detached" });

    const menu = page.locator(".landing-toggle");
    if (width <= 900) {
      await menu.click();
      assert.equal(await menu.getAttribute("aria-expanded"), "true");
    }
    await page.click('#landing-nav a[href="#services"]');
    await page.waitForURL(address("#services"));
    assert.equal(await menu.getAttribute("aria-expanded"), "false");
    assert.equal(await page.locator("#services article").count(), 4);
    for (const [i, phrase] of ["dairy", "grocery", "pump", "person"].entries()) {
      await page.locator("#services article button").nth(i).click();
      assert.ok((await page.innerText("#service-example")).includes(phrase));
    }
    await page.click("#install .install-app");
    await page.waitForSelector("#install [role=status]");
    await page.click(".landing-poster");
    await player.waitFor();
    await page.getByRole("button", { name: "Close tutorial" }).click();
    await page.locator("dialog").waitFor({ state: "detached" });
    const choice = page.getByRole("button", { name: "Small business owners" });
    await choice.click();
    assert.equal(await choice.getAttribute("aria-pressed"), "true");
    assert.match(await page.innerText("blockquote"), /grocery shop/);
    const reason = page.locator(".landing-reasons details").nth(1);
    await reason.locator("summary").click();
    assert(await reason.locator("p").isVisible());
    await page.click(".back-to-top");
    await page.waitForURL(address("#home"));
    await page.click(".ask-emblem");
    await page.waitForSelector("#phone");
    assert.equal(page.url(), address("login"));
    console.log("Public landing page passed", width);
  } finally {
    await page.context().close();
  }
}
async function flows() {
  const { page, events, saved } = await setup(1440);
  await page.goto(address("dashboard"));
  await page.waitForSelector("#phone");
  assert.equal(page.url(), address("login"));
  await page.fill("#phone", "9123456789");
  await page.click("#phoneForm button");
  await page.waitForSelector("#otpScreen.active");
  assert(await page.isDisabled("#resendButton"));
  await page.click("#changeNumberButton");
  await page.click("#phoneForm button");
  await page.waitForSelector("#otpScreen.active");
  await page.keyboard.type("123456");
  await page.click("#verifyButton");
  await page.waitForSelector("#orbBtn");
  assert.equal(page.url(), address("dashboard"));
  await page.waitForFunction(() =>
    document.querySelector(".weather-mini").textContent.includes("31°C"),
  );
  await page.click("#weatherToggle");
  assert.equal(await page.innerText(".weather-loc"), weather.location);
  await page.click("#weatherToggle");
  await page.click("#dashboardMenuBtn");
  await page.click('a[href="/profile"]');
  await page.waitForSelector("#profileContent");
  await page.reload();
  await page.waitForSelector("#profileContent");
  assert.equal(page.url(), address("profile"));
  assert.equal(await page.innerText("#profileName"), profile.full_name);
  await page.locator(".farm-fields input").first().fill("Rice");
  assert.equal(await page.isChecked(".farm-opt input"),false);
  await page.check(".farm-opt input");
  assert.equal(await page.isChecked(".farm-facts input"),false);
  await page.check(".farm-facts input");
  await page.getByText("Add a fact",{exact:true}).click();
  await page.fill(".farm-facts input:not([type=checkbox])","Tomatoes in pots");
  await page.click(".farm-panel form button[type=submit]");
  await page.getByText("Changes saved").waitFor();
  await page.goto(address("profile-setup"));
  await page.waitForSelector("#fullName");
  assert.equal(await page.inputValue("#fullName"), "Test User");
  await page.fill("#village", "Test village");
  await page.click('label[for="businessRunning"]');
  await page.click("#continueButton");
  await page.waitForSelector(".form-message.success");
  assert.equal(saved().village, "Test village");
  assert.equal(saved().business_status, "running");
  await page.waitForSelector("#orbBtn");
  await page.click("#orbBtn");
  // Chrome can take longer than a second to start the simulated audio device.
  const deadline = Date.now() + 5500;
  while (!events.includes("pcm") && Date.now() < deadline) {
    await page.waitForTimeout(50);
  }
  await page.click("#orbBtn");
  await page.getByText("Test answer", { exact: true }).waitFor();
  assert(events.includes("pcm"));
  assert(events.some((e) => e.activity_start));
  assert(events.some((e) => e.audio_end));
  assert(events.some(e=>e.farm?.crops==="Rice"));
  assert(events.some(e=>e.facts?.[0]==="Tomatoes in pots"));
  await page.waitForTimeout(300);
  assert(events.includes("saved-turn"));
  await page.goto(address("profile"));
  await page.click(".farm-panel summary");
  assert.equal(await page.innerText(".farm-panel details p"),"Test answer");
  await page.getByText("Continue this conversation",{exact:true}).click();
  assert.equal(await page.innerText("dialog aside p:last-child"),"Test answer");
  assert(!events.some(e=>e.exchange_id));
  await page.fill("dialog input","How often?");
  await page.click("dialog form button");
  await page.waitForSelector("dialog [role=log] p:nth-child(2)");
  assert(events.some(e=>e.exchange_id==="1"));
  assert.equal(await page.locator("dialog .answer-sources a").count(),1);
  assert.equal(await page.getAttribute("dialog .answer-sources a","href"),"https://icar.gov.in/");
  assert.match(await page.innerText("dialog .answer-sources"),/Last checked/);
  await page.keyboard.press("Escape");
  await page.getByText("Start a fresh chat",{exact:true}).click();
  await page.fill("dialog input","New topic");
  await page.click("dialog form button");
  await page.waitForSelector("dialog [role=log] p:nth-child(2)");
  const fresh = events.filter(e=>e.type==="auth").at(-1);
  assert(!fresh.exchange_id && !fresh.farm && !fresh.facts && !fresh.personal);
  assert.equal(await page.locator("dialog .answer-sources").count(),0);
  await page.keyboard.press("Escape");
  await page.waitForSelector(".farm-panel details:nth-of-type(2)");
  assert.equal(events.filter(e=>e==="saved-turn").length,2);
  const second=await page.context().newPage();
  second.setDefaultTimeout(5500);
  await second.goto(address("profile"));
  await second.locator(".farm-panel summary").first().click();
  await second.getByText("Continue this conversation",{exact:true}).first().click();
  await second.waitForSelector("dialog[open]");
  await page.locator(".farm-panel details").first().evaluate(el=>{el.open=true});
  await page.locator(".farm-panel details button.forget").first().click();
  await page.waitForSelector(".farm-panel details:nth-of-type(2)",{state:"detached"});
  await second.waitForSelector("dialog",{state:"detached"});
  await second.waitForSelector(".farm-panel details:nth-of-type(2)",{state:"detached"});
  await second.close();
  await page.route("**/farm_exchanges*",route=>route.request().method()==="POST"
    ?route.fulfill({status:503,headers:{"access-control-allow-origin":"*"},json:{message:"offline"}})
    :route.fallback());
  await page.locator(".farm-panel details").first().evaluate(el=>{el.open=true});
  await page.getByText("Continue this conversation",{exact:true}).click();
  await page.fill("dialog input","Offline test");
  await page.click("dialog form button");
  await page.getByText("Could not save this conversation.").waitFor();
  assert.equal(events.filter(e=>e.text==="Offline test").length,1);
  await page.fill("dialog input","Dropped turn");
  await page.click("dialog form button");
  await page.getByText("Sorry, I couldn't process that request.",{exact:true}).waitFor();
  assert.equal(events.filter(e=>e.text==="Dropped turn").length,1);
  await page.keyboard.press("Escape");
  await page.unroute("**/farm_exchanges*");
  await page.uncheck(".farm-opt input");
  await page.click(".farm-facts .forget");
  await page.click(".farm-panel form button[type=submit]");
  await page.getByText("Changes saved").waitFor();
  await page.reload();
  await page.waitForSelector(".farm-fields input");
  assert.equal(await page.isChecked(".farm-opt input"),false);
  assert.equal(await page.locator(".farm-facts input:not([type=checkbox])").count(),0);
  await page.click(".farm-panel summary");
  await page.getByText("Continue this conversation",{exact:true}).click();
  await page.fill("dialog input","Unsaved follow-up");
  await page.click("dialog form button");
  await page.waitForSelector("dialog [role=log] p:nth-child(2)");
  assert.deepEqual(events.filter(e=>e.type==="auth").at(-1).facts,[]);
  assert.equal(events.filter(e=>e==="saved-turn").length,2);
  await page.keyboard.press("Escape");
  await page.locator(".farm-panel details button.forget").first().click();
  await page.getByText("No saved conversations yet.").waitFor();
  await page.goBack();
  await page.waitForSelector("#orbBtn");
  await page.locator(".application-list button").first().click();
  const checklist=page.locator(".application-dialog");
  await checklist.getByRole("checkbox").first().check();
  await checklist.locator("button[type=submit]").click();
  await checklist.getByRole("status").waitFor();
  await page.keyboard.press("Escape");
  await page.click("#dashboardMenuBtn");
  await page.click("#logoutMenuItem");
  await page.waitForSelector("#phone");
  await page.goto(address("dashboard"));
  await page.waitForSelector("#phone");
  assert.equal(await page.locator("#orbBtn,.plot-form,.chat-history,.application-list").count(), 0);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), null);
  console.log(
    "OTP, login, weather, profile, dashboard microphone and logout passed",
  );
  for (const [file, intent] of [
    ["start-business", "start_business"],
    ["loan-support", "loan_support"],
    ["government-schemes", "government_schemes"],
  ]) {
    await page.goto(address(file));
    await page.waitForSelector("#location");
    for (const input of await page.locator("form input").all())
      await input.fill("Test");
    for (const select of await page.locator("form select").all())
      await select.selectOption({ index: 1 });
    await page.click("form button");
    if (intent === "start_business") {
      await page.waitForURL(address("login?next=business-chat"));
      await page.fill("#phone", "9123456789");
      await page.click("#phoneForm button");
      await page.waitForSelector("#otpScreen.active");
      await page.keyboard.type("123456");
      await page.click("#verifyButton");
    }
    await page.waitForSelector("#quickQuestions");
    assert.equal(page.url(), address("business-chat"));
    const context = await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem("samarthBusinessContext")),
    );
    assert.equal(context.intent, intent);
    assert.equal(context.location, "Test");
    assert(Object.values(context).every(Boolean));
    await page.locator(".quick-question").first().click();
    assert(await page.inputValue("#messageInput"));
    await page.keyboard.press("Enter");
    await page.getByText("Test answer", { exact: true }).waitFor();
    if(intent!=="start_business"){
      await page.click(".checklist-open");
      const program=page.locator(".application-dialog select").first();
      assert.equal(await program.inputValue(),intent==="loan_support"?"loan":"scheme");
      if(intent==="government_schemes"){
        await program.selectOption("pmkisan");
        assert(await checklist.getByRole("checkbox").first().isChecked());
        await checklist.getByText(/Still needed.*3/).waitFor();
        console.log("Checklist resumed after logout and a second OTP sign-in");
      }
      await page.keyboard.press("Escape");
    }
    const url = events.findLast(
      (e) => typeof e === "string" && e.startsWith("ws"),
    );
    assert.equal(new URL(url).search, "");
    assert.deepEqual(events.findLast(e => e.type === "auth").context, context);
    await page.click("#voiceButton");
    await page.waitForTimeout(500);
    await page.click("#voiceButton");
    await page.waitForFunction(
      () => document.querySelectorAll(".message.samarth").length === 2,
    );
    await page.click("#backButton");
    await page.waitForSelector("#location");
    assert.equal(page.url(), address(file));
    console.log(intent, "form, chat, voice and return passed");
  }
  await page.goto(address("weather-test"));
  await page.getByText("Run Full Test").click();
  await page.waitForSelector("#fullResult pre");
  // The advisory flow above signed in again. Legacy login links need a guest.
  await page.goto(address("dashboard"));
  await page.click("#dashboardMenuBtn");
  await page.click("#logoutMenuItem");
  await page.waitForSelector("#phone");
  assert.equal(await page.evaluate(() => sessionStorage.getItem("samarthBusinessContext")), null);
  await page.goto(address("frontend/pages/login.html?from=old#test"));
  await page.waitForSelector("#phone");
  assert.equal(page.url(), address("login?from=old#test"));
  await page.locator(".back-link").click();
  await page.waitForSelector(".landing-header");
  assert.equal(page.url(), address(""));
  await page.goto(address("pages/revenue.html"));
  await page.waitForSelector(".revenue-page");
  assert.equal(page.url(), address("revenue"));
  await page.goto(address("login"));
  const request = page.waitForRequest("**/auth/v1/authorize?**");
  await page.click("#googleButton");
  assert.equal(
    new URL((await request).url()).searchParams.get("redirect_to"),
    address("login"),
  );
  await page.context().close();
  console.log("Weather diagnostics and legacy paths passed");
}
