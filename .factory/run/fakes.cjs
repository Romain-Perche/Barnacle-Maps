// Playwright fakes for the outside services (all blocked in the VM): unpkg CDN (served from
// .factory/run/vendor, see fetch-libs.sh), Nominatim search, OSRM routing, OSM tiles.
// state.osrm: "ok" | "fail" (HTTP 500) | "none" (NoRoute) | "slow" (3 s delay, then ok)
// state.noQrLib: true to make the qrcode-generator script fail to load (FR-010).
const fs = require("fs");
const path = require("path");
const V = path.join(__dirname, "vendor");
const PLACES = {
  louvre: { display_name: "Louvre Museum, Paris", lat: "48.8606111", lon: "2.3376440" },
  eiffel: { display_name: "Eiffel Tower, Paris", lat: "48.8583701", lon: "2.2944813" },
  bastille: { display_name: "Place de la Bastille, Paris", lat: "48.8531800", lon: "2.3691400" },
};
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");
const json = (route, body, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
async function installFakes(context, state = {}) {
  state.osrm ??= "ok";
  state.log = [];
  await context.route("https://unpkg.com/**", (route) => {
    const u = new URL(route.request().url());
    if (state.noQrLib && u.pathname.startsWith("/qrcode-generator")) return route.abort();
    const m = u.pathname.match(/^\/(leaflet|qrcode-generator)@([^/]+)\/(.*)$/);
    const f = m && path.join(V, `${m[1]}-${m[2]}`, m[3]);
    if (!f || !fs.existsSync(f)) return route.fulfill({ status: 404, body: "" });
    const type = f.endsWith(".css") ? "text/css" : f.endsWith(".png") ? "image/png" : "application/javascript";
    route.fulfill({ status: 200, contentType: type, headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(f) });
  });
  await context.route("https://nominatim.openstreetmap.org/**", (route) => {
    const q = (new URL(route.request().url()).searchParams.get("q") || "").toLowerCase();
    json(route, Object.entries(PLACES).filter(([k]) => q.includes(k)).map(([, v]) => v));
  });
  await context.route("https://routing.openstreetmap.de/**", async (route) => {
    const u = new URL(route.request().url());
    state.log.push(u.href);
    if (state.osrm === "fail") return json(route, { message: "boom" }, 500);
    if (state.osrm === "none") return json(route, { code: "NoRoute", routes: [] });
    if (state.osrm === "slow") await new Promise((r) => setTimeout(r, 3000));
    const pts = u.pathname.split("/").pop().split(";").map((p) => p.split(",").map(Number));
    const mk = (d, k) => ({ distance: 1500 * k, duration: 1100 * k, geometry: { type: "LineString", coordinates: pts.map(([x, y], i) => [x + (i && i < pts.length - 1 ? 0 : 0) + d * (i % 2), y + d]) } });
    const alt = u.searchParams.get("alternatives");
    json(route, { code: "Ok", routes: alt ? [mk(0, 1), mk(0.002, 1.2)] : [mk(0.003, 1.4)] });
  });
  await context.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({ status: 200, contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: PNG }));
}
module.exports = { installFakes, PLACES };
