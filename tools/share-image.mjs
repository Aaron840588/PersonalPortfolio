/**
 * Makes the picture shown when the site's link is shared, from the site's own
 * fonts, laptop still and light trails. Start the site first, then:
 *
 *   node tools/share-image.mjs http://localhost:3000
 */
import { chromium } from "@playwright/test";

const [site = "http://localhost:3000"] = process.argv.slice(2);
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
// Without scripts the page stays as sent, so it can be rearranged safely.
const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, javaScriptEnabled: false });
const page = await context.newPage();
await page.goto(site);
await page.evaluate(() => {
  const light = document.querySelector(".hero-light").outerHTML;
  document.body.innerHTML = `
    <style>
      .share { position: relative; width: 1200px; height: 630px; overflow: hidden; background: radial-gradient(60rem 34rem at 78% 46%, #14203c, #070a12 72%); }
      .share .hero-light { position: absolute; inset: 40px -80px auto; width: 1360px; height: 560px; opacity: .75; }
      .share img { position: absolute; left: 474px; top: -44px; width: 740px; }
      .share div { position: absolute; left: 64px; top: 0; height: 100%; display: flex; flex-direction: column; justify-content: center; }
      .share h1 { font: 650 82px/.95 var(--font-display); letter-spacing: -.045em; }
      .share p { margin-top: 30px; font: 500 30px/1.35 var(--font-sans); color: var(--color-ink-2); }
      .share small { position: absolute; left: 64px; bottom: 44px; font: 500 23px var(--font-sans); color: var(--color-spark); }
    </style>
    <section class="share">${light}<img src="/models/laptop.webp" alt="">
      <div><h1>Aaron<br>Tagapan</h1><p>IT operations,<br>systems and support</p></div>
      <small>aarontagapan.vercel.app</small>
    </section>`;
  window.scrollTo(0, 0);
});
await page.locator(".share img").evaluate((image) => image.decode());
await page.evaluate(() => document.fonts.ready);
await page.locator(".share").screenshot({ path: "src/app/opengraph-image.jpg", type: "jpeg", quality: 88 });
await browser.close();
