/**
 * ECOQUEST — screenshot analyzer.
 *
 * Decodes every PNG in `.docs/visual-qa/` inside a real Chromium canvas and
 * prints objective numbers plus a coarse ASCII colour map. This lets a
 * text-only reviewer confirm that a screenshot is not blank, that the palette
 * matches the intended world (sky, grass, river, terracotta roofs) and how the
 * composition is laid out (horizon, island mass, focal cluster).
 *
 * Usage: node scripts/analyze-screenshots.mjs [file...]
 */
import { spawn } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const DIR = path.resolve(".docs/visual-qa");
const CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  path.join(process.env.LOCALAPPDATA ?? "", "ms-playwright/chromium-1255/chrome-win64/chrome.exe"),
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const browserPath = CANDIDATES.find((c) => existsSync(c));
if (!browserPath) {
  console.error("No Chromium-family browser found. Set CHROME_PATH.");
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const explicit = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const files = explicit.length
    ? explicit
    : (await readdir(DIR)).filter((f) => f.endsWith(".png")).sort().map((f) => path.join(DIR, f));

  const userDataDir = path.join(tmpdir(), `ecoquest-analyze-${Date.now()}`);
  const port = 9600 + Math.floor(Math.random() * 300);
  const browser = spawn(
    browserPath,
    [
      "--headless=new",
      "--disable-gpu-sandbox",
      "--enable-unsafe-swiftshader",
      "--no-first-run",
      "--no-default-browser-check",
      "--mute-audio",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  let wsUrl = null;
  for (let i = 0; i < 80 && !wsUrl; i += 1) {
    await sleep(250);
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      wsUrl = (await res.json()).webSocketDebuggerUrl;
    } catch {
      /* starting */
    }
  }
  if (!wsUrl) {
    browser.kill();
    console.error("Could not reach the browser DevTools endpoint.");
    process.exit(1);
  }

  const cdp = await connect(wsUrl);
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const session = cdp.session(sessionId);
  await session.send("Page.enable");
  await session.send("Runtime.enable");

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await session.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };

  for (const file of files) {
    const b64 = (await readFile(file)).toString("base64");
    const report = await evaluate(`
      (async () => {
        const B64 = ${JSON.stringify(b64)};
        const img = new Image();
        img.src = "data:image/png;base64," + B64;
        await img.decode();
        const W = img.naturalWidth, H = img.naturalHeight;

        // Full-ish sample for colour statistics.
        const sw = 320, sh = Math.max(1, Math.round((H / W) * 320));
        const sc = document.createElement("canvas");
        sc.width = sw; sc.height = sh;
        const sctx = sc.getContext("2d");
        sctx.drawImage(img, 0, 0, sw, sh);
        const sd = sctx.getImageData(0, 0, sw, sh).data;

        const seen = new Set();
        let sumR = 0, sumG = 0, sumB = 0, n = 0;
        const cat = { sky: 0, water: 0, grass: 0, soil: 0, roof: 0, white: 0, dark: 0, other: 0 };
        for (let p = 0; p < sd.length; p += 4) {
          const r = sd[p], g = sd[p + 1], b = sd[p + 2];
          seen.add(((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3));
          sumR += r; sumG += g; sumB += b; n += 1;
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          const sat = mx - mn;
          const lum = (r + g + b) / 3;
          if (lum > 232 && sat < 18) cat.white += 1;
          else if (b > 120 && b >= g - 6 && b > r + 12 && lum > 120) { if (g > 150 && lum > 180) cat.sky += 1; else cat.water += 1; }
          else if (g > r + 8 && g > b + 8) cat.grass += 1;
          else if (r > 130 && g > 90 && b < 120 && r > b + 30) cat.roof += 1;
          else if (lum < 62) cat.dark += 1;
          else if (r > 120 && g > 110 && b > 80 && r >= b) cat.soil += 1;
          else cat.other += 1;
        }
        const pct = (v) => Math.round((v / n) * 1000) / 10;

        // Coarse ASCII map.
        const cols = 58, rows = 26;
        const ac = document.createElement("canvas");
        ac.width = cols; ac.height = rows;
        const actx = ac.getContext("2d");
        actx.imageSmoothingEnabled = false;
        actx.drawImage(img, 0, 0, cols, rows);
        const ad = actx.getImageData(0, 0, cols, rows).data;
        let art = "";
        for (let y = 0; y < rows; y += 1) {
          let line = "";
          for (let x = 0; x < cols; x += 1) {
            const i = (y * cols + x) * 4;
            const r = ad[i], g = ad[i + 1], b = ad[i + 2];
            const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx - mn, lum = (r + g + b) / 3;
            let ch;
            if (lum > 236 && sat < 16) ch = " ";
            else if (b > 130 && b >= g - 10 && b > r + 10) ch = g > 170 && lum > 190 ? "." : "~";
            else if (g > r + 6 && g > b + 6) ch = lum > 175 ? "*" : lum > 120 ? "G" : "#";
            else if (r > 125 && g > 80 && b < 125 && r > b + 25) ch = lum > 150 ? "B" : "b";
            else if (lum < 60) ch = "X";
            else ch = ":";
            line += ch;
          }
          art += line + "\\n";
        }

        return {
          W, H,
          uniqueColors: seen.size,
          mean: [Math.round(sumR / n), Math.round(sumG / n), Math.round(sumB / n)],
          pct: {
            sky: pct(cat.sky), water: pct(cat.water), grass: pct(cat.grass),
            soil: pct(cat.soil), roof: pct(cat.roof), white: pct(cat.white),
            dark: pct(cat.dark), other: pct(cat.other),
          },
          art,
        };
      })()
    `);

    console.log("\n================================================================");
    console.log(path.basename(file), `${report.W}x${report.H}`, "uniqueColors:", report.uniqueColors);
    console.log("mean RGB:", report.mean.join(","), "| %:", JSON.stringify(report.pct));
    console.log("--------------------------------------------------------------");
    console.log(report.art.replace(/\n$/, ""));
  }

  await cdp.send("Target.closeTarget", { targetId }).catch(() => {});
  cdp.close();
  browser.kill();
}

async function connect(wsUrl) {
  const socket = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    socket.addEventListener("open", res, { once: true });
    socket.addEventListener("error", rej, { once: true });
  });
  let nextId = 1;
  const pending = new Map();
  const listeners = [];
  socket.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
      return;
    }
    for (const l of listeners) l(msg);
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  return {
    send,
    session: (sid) => ({ send: (m, p) => send(m, p, sid) }),
    on: (m, h) => listeners.push((msg) => { if (msg.method === m) h(msg.params); }),
    close: () => socket.close(),
  };
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});