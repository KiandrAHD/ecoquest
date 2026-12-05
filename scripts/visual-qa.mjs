/**
 * ECOQUEST — visual QA harness.
 *
 * Drives a real Chromium/Chrome build through the DevTools Protocol (no extra
 * npm dependency) and writes real screenshots of the running app to
 * `.docs/visual-qa/`. The canvas output is captured from the GPU compositor, so
 * the PNGs show what a player actually sees.
 *
 * Usage:
 *   node scripts/visual-qa.mjs --base http://localhost:5173
 *   node scripts/visual-qa.mjs --base http://localhost:4173 --only menu,map
 *   node scripts/visual-qa.mjs --base http://localhost:5173 --only districts
 *
 * Env:
 *   CHROME_PATH  override the browser executable.
 *
 * Preconditions: a dev/preview server is already running at --base.
 */
import { spawn } from "node:child_process";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const OUT_DIR = path.resolve(".docs/visual-qa");

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const BASE = argValue("base", "http://localhost:5173").replace(/\/$/, "");
const ONLY = argValue("only", "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

const CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  path.join(process.env.LOCALAPPDATA ?? "", "ms-playwright/chromium-1255/chrome-win64/chrome.exe"),
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

const browserPath = CANDIDATES.find((candidate) => existsSync(candidate));
if (!browserPath) {
  console.error("No Chromium-family browser found. Set CHROME_PATH.");
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const userDataDir = path.join(tmpdir(), `ecoquest-visual-qa-${Date.now()}`);
  const port = 9222 + Math.floor(Math.random() * 400);

  const browser = spawn(
    browserPath,
    [
      "--headless=new",
      "--disable-gpu-sandbox",
      "--enable-unsafe-swiftshader",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--mute-audio",
      "--force-device-scale-factor=1",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  let wsUrl = null;
  for (let attempt = 0; attempt < 80 && !wsUrl; attempt += 1) {
    await sleep(250);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      const json = await response.json();
      wsUrl = json.webSocketDebuggerUrl;
    } catch {
      /* browser still starting */
    }
  }
  if (!wsUrl) {
    browser.kill();
    console.error("Could not connect to the browser DevTools endpoint.");
    process.exit(1);
  }

  const cdp = await connect(wsUrl);
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const session = cdp.session(sessionId);

  await session.send("Page.enable");
  await session.send("Runtime.enable");
  await session.send("Log.enable");
  await session.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const consoleErrors = [];
  cdp.on("Runtime.exceptionThrown", (payload) => {
    consoleErrors.push(payload.exceptionDetails?.text ?? "unknown exception");
  });
  cdp.on("Log.entryAdded", (payload) => {
    if (payload.entry?.level === "error") consoleErrors.push(payload.entry.text);
  });

  const results = [];

  const diag = async (label) => {
    const data = await evaluate(`window.__ECOQUEST__?.diagnostics?.() ?? null`);
    if (data?.scenes?.length) {
      console.log(
        `  diag[${label}]:`,
        JSON.stringify(
          data.scenes.map((s) => ({
            key: s.key,
            active: s.active,
            objects: s.objects,
            graphics: s.graphics,
            zones: s.zones,
            texts: s.texts,
            zoom: s.zoom,
            scroll: [s.scrollX, s.scrollY],
          })),
        ),
      );
    }
    return data;
  };

  const activeScene = (data) => data?.scenes?.find((s) => s.active) ?? data?.scenes?.[0] ?? null;

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await session.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    }
    return result.value;
  };

  const viewport = async (width, height, mobile = false) => {
    await session.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile,
    });
    await sleep(500);
  };

  const capture = async (name) => {
    const { data } = await session.send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: false,
      fromSurface: true,
    });
    const file = path.join(OUT_DIR, `${name}.png`);
    await writeFile(file, Buffer.from(data, "base64"));
    results.push(name);
    console.log(`  captured ${path.relative(process.cwd(), file)}`);
  };

  /**
   * Boots the app, walks the React screens through the store, and waits until
   * the Phaser canvas has actually painted (two animation frames after ready).
   */
  const boot = async (screenName) => {
    await session.send("Page.navigate", { url: `${BASE}/` });
    await sleep(1200);
    await evaluate(`window.localStorage.clear(); location.reload(); true`);
    await sleep(1600);
    const screen = JSON.stringify(screenName);
    await evaluate(`
      (async () => {
        const mod = await import("/src/app/storeHandle.ts").catch(() => null);
        return Boolean(mod);
      })()
    `).catch(() => evalInPageFallback());
    return screen;
  };

  // The app has no URL router: navigate through the exposed debug handle, which
  // main.tsx installs in dev/preview builds.
  const goto = async (screenName) => {
    await evaluate(`
      (async () => {
        const handle = window.__ECOQUEST__;
        if (!handle) throw new Error("__ECOQUEST__ handle missing");
        handle.navigate(${JSON.stringify(screenName)});
        return handle.screen();
      })()
    `);
    await sleep(2600);
  };

  const evalInPageFallback = () => null;
  void boot;
  void evalInPageFallback;

  const wants = (key) => ONLY.length === 0 || ONLY.includes(key);

  console.log(`Using browser: ${browserPath}`);
  console.log(`Base URL: ${BASE}`);

  try {
    await session.send("Page.navigate", { url: `${BASE}/` });
    await sleep(2200);

    if (wants("landing")) {
      await viewport(1440, 900);
      await capture("01-landing-desktop");
      await evaluate(`
        (() => {
          const svg = document.querySelector('svg[aria-labelledby="valley-preview-title valley-preview-desc"]');
          svg?.scrollIntoView({ block: "center" });
          return Boolean(svg);
        })()
      `);
      await sleep(600);
      await capture("01b-landing-world-preview");
    }

    if (wants("menu")) {
      await viewport(1440, 900);
      await goto("menu");
      await capture("02-main-menu-desktop");
      const logoCount = await evaluate(`
        (() => {
          const imgs = [...document.querySelectorAll('img')].filter(i => !i.closest('header'));
          return {
            total: imgs.length,
            srcs: imgs.map(i => i.getAttribute('src')),
            unique: new Set(imgs.map(i => i.getAttribute('src'))).size,
          };
        })()
      `);
      console.log("  main menu images:", JSON.stringify(logoCount));
      await viewport(390, 844, true);
      await capture("03-main-menu-mobile");
      await viewport(1440, 900);
    }

    if (wants("map")) {
      await viewport(1440, 900);
      await goto("world-map");
      await sleep(1600);
      await diag("map-start");
      await capture("04-world-map-desktop");
      await evaluate(`
        (async () => {
          const { gameBridge } = await import("/src/game/bridge/eventBridge.ts");
          const { GAME_EVENTS } = await import("/src/game/bridge/events.ts");
          gameBridge.emit(GAME_EVENTS.MAP_ZOOM, { direction: "in" });
          return true;
        })()
      `);
      await sleep(900);
      await capture("04b-world-map-zoom-in");
      await evaluate(`
        (async () => {
          const { gameBridge } = await import("/src/game/bridge/eventBridge.ts");
          const { GAME_EVENTS } = await import("/src/game/bridge/events.ts");
          gameBridge.emit(GAME_EVENTS.MAP_ZOOM, { direction: "out" });
          return true;
        })()
      `);
      await sleep(900);
      await capture("04c-world-map-zoom-out");
      await evaluate(`window.__ECOQUEST__?.selectDistrict?.('green') ?? null`);
      await sleep(1600);
      await diag("map-green-focus");
      await capture("05-world-map-district-focus");
      await viewport(390, 844, true);
      await sleep(900);
      await diag("map-mobile");
      await capture("06-world-map-mobile");
      await viewport(1440, 900);
    }

    if (wants("game")) {
      await viewport(1440, 900);
      await evaluate(`window.__ECOQUEST__?.selectMission?.('save-our-river') ?? null`);
      await goto("game-prototype");
      await sleep(2400);
      const start = await diag("game-start");
      await capture("07-gameplay-desktop");
      const fullscreenButton = await evaluate(`
        (() => {
          const btn = document.querySelector('button[aria-label="Layar penuh"], button[aria-label="Keluar layar penuh"]');
          if (!btn) return null;
          const rect = btn.getBoundingClientRect();
          return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        })()
      `);
      if (fullscreenButton) {
        await session.send("Input.dispatchMouseEvent", { type: "mousePressed", x: fullscreenButton.x, y: fullscreenButton.y, button: "left", clickCount: 1 });
        await session.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: fullscreenButton.x, y: fullscreenButton.y, button: "left", clickCount: 1 });
        await sleep(1400);
        const fullscreenActive = await evaluate(`Boolean(document.fullscreenElement)`);
        console.log("  fullscreen active:", fullscreenActive);
        await capture("07b-gameplay-fullscreen");
        if (fullscreenActive) {
          await evaluate(`document.exitFullscreen?.().catch(() => undefined) ?? null`);
          await sleep(1000);
        }
      }
      await evaluate(`window.__ECOQUEST__?.walk?.('right', 900) ?? null`);
      await sleep(900);
      const walked = await diag("game-walked");
      await capture("08-gameplay-walking");
      const before = activeScene(start);
      const after = activeScene(walked);
      const moved = before && after && (before.scrollX !== after.scrollX || before.scrollY !== after.scrollY);
      console.log("  player moved (camera scroll changed):", Boolean(moved), [before?.scrollX, before?.scrollY], "→", [after?.scrollX, after?.scrollY]);
      await viewport(390, 844, true);
      await sleep(900);
      await diag("game-mobile");
      await capture("09-gameplay-mobile");
      await viewport(1440, 900);
      await sleep(400);

      // Full interaction loop: bridge → walk to hotspot → proximity → interact →
      // React learning panel opens, pauses the scene, and keeps progress on close.
      await evaluate(`
        (async () => {
          const { gameBridge } = await import("/src/game/bridge/eventBridge.ts");
          const { GAME_EVENTS } = await import("/src/game/bridge/events.ts");
          gameBridge.emit(GAME_EVENTS.FOCUS_HOTSPOT, { objectId: "clue-drain" });
          return true;
        })()
      `);
      await sleep(4200);
      const panel = await evaluate(
        `(() => { const d = document.querySelector('[role="dialog"]'); return d ? (d.querySelector('h2')?.textContent ?? '(no title)') : null; })()`,
      );
      console.log("  hotspot interaction opens panel:", JSON.stringify(panel));
      await capture("10-gameplay-learning-panel");
      const during = await evaluate(`
        (async () => {
          const { useAppStore } = await import("/src/stores/appStore.ts");
          const s = useAppStore.getState();
          return { visited: Object.keys(s.visitedObjects).length, paused: s.isPaused, panel: s.activePanel };
        })()
      `);
      console.log("  store while panel open:", JSON.stringify(during));
      await evaluate(`document.querySelector('[aria-label="Tutup panel belajar"]')?.click() ?? null`);
      await sleep(900);
      const resumed = await evaluate(`
        (async () => {
          const { useAppStore } = await import("/src/stores/appStore.ts");
          const s = useAppStore.getState();
          return { visited: Object.keys(s.visitedObjects).length, paused: s.isPaused, panel: s.activePanel, dialog: document.querySelector('[role="dialog"]') !== null };
        })()
      `);
      console.log("  after close (progress kept, resumed):", JSON.stringify(resumed));
      await diag("game-resumed");
      await capture("11-gameplay-resumed");
    }

    if (wants("districts")) {
      await viewport(1440, 900);
      // Unlock every mission for inspection so each district's own mission page
      // can be captured (locked districts still render a readable detail page).
      await evaluate(`
        (async () => {
          const { useGameStore } = await import("/src/stores/gameStore.ts");
          const { DISTRICTS } = await import("/src/data/districts.ts");
          const progression = useGameStore.getState().progression;
          const missions = { ...progression.missions };
          for (const district of DISTRICTS) {
            if (district.missionId) missions[district.missionId] = { ...missions[district.missionId], status: "available" };
          }
          useGameStore.setState({ progression: { ...progression, missions } });
          return true;
        })()
      `);
      const DISTRICTS_QA = [
        ["river", "save-our-river", "01-sungai"],
        ["market", "zero-waste-neighborhood", "02-pasar"],
        ["education", "clean-water-lessons", "03-pendidikan"],
        ["green", "grow-the-green", "04-hijau"],
        ["energy", "power-the-future", "05-energi"],
        ["waste", "circular-city", "06-waste"],
      ];
      for (const [districtId, missionId, slug] of DISTRICTS_QA) {
        await evaluate(`
          (() => {
            const handle = window.__ECOQUEST__;
            handle.selectDistrict(${JSON.stringify(districtId)});
            handle.navigate("district-detail");
            return handle.screen();
          })()
        `);
        await sleep(900);
        await capture(`12-district-detail-${slug}`);
        await evaluate(`
          (() => {
            const handle = window.__ECOQUEST__;
            handle.selectMission(${JSON.stringify(missionId)});
            handle.navigate("district-mission");
            return handle.screen();
          })()
        `);
        await sleep(900);
        await diag(`district-mission-${slug}`);
        await capture(`13-district-mission-${slug}`);
      }
      // Campaign overview stays separate from any district page.
      await evaluate(`window.__ECOQUEST__.navigate("mission-select")`);
      await sleep(700);
      await capture("14-campaign-overview-six-chapters");
    }

    if (consoleErrors.length) {
      console.log("\nBrowser console errors:");
      for (const message of consoleErrors.slice(0, 20)) console.log(`  - ${message}`);
    } else {
      console.log("\nNo browser console errors.");
    }
    console.log(`\n${results.length} screenshot(s) written.`);
  } finally {
    await cdp.send("Target.closeTarget", { targetId }).catch(() => {});
    cdp.close();
    browser.kill();
    await sleep(300);
    await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

/** Minimal CDP client over a single WebSocket connection. */
async function connect(wsUrl) {
  const socket = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = [];

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
      return;
    }
    for (const listener of listeners) listener(message);
  });

  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  return {
    send,
    session(sessionId) {
      return {
        send: (method, params) => send(method, params, sessionId),
      };
    },
    on(method, handler) {
      listeners.push((message) => {
        if (message.method === method) handler(message.params);
      });
    },
    close: () => socket.close(),
  };
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
