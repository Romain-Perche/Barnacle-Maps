// Drives the app (serve.sh on :8000) with fakes and checks the phone QR card.
// Usage: NODE_PATH=/opt/playwright/node_modules node .factory/run/qr-scenario.cjs [outDir] [--smoke]
const { chromium } = require("playwright");
const path = require("path");
const { installFakes } = require("./fakes.cjs");
const out = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "/tmp/captures";
const smoke = process.argv.includes("--smoke");
const POS = { latitude: 48.8566101, longitude: 2.3522219 };
const results = [];
const check = (name, ok, info = "") => { results.push({ name, ok, info }); console.log(`${ok ? "PASS" : "FAIL"} ${name} ${info}`); };
async function decode(page) {
  return page.evaluate(async () => {
    const img = document.getElementById("phone-qr");
    const c = document.createElement("canvas"); c.width = c.height = 490;
    const i = new Image(); i.src = img.src; await i.decode();
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 490, 490); g.drawImage(i, 0, 0, 490, 490);
    const r = window.jsQR(g.getImageData(0, 0, 490, 490).data, 490, 490);
    return r && r.data;
  });
}
const card = (page) => page.evaluate(() => {
  const p = document.getElementById("phone"), q = document.getElementById("phone-qr").getBoundingClientRect();
  return { hidden: p.hidden, visible: !!p.offsetParent, url: document.getElementById("phone-url").textContent,
    href: document.getElementById("phone-link").href, stops: !document.getElementById("phone-stops").hidden,
    w: q.width, h: q.height, afterStatus: document.getElementById("status").nextElementSibling === p, routes: document.querySelectorAll("#routes li").length,
    status: document.getElementById("status").textContent };
});
async function search(page, q, pick = 0) {
  await page.fill("#search-input", q); await page.click("#search-form button[type=submit]");
  await page.locator("#results li button:not(.add-stop)").nth(pick).click();
}
(async () => {
  const browser = await chromium.launch();
  const state = {};
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, geolocation: POS, permissions: ["geolocation"] });
  await installFakes(ctx, state);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  await page.goto("http://localhost:8000/");
  await page.addScriptTag({ path: path.join(__dirname, "vendor/jsqr-1.4.0/dist/jsQR.js") });
  await page.waitForFunction(() => typeof window.qrcode === "function");
  let c = await card(page);
  check("no QR before destination", !c.visible);
  await search(page, "louvre");
  await page.waitForSelector("#phone:not([hidden])");
  c = await card(page); const d = await decode(page);
  const want = "https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=48.85661%2C2.35222%3B48.86061%2C2.33764";
  check("walk QR shown under summary", c.visible && c.afterStatus && c.routes === 2, JSON.stringify(c));
  check("walk QR decodes to link", d === want && c.url === want && c.href === want, d);
  if (smoke) { await browser.close(); process.exit(results.every((r) => r.ok) ? 0 : 1); }
  await page.screenshot({ path: `${out}/1-after.jpg`, type: "jpeg", quality: 70 });
  await page.locator("#routes li button").nth(1).click();
  c = await card(page); check("QR kept after picking route 2", c.visible && (await decode(page)) === want);
  state.osrm = "slow";
  await page.check("input[value=car]");
  await page.waitForTimeout(300); c = await card(page); check("QR hidden while recomputing", !c.visible, c.status);
  await page.waitForSelector("#phone:not([hidden])", { timeout: 8000 });
  const dc = await decode(page); check("car QR encodes car", dc === want.replace("foot", "car"), dc);
  await page.screenshot({ path: `${out}/2-after.jpg`, type: "jpeg", quality: 70 });
  state.osrm = "ok";
  await search(page, "eiffel");
  await page.waitForSelector("#phone:not([hidden])");
  const de = await decode(page); check("new destination encoded", de && de.endsWith("48.85837%2C2.29448") && de.includes("osrm_car"), de);
  state.osrm = "fail"; await page.check("input[value=foot]"); await page.waitForTimeout(800);
  c = await card(page); check("no QR when routing fails", !c.visible, c.status);
  state.osrm = "none"; await page.check("input[value=car]"); await page.waitForTimeout(800);
  c = await card(page); check("no QR when no route", !c.visible, c.status);
  await page.screenshot({ path: `${out}/3-after.jpg`, type: "jpeg", quality: 70 });
  // library missing
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 }, geolocation: POS, permissions: ["geolocation"] });
  await installFakes(ctx2, { noQrLib: true });
  const p2 = await ctx2.newPage(); await p2.goto("http://localhost:8000/");
  await search(p2, "louvre"); await p2.waitForSelector("#routes li"); await p2.waitForTimeout(300);
  c = await card(p2); check("no QR lib: routes ok, card hidden", !c.visible && c.routes === 2, c.status);
  await browser.close();
  process.exit(results.every((r) => r.ok) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
