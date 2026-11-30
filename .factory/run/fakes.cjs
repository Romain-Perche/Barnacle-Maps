// Playwright fakes, only for the cases the real services cannot be made to give on demand.
// unpkg, Nominatim, OSRM and OSM tiles are real (they are open from the VM); nothing is faked for them
// unless a state below asks for an error:
// state.osrm: "ok" (real OSRM) | "fail" (HTTP 500) | "none" (OSRM NoRoute answer) | "slow" (3 s delay, then real OSRM)
// state.noQrLib: true makes the qrcode-generator script fail to load (offline CDN, FR-010).
async function installFakes(context, state = {}) {
  state.osrm ??= "ok";
  state.log = [];
  await context.route("https://unpkg.com/qrcode-generator*/**", (route) => (state.noQrLib ? route.abort() : route.continue()));
  await context.route("https://routing.openstreetmap.de/**", async (route) => {
    state.log.push(route.request().url());
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    if (state.osrm === "fail") return json({ message: "boom" }, 500);
    if (state.osrm === "none") return json({ code: "NoRoute", message: "Impossible route between points", routes: [] });
    if (state.osrm === "slow") await new Promise((r) => setTimeout(r, 3000));
    route.continue();
  });
}
module.exports = { installFakes };
