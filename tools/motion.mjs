// Records the real pose of the laptop and the section objects on every frame, driven by the
// mouse wheel, and reports how even the movement is. A late frame and a leap look the same to
// a visitor, but only this shows the leap. Close games and other heavy programs first.
//
//   npm run build && npm start -- -p 3100
//   node tools/motion.mjs http://127.0.0.1:3100              on the graphics card
//   node tools/motion.mjs http://127.0.0.1:3100 --slow=200   as if each frame took 200 ms
import { chromium } from "@playwright/test";

const [url = "http://127.0.0.1:3100", ...flags] = process.argv.slice(2);
const slow = Number(flags.find((flag) => flag.startsWith("--slow="))?.slice(7) ?? 0);
const args = ["--enable-gpu", "--ignore-gpu-blocklist"];
if (process.platform === "win32") args.push("--use-angle=d3d11");
const browser = await chromium.launch({ channel: "chromium", args });

try {
  const page = await browser.newPage({ viewport: { width: 1536, height: 730 } });
  await page.addInitScript((ms) => {
    // three.js announces its scenes to developer tools.
    const tools = new EventTarget();
    window.scenes = [];
    tools.addEventListener("observe", ({ detail }) => { if (detail.isScene) window.scenes.push(detail); });
    window.__THREE_DEVTOOLS__ = tools;
    if (ms) requestAnimationFrame(function wait() {
      const from = performance.now();
      while (window.recording && performance.now() - from < ms);
      requestAnimationFrame(wait);
    });
  }, slow);
  await page.goto(url);
  await page.waitForSelector(".is-animated");
  await page.waitForTimeout(6000);
  const size = await page.evaluate(() => {
    const lid = window.scenes.map((scene) => scene.getObjectByName("Lid")).find(Boolean);
    const slots = [...document.querySelectorAll("[data-object]")];
    window.log = [];
    requestAnimationFrame(function record(now) {
      if (window.recording) window.log.push({
        now, scroll: scrollY, turn: lid.parent.parent.rotation.y, lean: lid.rotation.x, height: lid.position.y,
        slots: slots.map((slot) => {
          const box = slot.getBoundingClientRect();
          return { name: slot.dataset.object, open: Number(slot.dataset.open ?? 0), at: (box.top + box.height / 2) / innerHeight };
        }),
      });
      requestAnimationFrame(record);
    });
    const hero = document.querySelector(".masthead");
    const gl = document.createElement("canvas").getContext("webgl2");
    const card = gl?.getExtension("WEBGL_debug_renderer_info");
    return {
      hero: hero.offsetHeight - hero.firstElementChild.clientHeight,
      page: document.documentElement.scrollHeight - innerHeight,
      card: card ? gl.getParameter(card.UNMASKED_RENDERER_WEBGL) : "unknown",
    };
  });
  console.log(size.card);
  await page.mouse.move(400, 400);

  /** Turn the wheel by `step` pixels every `wait` ms, and return every frame. */
  const scroll = async (from, distance, step, wait) => {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), from);
    await page.waitForTimeout(1500);
    await page.evaluate(() => { window.log.length = 0; window.recording = true; });
    const started = Date.now();
    for (let i = 1; i <= Math.ceil(Math.abs(distance) / step / .95); i += 1) {
      void page.mouse.wheel(0, Math.sign(distance) * step);
      await new Promise((done) => setTimeout(done, Math.max(0, started + i * wait - Date.now())));
    }
    await page.waitForTimeout(2500);
    return page.evaluate(() => { window.recording = false; return window.log; });
  };

  // Moves are given per 1/60 s, so screens of any speed can be compared.
  const even = (log, key) => {
    let [step, jolt, before] = [0, 0, 0];
    for (let i = 1; i < log.length; i += 1) {
      const move = (log[i][key] - log[i - 1][key]) / Math.max(1, log[i].now - log[i - 1].now) * 16.67;
      step = Math.max(step, Math.abs(move));
      jolt = Math.max(jolt, Math.abs(move - before));
      before = move;
    }
    return `${key} ${step.toFixed(2)}, jolt ${jolt.toFixed(2)}`;
  };
  console.log("\nLaptop: largest move and largest change of speed in one frame (lower is smoother)");
  for (const [name, step, wait] of [["slow", 60, 60], ["fast", 200, 40], ["flick", 600, 60]]) {
    for (const down of [true, false]) {
      const log = await scroll(down ? 0 : size.hero, (down ? 1 : -1) * size.hero, step, wait);
      const late = log.filter((frame, i) => i && frame.now - log[i - 1].now > 25).length;
      console.log(`  ${name} ${down ? "down" : "up"}`.padEnd(14), ["turn", "lean", "height"].map((key) => even(log, key)).join(" | "), `| ${log.length} frames, ${late} over 25 ms`);
    }
  }
  console.log("\nSection objects: how far open at the middle of the screen (higher is better)");
  for (const [name, step] of [["fast", 200], ["very fast", 400]]) {
    const log = await scroll(0, size.page, step, 60);
    const shown = log[0].slots.map(({ name: slot }, i) => {
      const frame = log.find((item) => item.slots[i].at <= .55);
      return `${slot} ${frame ? `${Math.round(frame.slots[i].open * 100)}%` : "not reached"}`;
    });
    console.log(`  ${name}`.padEnd(14), shown.join(" | "));
  }
} finally {
  await browser.close();
}
