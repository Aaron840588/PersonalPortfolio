/**
 * Saves the loading stills straight from the running site, so a still and its
 * live object always match. Start the site first, then:
 *
 *   node tools/stills.mjs http://localhost:3000 OUTPUT_DIR
 *
 * Writes transparent PNGs: laptop (1000x900), server, clipboard and headset (640x640).
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const [site = "http://localhost:3000", dir = "../objects"] = process.argv.slice(2);
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.addInitScript(() => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, options) {
    return original.call(this, type, type.startsWith("webgl") ? { ...options, preserveDrawingBuffer: true, antialias: true } : options);
  };
});
await page.goto(site);
await page.addStyleTag({ content: ".sculpture{width:1000px!important;height:900px!important;left:200px!important}.layer-object{width:484.85px!important}" });
await page.waitForSelector(".is-animated");
// Long enough for the keys to finish their greeting, even on a slow machine.
await page.waitForTimeout(12000);

async function save(name, selector) {
  const [size, data] = await page.evaluate((query) => {
    const canvas = document.querySelector(query);
    return [`${canvas.width}x${canvas.height}`, canvas.toDataURL("image/png")];
  }, selector);
  await writeFile(path.resolve(dir, `${name}.png`), Buffer.from(data.split(",")[1], "base64"));
  console.log(name, size);
}
await save("laptop", ".sculpture canvas");
for (const name of ["server", "clipboard", "headset"]) {
  const slot = `[data-object="${name}"]`;
  // Twice, because images above the slot may still be settling the layout.
  for (let i = 0; i < 2; i += 1) {
    await page.locator(slot).evaluate((el) => {
      const box = el.getBoundingClientRect();
      // Fully open and nearly facing the front.
      window.scrollTo({ top: box.top + scrollY - innerHeight + 0.63 * (innerHeight + box.height), behavior: "instant" });
    });
    await page.waitForTimeout(2500);
  }
  await save(name, `${slot} canvas`);
}
await browser.close();
