/**
 * Takes the picture at the top of the README: the laptop at its second layer.
 * Start the site first, then:
 *
 *   node tools/hero-image.mjs http://localhost:3000
 *
 * Computers without a graphics card draw the laptop with rough edges to stay
 * quick. A still can take its time, so this asks for the full quality.
 */
import { chromium } from "@playwright/test";

const [site = "http://localhost:3000", output = ".github/portfolio.png"] = process.argv.slice(2);
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
await page.addInitScript(() => {
  const RENDERER = 0x9246;
  for (const context of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const read = context.prototype.getParameter;
    context.prototype.getParameter = function (name) { return name === RENDERER ? "Still picture" : read.call(this, name); };
  }
  // The site lowers its resolution 400 ms after a run of slow frames.
  const later = window.setTimeout;
  window.setTimeout = (run, delay, ...rest) => delay === 400 ? 0 : later(run, delay, ...rest);
});
await page.goto(site);
await page.waitForSelector(".hero-poster.opacity-0", { state: "attached", timeout: 60_000 });
await page.evaluate(() => {
  const hero = document.querySelector(".masthead");
  window.scrollTo({ top: .52 * (hero.offsetHeight - hero.firstElementChild.clientHeight), behavior: "instant" });
});
await page.waitForTimeout(12_000);
const width = await page.locator(".sculpture canvas").evaluate((canvas) => canvas.width / canvas.clientWidth);
await page.screenshot({ path: output, timeout: 60_000 });
console.log(output, `laptop drawn at ${width}x`);
await browser.close();
