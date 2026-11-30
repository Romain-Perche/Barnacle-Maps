// Drives the app (serve.sh on :8000) with the real unpkg, Nominatim, OSRM and tiles, and checks the phone QR card.
// Only OSRM errors/slowness and a missing QR library are faked (fakes.cjs).
// Usage: NODE_PATH=/opt/playwright/node_modules node .factory/run/qr-scenario.cjs [outDir] [--smoke]
const { chromium } = require("playwright");
const path = require("path");
const { installFakes } = require("./fakes.cjs");
const out = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "/tmp/captures";
const smoke = process.argv.includes("--smoke");
const POS = { latitude: 48.8566101, longitude: 2.3522219 }; // Paris, Hôtel de Ville
const results = [];
const check = (name, ok, info = "") => { results.push({ name, ok, info }); console.log(`${ok ? "PASS" : "FAIL"} ${name} ${info}`); };
const link = (mode, to) => "https://www.openstreetmap.org/directions?engine=fossgis_osrm_" + mode + "&route=" +
  encodeURIComponent(`${POS.latitude.toFixed(5)},${POS.longitude.toFixed(5)};${(+to.lat).toFixed(5)},${(+to.lon).toFixed(5)}`);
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
  return { visible: !!p.offsetParent, url: document.getElementById("phone-url").textContent,
    href: document.getElementById("phone-link").href, stops: !!document.getElementById("phone-stops").offsetParent,
    w: q.width, alt: document.getElementById("phone-qr").alt, afterStatus: document.getElementById("status").nextElementSibling === p,
    routes: document.querySelectorAll("#routes li").length, status: document.getElementById("status").textContent };
});
// Searches with the real Nominatim and picks the first result; returns that result (lat/lon as Nominatim gave them).
async function search(page, q, { stop = false } = {}) {
  await page.fill("#search-input", q);
  const resp = page.waitForResponse((r) => r.url().includes("nominatim") && r.url().includes(encodeURIComponent(q).replace(/%20/g, "+")) || r.url().includes("nominatim") && r.url().includes(encodeURIComponent(q)));
  await page.click("#search-form button[type=submit]");
  const found = await (await resp).json();
  await page.locator(stop ? "#results li button.add-stop" : "#results li button:not(.add-stop)").first().click();
  return found[0];
}
const shot = (page, f) => !smoke && page.screenshot({ path: `${out}/${f}`, type: "jpeg", quality: 70 });
(async () => {
  const browser = await chromium.launch();
  const state = {};
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, geolocation: POS, permissions: ["geolocation"] });
  await installFakes(ctx, state);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  await page.goto("http://localhost:8000/");
  await page.addScriptTag({ path: path.join(__dirname, "vendor/jsqr-1.4.0/dist/jsQR.js") });
  await page.waitForFunction(() => typeof window.qrcode === "function", null, { timeout: 15000 });
  let c = await card(page);
  check("no QR before destination", !c.visible);
  const louvre = await search(page, "Louvre Museum Paris");
  await page.waitForSelector("#phone:not([hidden])", { timeout: 20000 });
  c = await card(page); const d = await decode(page); const want = link("foot", louvre);
  check("walk QR shown under summary", c.visible && c.afterStatus && c.routes >= 1 && c.w >= 245, JSON.stringify(c));
  check("walk QR decodes to link", d === want && c.url === want && c.href === want, d);
  if (smoke) { await browser.close(); process.exit(results.every((r) => r.ok) ? 0 : 1); }
  await shot(page, "1-after.jpg");
  if (c.routes > 1) { await page.locator("#routes li button").nth(1).click(); c = await card(page); check("QR kept after picking route 2", c.visible && (await decode(page)) === want); }
  else check("QR kept after picking route 2", false, "only one route from OSRM, not tested");
  state.osrm = "slow";
  await page.check("input[value=car]");
  await page.waitForTimeout(400); c = await card(page); check("QR hidden while recomputing", !c.visible, c.status);
  await page.waitForSelector("#phone:not([hidden])", { timeout: 20000 });
  const dc = await decode(page); check("car QR encodes car", dc === link("car", louvre), dc);
  await shot(page, "2-after.jpg");
  state.osrm = "ok";
  const eiffel = await search(page, "Eiffel Tower Paris");
  await page.waitForTimeout(150); c = await card(page); check("old QR gone while recomputing", !c.visible || (await decode(page)) === link("car", eiffel), c.status);
  await page.waitForSelector("#phone:not([hidden])", { timeout: 20000 });
  const de = await decode(page); check("new destination encoded", de === link("car", eiffel), de);
  state.osrm = "fail"; await page.check("input[value=foot]"); await page.waitForTimeout(1000);
  c = await card(page); check("no QR when routing fails", !c.visible, c.status);
  await shot(page, "3-after.jpg");
  state.osrm = "none"; await page.check("input[value=car]"); await page.waitForTimeout(1000);
  c = await card(page); check("no QR when no route", !c.visible, c.status);
  // stops: note shown, link without the stop
  state.osrm = "ok";
  await search(page, "Place de la Bastille Paris", { stop: true });
  await page.check("input[value=foot]");
  await page.waitForSelector("#phone:not([hidden])", { timeout: 20000 });
  c = await card(page); const ds = await decode(page);
  check("stops note shown, link has no stop", c.stops && ds === link("foot", eiffel), ds);
  await shot(page, "4-after.jpg");
  // library missing
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 }, geolocation: POS, permissions: ["geolocation"] });
  await installFakes(ctx2, { noQrLib: true });
  const p2 = await ctx2.newPage(); await p2.goto("http://localhost:8000/");
  await search(p2, "Louvre Museum Paris"); await p2.waitForSelector("#routes li", { timeout: 20000 }); await p2.waitForTimeout(500);
  c = await card(p2); check("no QR lib: routes ok, card hidden", !c.visible && c.routes >= 1 && !(await p2.locator("img[src='']:visible, img:not([src]):visible").count()), c.status);
  await p2.screenshot({ path: `${out}/5-after.jpg`, type: "jpeg", quality: 70 });
  await browser.close();
  process.exit(results.every((r) => r.ok) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
