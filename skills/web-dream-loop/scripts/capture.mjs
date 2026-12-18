// Neutral capture for web-dream-loop.
// node capture.mjs --url <url> --frames <frames.json> --out <dir> [--only phone|desktop]
// Resolves playwright from the current working directory (the project), so run it from the project root.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => {
  if (v.startsWith("--")) a.push([v.slice(2), all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : true]);
  return a;
}, []));
if (!args.url || !args.frames || !args.out) {
  console.error("usage: node capture.mjs --url <url> --frames <frames.json> --out <dir> [--only phone|desktop]");
  process.exit(2);
}
const require = createRequire(path.join(process.cwd(), "noop.js"));
let chromium;
try { ({ chromium } = require("playwright")); } catch {
  console.error("playwright not found in this project. Ask the user, then: npm i -D playwright && npx playwright install chromium");
  process.exit(3);
}

const frames = JSON.parse(fs.readFileSync(args.frames, "utf8"));
const out = path.resolve(args.out);
fs.mkdirSync(out, { recursive: true });

const PROFILES = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, cpu: 4,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, isMobile: false, hasTouch: false, cpu: 1 },
};

const OBSERVE = () => {
  window.__m = { lcp: 0, cls: 0, longtasks: 0, errors: [] };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { window.__m.longtasks += l.getEntries().length; }).observe({ type: "longtask", buffered: true });
  addEventListener("error", (e) => window.__m.errors.push(String(e.message)));
};
const FPS = () => new Promise((res) => {
  let n = 0; const t0 = performance.now();
  const tick = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(tick); else res(Math.round(n / ((performance.now() - t0) / 1000))); };
  requestAnimationFrame(tick);
});

const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const report = { url: args.url, at: new Date().toISOString(), method: "playwright", profiles: {} };
const shots = [];

for (const [name, p] of Object.entries(PROFILES)) {
  if (args.only && args.only !== name) continue;
  const ctx = await browser.newContext({ viewport: p.viewport, deviceScaleFactor: p.deviceScaleFactor, isMobile: p.isMobile, hasTouch: p.hasTouch, userAgent: p.userAgent });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  if (p.cpu > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu }); }
  await page.addInitScript(OBSERVE);
  await page.goto(args.url, { waitUntil: "load", timeout: 90000 });
  const width = await page.evaluate(() => innerWidth);
  const perFrame = [];
  for (const f of frames) {
    if (f.selector) await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: "start" }), f.selector);
    else if (typeof f.scroll === "number") await page.evaluate((y) => scrollTo(0, y <= 1 ? y * (document.documentElement.scrollHeight - innerHeight) : y), f.scroll);
    await page.waitForTimeout(f.wait ?? 1500);
    const file = path.join(out, `${f.name}-${name}.png`);
    await page.screenshot({ path: file });
    shots.push(file);
    perFrame.push({ frame: f.name, fps: await page.evaluate(FPS) });
  }
  const m = await page.evaluate(() => ({ ...window.__m,
    transferKB: Math.round(performance.getEntriesByType("resource").reduce((a, e) => a + (e.transferSize || 0), 0) / 1024) }));
  report.profiles[name] = { innerWidth: width, ...m, consoleErrors, frames: perFrame };
  await ctx.close();
}

// Contact sheet: render the captures into one page and screenshot it.
const sheet = await browser.newPage({ viewport: { width: 1800, height: 1000 } });
const cells = shots.map((s) => `<figure><img src="data:image/png;base64,${fs.readFileSync(s).toString("base64")}"><figcaption>${path.basename(s)}</figcaption></figure>`).join("");
await sheet.setContent(`<style>body{margin:16px;font:12px monospace;display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;background:#eee}figure{margin:0}img{height:360px;display:block;border:1px solid #999}</style>${cells}`);
await sheet.screenshot({ path: path.join(out, "contact.png"), fullPage: true });
await browser.close();

fs.writeFileSync(path.join(out, "metrics.json"), JSON.stringify(report, null, 2));
for (const [n, r] of Object.entries(report.profiles)) {
  console.log(`${n}: innerWidth ${r.innerWidth} · LCP ${Math.round(r.lcp)} ms · CLS ${r.cls.toFixed(3)} · longtasks ${r.longtasks} · ${r.transferKB} kB · fps ${r.frames.map((f) => f.fps).join("/")} · errors ${r.consoleErrors.length + r.errors.length}`);
}
