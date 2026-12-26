import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { extractText, getMeta } from "unpdf";
import { chase, settle, stepper } from "../src/components/hero/chase";

import { resume } from "../src/data/resume";

const routes = ["/", "/work/hh-hub", "/work/pet-care-crm", "/resume"];
const productionUrl = "https://aarontagapan.vercel.app";

for (const route of routes) {
  test(`${route} has working structure, metadata, and no critical accessibility issues`, async ({
    page,
  }) => {
    if (route === "/") test.slow();
    const response = await page.goto(route);

    expect(response?.ok()).toBeTruthy();
    await expect(page.locator("main#main-content")).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${productionUrl}${route === "/" ? "" : route}`,
    );

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    // Let one-off entrance animations finish so contrast is measured on the settled page.
    await page.waitForFunction(() =>
      document
        .getAnimations()
        .every(
          (animation) =>
            animation.playState !== "running" ||
            animation.effect?.getTiming().iterations === Infinity ||
            animation.timeline !== document.timeline,
        ),
    );
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
}

test("homepage actions and local navigation targets work", async ({ page, request }) => {
  await page.goto("/");

  await page.getByRole("link", { name: "View selected work" }).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.getByRole("heading", { name: "Selected work" })).toBeVisible();

  const internalHrefs = await page.locator('a[href^="/"]').evaluateAll((links) =>
    [...new Set(links.map((link) => link.getAttribute("href")).filter(Boolean))] as string[],
  );

  for (const href of internalHrefs) {
    const response = await request.get(href);
    expect(response.ok(), `${href} should respond successfully`).toBeTruthy();
  }
});

/** The different screenshots that the project page's close-ups link to. */
const screens = (page: Page) => page.locator('a.shot[href^="/projects/"]').evaluateAll((links) =>
  [...new Set(links.map((link) => link.getAttribute("href")))]);

test("case-study controls point to the expected demos, repositories, and images", async ({
  page,
}) => {
  await page.goto("/work/hh-hub");
  await expect(page.getByRole("link", { name: /View repository/ }).first()).toHaveAttribute(
    "href",
    "https://github.com/Aaron840588/food-operations-demo",
  );
  expect(await screens(page)).toHaveLength(4);

  await page.goto("/work/pet-care-crm");
  await expect(page.getByRole("link", { name: /Open public demo/ })).toHaveAttribute(
    "href",
    "https://pet-care-crm-demo.vercel.app",
  );
  expect(await screens(page)).toHaveLength(4);
});

test("resume PDF and custom not-found route remain usable", async ({ page, request }) => {
  const pdf = await request.get("/resume/Aaron_Tagapan_Resume.pdf");
  expect(pdf.ok()).toBeTruthy();
  expect(pdf.headers()["content-type"]).toContain("application/pdf");

  const response = await page.goto("/not-a-real-page");
  expect(response?.status()).toBe(404);
  await expect(page.locator("main#main-content")).toBeVisible();
  await expect(page.getByRole("link", { name: "Return to the portfolio" })).toHaveAttribute(
    "href",
    "/",
  );
});

test("resume PDF keeps the phone number private and matches the site's project claims", async ({ request }) => {
  const pdf = await request.get("/resume/Aaron_Tagapan_Resume.pdf");
  const { text } = await extractText(new Uint8Array(await pdf.body()), { mergePages: true });

  // Prove the text was readable before trusting that something is absent from it.
  expect(text).toContain("aarontagapan@gmail.com");
  expect(text).toContain("Gardenia");
  // Philippine mobile numbers, local or +63, with any common separators.
  expect(text).not.toMatch(/(?:\+?63|0)[\s().-]*9(?:[\s().-]*\d){9}/);
  expect(text).not.toMatch(/SaaS|client-facing/i);
});

test("the résumé PDF names itself in the browser tab", async ({ request }) => {
  const pdf = await request.get("/resume/Aaron_Tagapan_Resume.pdf");
  const { info } = await getMeta(new Uint8Array(await pdf.body()));
  expect(info.Title).toBe("Aaron Tagapan - Résumé");
  expect(info.Author).toBe("Aaron Tagapan");
});

test("the résumé page says exactly what the PDF says, without a phone number", async ({ page, request }) => {
  const pdf = await request.get("/resume/Aaron_Tagapan_Resume.pdf");
  // Line breaks and hyphens at line ends depend on the layout, so leave out all spaces.
  const plain = (text: string) => text.replace(/[\s\u00ad]+/g, "");
  const { text } = await extractText(new Uint8Array(await pdf.body()), { mergePages: true });
  const source = plain(text);
  const words = (value: unknown): string[] =>
    typeof value === "string" ? (value.startsWith("/") ? [] : [value]) : Object.values(value as object).flatMap(words);
  for (const line of words(resume)) expect(source, line).toContain(plain(line));

  await page.goto("/resume");
  const shown = await page.locator("article.cv").innerText();
  expect(plain(shown)).toContain(plain(resume.summary));
  expect(plain(shown)).toContain(plain(resume.experience.points[2]));
  expect(shown).not.toMatch(/(?:\+?63|0)[\s().-]*9(?:[\s().-]*\d){9}/);
});

test("project pages follow one record and zoom in on each screen", async ({ page }) => {
  for (const [route, stations, closeUps] of [["/work/hh-hub", 5, 5], ["/work/pet-care-crm", 6, 4]] as const) {
    await page.goto(route);
    await expect(page.locator(".run > li")).toHaveCount(stations);
    const shots = page.locator(".shot");
    await expect(shots).toHaveCount(closeUps);
    for (const shot of await shots.all()) {
      await shot.scrollIntoViewIfNeeded();
      await shot.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - innerHeight * .3));
      const mark = shot.locator(".shot-mark");
      await expect(mark).toHaveCSS("opacity", "1");
      // The part being talked about has to end up inside its frame.
      const outside = await mark.evaluate((el) => {
        const [part, frame] = [el.getBoundingClientRect(), el.parentElement!.getBoundingClientRect()];
        return Math.max(frame.left - part.left, frame.top - part.top, part.right - frame.right, part.bottom - frame.bottom) / frame.width;
      });
      expect(outside).toBeLessThan(.02);
    }
  }
});

test("shared links show the laptop picture on every page", async ({ page, request }) => {
  for (const route of routes) {
    await page.goto(route);
    const address = await page.locator('meta[property="og:image"]').getAttribute("content");
    const image = await request.get(new URL(address!).pathname);
    expect(image.headers()["content-type"]).toBe("image/jpeg");
    // Some chat apps skip pictures over 300 KB.
    expect((await image.body()).length).toBeLessThan(300_000);
  }
});

test("production responses include the expected security headers", async ({ request }) => {
  const response = await request.get("/");
  const headers = response.headers();

  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["permissions-policy"]).toContain("camera=()");
});

test("capture screenshots of all pages for visual audit", async ({ page }, testInfo) => {
  for (const route of routes) {
    await page.goto(route);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const image of await page.locator("main img:visible").all()) {
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveJSProperty("complete", true);
      expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({ path: testInfo.outputPath(`${route.replaceAll("/", "_") || "home"}.png`), fullPage: true });
  }
});

test("fictional H+H demo is linked with accurate scope", async ({ page }) => {
  for (const route of ["/", "/work/hh-hub"]) {
    await page.goto(route);
    await expect(page.locator('a[href="https://food-operations-erp-demo.vercel.app"]').first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Open H\+H demo/ }).first()).toBeVisible();
    if (route === "/work/hh-hub") {
      await expect(page.getByText("Original interface · fictional data", { exact: false }).first()).toBeVisible();
      await expect(page.getByText(/External account connections and private uploads/)).toBeVisible();
    }
  }
});

test("every page link, fragment, and screenshot has a valid local destination", async ({ page, request }) => {
  for (const route of routes) {
    await page.goto(route);
    const hrefs = await page.locator("a[href]").evaluateAll((links) =>
      [...new Set(links.map((link) => link.getAttribute("href")!))],
    );
    for (const href of hrefs) {
      if (href.startsWith("#")) {
        await expect(page.locator(href)).toHaveCount(1);
      } else if (href.startsWith("/")) {
        const url = new URL(href, "http://localhost");
        expect((await request.get(url.pathname)).ok(), href).toBeTruthy();
      } else {
        expect(href).toMatch(/^(https:\/\/|mailto:)/);
      }
    }
    await expect(page.locator("h1")).toHaveCount(1);
  }
});

test("keyboard skip link reaches main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
});

test("all routes reflow from narrow phones to large desktop screens", async ({ page }) => {
  for (const width of [320, 375, 768, 1024, 1200, 1280, 2048, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      expect(await page.evaluate(() =>
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ), `${route} at ${width}px`).toBeLessThanOrEqual(1);
    }
  }
});

test("the first phone screen shows the headline, both buttons and a large laptop", async ({ browser }) => {
  // Sizes with the browser's own bars on screen: iPhone SE, iPhone, Pixel, then held sideways.
  for (const [width, height, laptop] of [[375, 553, 160], [390, 664, 210], [412, 732, 260], [844, 340, 270], [667, 325, 250]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    const at = `${width} x ${height}`;
    for (const name of ["View selected work", "Read résumé"]) {
      await expect(page.getByRole("link", { name }).first(), `${name} at ${at}`).toBeInViewport({ ratio: 1 });
    }
    await expect(page.getByRole("heading", { level: 1 }), at).toBeInViewport({ ratio: 1 });
    const poster = (await page.locator(".hero-poster").boundingBox())!;
    expect(Math.min(poster.height, poster.width * .9), `laptop at ${at}`).toBeGreaterThan(laptop);
    await context.close();
  }
});

test("every link is large enough for a fingertip", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  for (const route of routes) {
    await page.goto(route);
    const small = await page.locator("a, button").evaluateAll((items) => items.flatMap((item) => {
      const box = item.getBoundingClientRect();
      const reach = parseFloat(getComputedStyle(item, "::after").height) || 0;
      return box.width && Math.max(box.height, reach) < 44 ? [`${item.textContent?.trim()} ${Math.round(box.height)}`] : [];
    }));
    expect(small, route).toEqual([]);
  }
  await context.close();
});

test("reduced motion and disabled JavaScript retain readable content", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:3100/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Read case study" })).toHaveCount(2);
  expect(await page.locator("h1").evaluate((heading) => getComputedStyle(heading).animationName)).toBe("none");
  await context.close();
});

test("hero 3D sculpture renders without errors and stays decorative", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  const canvas = page.locator("#main-content section").first().locator("canvas");
  await expect(canvas).toHaveCount(1, { timeout: 15_000 });
  await expect(canvas.locator("xpath=ancestor::*[@aria-hidden='true']").first()).toBeAttached();
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(600);
  expect(errors).toEqual([]);
});

test("reduced motion keeps the hero static and skips smooth scrolling", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:3100/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".sculpture canvas")).toHaveCount(0);
  await expect(page.locator("video.hero-light")).toHaveCount(0);
  await expect(page.locator("svg.hero-light")).toBeVisible();
  await expect(page.locator(".sculpture [style]")).toHaveCSS("background-image", /laptop\.webp/);
  expect(await page.evaluate(() => document.documentElement.classList.contains("lenis"))).toBe(false);
  await context.close();
});

test("the menu marks only the section on screen", async ({ page, isMobile }) => {
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const marked = nav.locator("[aria-current]");
  const jump = (top: number) => page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), top);

  await page.goto("/");
  await expect(marked).toHaveCount(0);
  await nav.getByRole("link", { name: "Work" }).click();
  await expect(marked).toHaveText("Work");
  // Often still gliding to Work here, which must not win over the logo.
  await page.getByRole("link", { name: "Aaron Tagapan, home" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(marked).toHaveCount(0);

  if (!isMobile) {
    await nav.getByRole("link", { name: "Skills" }).click();
    await expect(marked).toHaveText("Skills");
    // The jump below has to wait for the page to stop gliding.
    await expect.poll(() => page.locator("#skills").evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(88);
  }
  await jump(1e6);
  await expect(marked).toHaveCount(0);

  await nav.getByRole("link", { name: "Résumé" }).click();
  await expect(marked).toHaveText("Résumé");
  await page.getByRole("link", { name: "Aaron Tagapan, home" }).click();
  await expect(page).toHaveURL("/");
  await expect(marked).toHaveCount(0);
});

test("project pictures hold their space, so links to later sections land in place", async ({ page }) => {
  // Pictures that never arrive are the slowest connection there is.
  await page.route("**/_next/image**", (route) => route.abort());
  await page.goto("/#skills");
  for (const picture of await page.locator("#work .feature-front img").all()) {
    const { width, height } = await picture.evaluate((el: HTMLElement) => ({ width: el.offsetWidth, height: el.offsetHeight }));
    expect(height).toBeGreaterThan(width / 2);
  }
  await expect(page.locator("#skills")).toBeInViewport();
});

test("project index jumps to both projects", async ({ page }) => {
  await page.goto("/");
  for (const [name, id] of [["H+H Hub", "hh-hub"], ["Pet-Care CRM", "pet-care-crm"]]) {
    await page
      .getByRole("navigation", { name: "Jump to a project" })
      .getByRole("link", { name })
      .click();
    await expect(page.locator(`#${id} h3`)).toBeInViewport();
  }
});

/** Scroll to a share of the hero's pinned sequence. */
const scrollHero = (page: Page, share: number) => page.evaluate((progress) => {
  const hero = document.querySelector<HTMLElement>(".masthead")!;
  const range = hero.offsetHeight - hero.firstElementChild!.clientHeight;
  window.scrollTo({ top: range * progress, behavior: "instant" });
}, share);

test("scrolling pins the Blender laptop and reveals the desktop layer story", async ({ page, isMobile }) => {
  test.slow();
  const expect = test.expect.configure({ timeout: 15000 });
  if (!isMobile) await page.setViewportSize({ width: 1280, height: 720 });
  const light = page.locator("svg.hero-light path").first();
  const model = page.waitForResponse(response => response.url().endsWith("/models/laptop.glb"));
  await page.goto("/");
  expect((await model).ok()).toBeTruthy();
  const initial = await light.getAttribute("d");
  expect(initial).toBeTruthy();
  await expect(light).toHaveAttribute("vector-effect", "non-scaling-stroke");
  await expect(page.locator(".masthead")).toHaveClass(/is-animated/);
  if (!isMobile) {
    await expect(page.locator('.sculpture [style*="laptop.webp"]')).toHaveCSS("opacity", "0");
    await page.evaluate(() => window.scrollTo(0, window.innerHeight * .5));
    await expect.poll(() => page.locator(".sculpture canvas").evaluate(el => {
      const rect = el.getBoundingClientRect();
      return Math.abs(rect.left + rect.width / 2 - innerWidth / 2);
    })).toBeLessThan(2);
  }
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * (innerWidth < 1024 ? .3 : .9)));
  await expect(light).not.toHaveAttribute("d", initial!);
  if (!isMobile) {
    await scrollHero(page, 0.6);
    await expect(page.locator(".layer-row").last()).toHaveCSS("opacity", "1");
  }
  await expect.poll(() => page.locator(".hero-stage").evaluate(el => el.getBoundingClientRect().top)).toBe(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator(".hero-exit")).toHaveCSS("opacity", "1");
  await expect(light).toHaveAttribute("d", initial!);
  await expect.poll(() => page.locator(".sculpture canvas").evaluate(el =>
    Math.abs(el.clientWidth - el.closest(".sculpture")!.clientWidth),
  )).toBeLessThan(2);
});

test("the portfolio remains usable if the device cannot load", async ({ page }) => {
  await page.route("**/models/laptop.glb", route => route.abort());
  const failed = page.waitForEvent("requestfailed", request => request.url().endsWith("/models/laptop.glb"));
  await page.goto("/");
  await failed;
  await expect(page.locator(".sculpture canvas")).toHaveCount(0);
  await expect(page.locator(".sculpture [style]").first()).toHaveCSS("opacity", "1");
  await expect(page.getByRole("link", { name: "View selected work" })).toBeVisible();
});

test("project screenshots never cover their own caption while scrolling", async ({ page }) => {
  await page.goto("/");
  const figures = page.locator("#work article figure");
  await expect(figures).toHaveCount(2);
  for (let i = 0; i < 2; i += 1) {
    const caption = figures.nth(i).locator("figcaption");
    const image = figures.nth(i).locator('img:not([alt=""])');
    const captionTop = await caption.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    // From the caption just entering the bottom of the screen to well inside it.
    for (const inside of [40, 160, 320]) {
      await page.evaluate(({ y, inside: d }) => window.scrollTo(0, y - window.innerHeight + d), { y: captionTop, inside });
      await page.waitForTimeout(100);
      const gap = await caption.evaluate(
        (el, img) => el.getBoundingClientRect().top - (img as HTMLElement).getBoundingClientRect().bottom,
        await image.elementHandle(),
      );
      expect(gap).toBeGreaterThanOrEqual(0);
    }
  }
});

test("each section's object turns all the way round and comes apart in the middle", async ({ page }) => {
  test.slow();
  await page.goto("/");
  const objects = page.locator(".layer-object");
  await expect(objects).toHaveCount(3);
  for (let i = 0; i < 3; i += 1) {
    const object = objects.nth(i);
    // 0 is just entering at the bottom of the screen, 1 just leaving at the top.
    const visit = async (progress: number) => {
      const place = () => object.evaluate(async (el, share) => {
        // The heading rises as it scrolls in, one frame after the page moves. So each
        // scroll moves the goal by about a third, and it takes a few to get there.
        let off = Infinity;
        for (let tries = 0; tries < 6 && off >= 2; tries += 1) {
          for (let i = 0; i < 2; i += 1) await new Promise(requestAnimationFrame);
          const box = el.getBoundingClientRect();
          const top = Math.round(box.top + scrollY - innerHeight + share * (innerHeight + box.height));
          const end = document.documentElement.scrollHeight - innerHeight;
          off = Math.abs(Math.min(top, end) - scrollY);
          window.scrollTo({ top, behavior: "instant" });
        }
        return off;
      }, progress);
      // Images loading above can still move the page, so scroll until it holds.
      await place();
      await expect(object).toHaveAttribute("data-live", "", { timeout: 20_000 });
      await expect.poll(place, { intervals: [250] }).toBeLessThan(2);
      // Read everything together, once the object has stopped.
      return object.evaluate(async (el) => {
        // Parts stay out for a moment after a fast scroll, so give them time to shut.
        for (let still = 0, since = 0, last = ""; still < 12 || performance.now() - since < 900;) {
          await new Promise(requestAnimationFrame);
          const pose = `${el.dataset.turn} ${el.dataset.open}`;
          if (pose !== last) [still, since] = [0, performance.now()];
          still += 1;
          last = pose;
        }
        const box = el.getBoundingClientRect();
        return { turn: Number(el.dataset.turn), open: Number(el.dataset.open), at: (innerHeight - box.top) / (innerHeight + box.height) };
      });
    };
    const early = await visit(0.04);
    // Still closed while it comes in at the bottom of the screen.
    expect((await visit(0.3)).open).toBe(0);
    expect(early.open).toBe(0);
    expect(early.turn).toBeLessThan(-0.7 * Math.PI);
    // Fully open as it reaches the middle, not on its way out at the top.
    const middle = await visit(0.52);
    expect(middle.open).toBeGreaterThan(0.95);
    const late = await visit(0.97);
    expect(late.turn).toBeGreaterThan(middle.turn);
    // The page can end before the last object leaves; the others finish the turn closed.
    if (i < 2) {
      expect(late.turn - early.turn).toBeGreaterThan(1.6 * Math.PI);
      expect(late.open).toBeLessThan(0.05);
    }
    await expect(object.locator("canvas")).toHaveCount(1);
  }
  // All three share a single canvas.
  await expect(page.locator(".layer-object canvas")).toHaveCount(1);
});

test("section stills stay if their models cannot load", async ({ page }) => {
  await page.route("**/models/server.glb", (route) => route.abort());
  const failed = page.waitForEvent("requestfailed", (request) => request.url().endsWith("/server.glb"));
  await page.goto("/");
  const object = page.locator('[data-object="server"]');
  await object.scrollIntoViewIfNeeded();
  await failed;
  await expect(object.locator("canvas")).toHaveCount(0);
  await expect(object.locator("img")).toBeVisible();
});

test("the hero presents one layer at a time beside its text", async ({ page, isMobile }) => {
  test.skip(isMobile, "Phones show one caption at a time; see the next test");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator(".masthead")).toHaveClass(/is-animated/, { timeout: 15_000 });
  const lit = () => page.locator(".layer-row div").evaluateAll((rows) => rows.map((row) => Number(getComputedStyle(row).opacity) > 0.9));
  for (const [at, expected] of [[0.41, [true, false, false]], [0.52, [false, true, false]], [0.62, [false, false, true]]] as const) {
    await scrollHero(page, at);
    await expect.poll(lit).toEqual(expected);
  }
});

test("a hard flick passes every layer in order, both ways", async ({ page }) => {
  test.slow();
  await page.goto("/");
  await expect(page.locator(".masthead")).toHaveClass(/is-animated/, { timeout: 15_000 });
  await expect(page.locator('.sculpture [style*="laptop.webp"]')).toHaveCSS("opacity", "0", { timeout: 15_000 });
  /** Jump to a share of the hero and list the captions that light up on the way. */
  const flick = (share: number, until: number) => page.evaluate(async ([to, last]) => {
    const hero = document.querySelector<HTMLElement>(".masthead")!;
    const rows = [...document.querySelectorAll<HTMLElement>(".layer-row")];
    const seen: number[] = [];
    window.scrollTo({ top: to * (hero.offsetHeight - hero.firstElementChild!.clientHeight), behavior: "instant" });
    const started = performance.now();
    while (seen.at(-1) !== last && performance.now() - started < 12_000) {
      await new Promise(requestAnimationFrame);
      const lit = rows.flatMap((row, i) => Number(getComputedStyle(row).getPropertyValue("--on")) > .5 ? [i] : []);
      // Never two layers at once.
      if (lit.length > 1) return ["two at once"];
      if (lit.length && lit[0] !== seen.at(-1)) seen.push(lit[0]);
    }
    return seen;
  }, [share, until]);
  // A slow machine may draw too few frames to show every layer, but never out of order.
  const down = await flick(0.62, 2);
  expect(down.at(-1)).toBe(2);
  expect(down).toEqual([...down].sort());
  const up = await flick(0.4, 0);
  expect(up.at(-1)).toBe(0);
  expect(up).toEqual([...up].sort().reverse());
});

test("the 3D models stay light, and the last one ends open and facing you", async ({ page, request }) => {
  test.slow();
  const sizes = await Promise.all(["laptop", "server", "clipboard", "headset"].map(async (name) => (await (await request.get(`/models/${name}.glb`)).body()).length));
  expect(sizes.reduce((sum, size) => sum + size)).toBeLessThan(2_500_000);
  await page.goto("/");
  const headset = page.locator('[data-object="headset"]');
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect(headset).toHaveAttribute("data-live", "", { timeout: 20_000 });
  await expect.poll(async () => Number(await headset.getAttribute("data-open")), { timeout: 15_000 }).toBeGreaterThan(0.95);
  await expect.poll(async () => Math.abs(Number(await headset.getAttribute("data-turn")))).toBeLessThan(0.5);
});

test("section details sit beside their object on wide screens", async ({ page, isMobile }) => {
  test.skip(isMobile, "Phones stack them");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const top = (locator: ReturnType<typeof page.locator>) => locator.evaluate((el) => el.getBoundingClientRect().top + scrollY);
  const bottom = (name: string) => page.locator(`[data-object="${name}"]`).evaluate((el) => el.getBoundingClientRect().bottom + scrollY);
  expect(await top(page.getByRole("navigation", { name: "Jump to a project" }))).toBeLessThan(await bottom("server"));
  expect(await top(page.getByRole("heading", { name: "Business Analyst Intern" }))).toBeLessThan(await bottom("clipboard"));
  // Each project's links come before its picture, next to what it is.
  for (const name of ["#hh-hub", "#pet-care-crm"]) {
    const project = page.locator(name);
    expect(await top(project.getByRole("link", { name: "Read case study" }))).toBeLessThan(await top(project.locator("figure")));
  }
});

test("the live laptop clears the phone copy and the zoom links to the project", async ({ page, isMobile }) => {
  test.slow();
  if (isMobile) {
    // Preserve the WebGL frame for a pixel check, only in this browser context.
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
        return Reflect.apply(get, this, [type, type === "webgl2" ? { ...options, preserveDrawingBuffer: true } : options]);
      } as typeof get;
    });
  }
  await page.goto("/");
  const project = page.getByRole("link", { name: "Explore H+H Hub" });
  await expect(project).toBeHidden();
  await expect(page.locator(".hero-poster")).toHaveCSS("opacity", "0", { timeout: 15_000 });
  if (isMobile) {
    for (const [width, height] of [[375, 667], [412, 839], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => page.locator(".sculpture canvas").evaluate((canvas: HTMLCanvasElement) => {
        const copy = document.querySelector(".hero-copy")!.getBoundingClientRect();
        const rect = canvas.getBoundingClientRect();
        const image = document.createElement("canvas");
        image.width = rect.width;
        image.height = rect.height;
        const ctx = image.getContext("2d")!;
        ctx.drawImage(canvas, 0, 0, image.width, image.height);
        const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
        for (let i = pixels.length - 1; i >= 0; i -= 4) {
          if (pixels[i] > 200) return copy.top - rect.top - Math.floor(i / 4 / image.width);
        }
        return -1;
      })).toBeGreaterThan(8);
      await expect(page.locator(".hero-copy .btn").last()).toBeInViewport({ ratio: 1 });
    }
  }
  await scrollHero(page, 1);
  await project.click();
  await expect(page.locator("#hh-hub h3")).toBeInViewport();
});

test("the open laptop is never cut off at the top or bottom of its picture", async ({ page, isMobile }) => {
  test.slow();
  if (!isMobile) await page.setViewportSize({ width: 1280, height: 720 });
  // Preserve the WebGL frame for a pixel check, only in this browser context.
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
      return Reflect.apply(get, this, [type, type === "webgl2" ? { ...options, preserveDrawingBuffer: true } : options]);
    } as typeof get;
  });
  await page.goto("/");
  await expect(page.locator(".hero-poster")).toHaveCSS("opacity", "0", { timeout: 15_000 });
  // Shares of the scroll, with the moments when the lid swings shut in the middle.
  for (const share of [.28, .38, .435, .5, .515, .522, .53, .545, .6, .65]) {
    const trail = page.locator("svg.hero-light path").first();
    const before = await trail.getAttribute("d");
    await scrollHero(page, share);
    // The light trail follows every pose, so wait until it has moved and come to rest.
    await trail.evaluate(async (path, old) => {
      for (let still = 0, last = old; still < 12;) {
        await new Promise(requestAnimationFrame);
        const now = path.getAttribute("d");
        still = now !== old && now === last ? still + 1 : 0;
        last = now;
      }
    }, before);
    const [solid, edge] = await page.locator(".sculpture canvas").evaluate((canvas: HTMLCanvasElement) => {
      const image = document.createElement("canvas");
      image.width = canvas.width;
      image.height = canvas.height;
      const ctx = image.getContext("2d")!;
      ctx.drawImage(canvas, 0, 0);
      const count = (y: number, height: number) => {
        const pixels = ctx.getImageData(0, y, image.width, height).data;
        let found = 0;
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 240) found += 1;
        return found;
      };
      return [count(0, image.height), count(0, 1) + count(image.height - 1, 1)];
    });
    expect(solid, `the laptop is drawn at ${share}`).toBeGreaterThan(1000);
    expect(edge, `solid pixels on the edge at ${share}`).toBe(0);
  }
});

test("a fast scroll never makes the laptop's lid leap", async ({ page, isMobile }) => {
  test.slow();
  test.skip(isMobile, "The same clock and parts drive both layouts");
  await page.setViewportSize({ width: 1366, height: 768 });
  // three.js announces its scenes to developer tools, which gives the real pose of every part.
  await page.addInitScript(() => {
    const tools = new EventTarget();
    const scenes: unknown[] = [];
    tools.addEventListener("observe", (event) => scenes.push((event as CustomEvent).detail));
    Object.assign(window, { __THREE_DEVTOOLS__: tools, scenes });
  });
  await page.goto("/");
  await expect(page.locator(".masthead")).toHaveClass(/is-animated/, { timeout: 15_000 });
  await expect(page.locator(".hero-poster")).toHaveCSS("opacity", "0", { timeout: 15_000 });
  const widest = await page.evaluate(async () => {
    type Part = { rotation: { x: number }; position: { y: number } };
    type Scene = { isScene?: boolean; getObjectByName: (name: string) => Part | undefined };
    const scene = (window as unknown as { scenes: Scene[] }).scenes.find((item) => item.isScene && item.getObjectByName("Lid"))!;
    const lid = scene.getObjectByName("Lid")!;
    const hero = document.querySelector<HTMLElement>(".masthead")!;
    const far = hero.offsetHeight - hero.firstElementChild!.clientHeight;
    const found = { lean: 0, height: 0, moved: 0 };
    for (const to of [far * .99, 0]) {
      window.scrollTo({ top: to, behavior: "instant" });
      const started = performance.now();
      let [time, lean, height] = [Number(document.timeline.currentTime), lid.rotation.x, lid.position.y];
      while (performance.now() - started < 4000) {
        await new Promise(requestAnimationFrame);
        const now = Number(document.timeline.currentTime);
        // Per second. Below about 15 frames a second a leap no longer shows; the next test covers it.
        const step = Math.max(.001, (now - time) / 1000);
        found.lean = Math.max(found.lean, Math.abs(lid.rotation.x - lean) / step);
        found.height = Math.max(found.height, Math.abs(lid.position.y - height) / step);
        found.moved += Math.abs(lid.rotation.x - lean);
        [time, lean, height] = [now, lid.rotation.x, lid.position.y];
      }
    }
    return found;
  });
  expect(widest.moved, "the lid opened and shut").toBeGreaterThan(4);
  // The lid used to shut in three frames, at up to 90 radians a second.
  expect.soft(widest.lean).toBeLessThan(30);
  expect.soft(widest.height).toBeLessThan(30);
});

test("a section object stays open between two turns of the wheel", async ({ page }, info) => {
  test.slow();
  test.skip(info.project.name !== "desktop-chromium", "Turns of the wheel are a desktop matter.");
  await page.goto("/");
  await expect(page.locator(".hero-poster")).toHaveCSS("opacity", "0", { timeout: 20_000 });
  const object = page.locator('[data-object="server"]');
  await object.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight, behavior: "instant" }));
  await expect(object).toHaveAttribute("data-live", "", { timeout: 20_000 });
  await page.waitForTimeout(1500);
  const { most, drop } = await object.evaluate(async (el) => {
    let [most, drop] = [0, 0];
    const box = el.getBoundingClientRect();
    const middle = scrollY + box.top + box.height / 2 - innerHeight / 2;
    while (scrollY < middle - 2) {
      // A fifth of a screen in a quarter of a second, then a short pause.
      const [from, started] = [scrollY, performance.now()];
      for (let past = 0; past < 600;) {
        await new Promise(requestAnimationFrame);
        past = performance.now() - started;
        window.scrollTo({ top: Math.min(middle, from + Math.min(1, past / 250) * innerHeight * .2), behavior: "instant" });
        const open = Number(el.dataset.open);
        most = Math.max(most, open);
        drop = Math.max(drop, most - open);
      }
    }
    return { most, drop };
  });
  expect(most).toBeGreaterThan(.8);
  expect(drop).toBeLessThan(.1);
});

test("a section object is open by the middle of the screen on a fast scroll", async ({ page, isMobile }) => {
  test.slow();
  test.skip(isMobile, "The same code opens them on phones");
  await page.goto("/");
  // Let everything load first: the laptop, then the object that is prepared last.
  await expect(page.locator(".hero-poster")).toHaveCSS("opacity", "0", { timeout: 20_000 });
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect(page.locator('[data-object="headset"]')).toHaveAttribute("data-live", "", { timeout: 20_000 });
  const object = page.locator('[data-object="server"]');
  await object.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 3, behavior: "instant" }));
  // Its canvas moves in once the model is ready, well before it can be seen.
  await expect(object.locator("canvas")).toHaveCount(1, { timeout: 20_000 });
  await page.waitForTimeout(500);
  const open = await object.evaluate(async (el) => {
    const from = scrollY;
    const started = performance.now();
    const box = el.getBoundingClientRect();
    // Stop there, or a slow machine would jump past the middle to where it shuts again.
    const middle = from + box.top + box.height / 2 - innerHeight / 2;
    // Three screens a second.
    while (true) {
      await new Promise(requestAnimationFrame);
      const box = el.getBoundingClientRect();
      if (box.top + box.height / 2 < innerHeight * .55) {
        // Read it once the object has been drawn at this place.
        await new Promise(requestAnimationFrame);
        return Number(el.dataset.open);
      }
      window.scrollTo({ top: Math.min(middle, from + (performance.now() - started) / 1000 * innerHeight * 3), behavior: "instant" });
    }
  });
  expect(open).toBeGreaterThan(.8);
});

test("phones get the whole layer story, one caption at a time", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Phone layout only");
  await page.goto("/");
  await expect(page.locator(".masthead")).toHaveClass(/is-animated/, { timeout: 15_000 });
  const copy = page.locator(".hero-copy");
  // Both buttons fit on the first screen, because the hero stays pinned there.
  const last = page.getByRole("link", { name: "Read résumé" }).first();
  expect(await last.evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
  const rows = page.locator(".layer-row");
  const shown = () => rows.evaluateAll((all) => all.map((row) => Number(getComputedStyle(row).opacity) > 0.9));
  for (const [at, expected] of [[0.41, [true, false, false]], [0.52, [false, true, false]], [0.62, [false, false, true]]] as const) {
    await scrollHero(page, at);
    await expect.poll(shown).toEqual(expected);
    await expect(copy).toHaveCSS("opacity", "0");
    // The caption sits fully on screen, below the header.
    const box = await rows.nth(expected.indexOf(true)).boundingBox();
    expect(box!.y).toBeGreaterThan(200);
    expect(box!.y + box!.height).toBeLessThanOrEqual(await page.evaluate(() => innerHeight));
  }
  await scrollHero(page, 1);
  await expect.poll(shown).toEqual([false, false, false]);
  await scrollHero(page, 0);
  await expect(copy).toHaveCSS("opacity", "1");
});

test("the hero ends by going through the laptop's screen", async ({ page }) => {
  test.slow();
  await page.goto("/");
  await expect(page.locator(".masthead")).toHaveClass(/is-animated/, { timeout: 15_000 });
  await expect(page.locator('.sculpture [style*="laptop.webp"]')).toHaveCSS("opacity", "0", { timeout: 15_000 });
  const layer = page.locator(".hero-dive");
  const box = () => layer.locator("img").evaluate((el) => {
    const { left, right, top, width } = el.getBoundingClientRect();
    return { left, right, top, width };
  });
  await expect(layer).toHaveCSS("visibility", "hidden");
  // It starts as small as the laptop's display, squarely inside the canvas.
  await scrollHero(page, 0.76);
  await expect(layer).toHaveCSS("visibility", "visible");
  await expect.poll(async () => (await box()).width / await page.evaluate(() => innerWidth)).toBeLessThan(0.8);
  // Out of reach of the keyboard until it can be read.
  await expect(page.getByRole("link", { name: "Explore H+H Hub", includeHidden: true })).toHaveCSS("visibility", "hidden");
  // Turning a tablet or resizing the window halfway must keep the two together.
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: width - 20, height });
  await scrollHero(page, 0.76);
  const apart = () => page.evaluate(() => {
    const picture = document.querySelector(".hero-dive img")!.getBoundingClientRect();
    const canvas = document.querySelector(".sculpture canvas")!.getBoundingClientRect();
    return Math.abs(picture.left + picture.width / 2 - canvas.left - canvas.width / 2) / canvas.width;
  });
  await expect.poll(apart).toBeLessThan(0.02);
  // It ends past both sides of the window, with the project named below.
  await scrollHero(page, 1);
  await expect.poll(async () => {
    const { left, right } = await box();
    return left <= 0 && right >= await page.evaluate(() => innerWidth);
  }).toBe(true);
  await expect(layer.getByText("Food-operations app for a client")).toHaveCSS("opacity", "1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await scrollHero(page, 0);
  await expect(layer).toHaveCSS("visibility", "hidden");
});

test("reduced motion shows each object as a still", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  const models: string[] = [];
  page.on("request", (request) => { if (request.url().endsWith(".glb")) models.push(request.url()); });
  await page.goto("/");
  const objects = page.locator(".layer-object");
  for (let i = 0; i < 3; i += 1) {
    await objects.nth(i).scrollIntoViewIfNeeded();
    await expect(objects.nth(i).locator("img")).toBeVisible();
  }
  await expect(page.locator(".layer-object canvas")).toHaveCount(0);
  expect(models).toEqual([]);
  await context.close();
});

test("the skills panel connects each project to the skills it used", async ({ page, isMobile }) => {
  await page.goto("/");
  const panel = page.locator(".patch");
  await panel.scrollIntoViewIfNeeded();
  const lit = () => panel.locator("li[data-live]").evaluateAll((ports) => ports.map((port) => port.firstElementChild!.nextSibling!.textContent));
  const internship = panel.getByRole("button", { name: /MIS internship/ });
  await expect(panel.getByRole("button", { name: /H\+H Hub/ })).toHaveAttribute("aria-pressed", "true");
  await internship.focus();
  await page.keyboard.press("Enter");
  await expect(internship).toHaveAttribute("aria-pressed", "true");
  await expect.poll(lit).toEqual(["Requirements", "Process flows", "Functional specifications", "UAT", "QA"]);
  // One cable for each lit port on wide screens; phones only light the ports.
  if (isMobile) await expect(panel.locator("svg")).toBeHidden();
  else await expect(panel.locator("svg path")).toHaveCount(5);
  // The same facts are available as text.
  await expect(panel.locator("li", { hasText: "Firebase" })).toContainText("used: Pet-Care CRM");
  await panel.getByRole("button", { name: /School and my own PC/ }).click();
  await expect.poll(lit).toEqual(["Windows 10/11", "Hardware diagnostics", "Driver management", "VirtualBox", "Linux fundamentals", "PC assembly"]);
});

test("internship sheets stack beside their text and never cover it", async ({ page, isMobile }) => {
  await page.goto("/");
  const steps = page.locator(".steps > li");
  await expect(steps).toHaveCount(3);
  for (let i = 0; i < 3; i += 1) {
    const text = steps.nth(i).locator("p").last();
    // Twice, because images above may still be settling the layout.
    for (let k = 0; k < 2; k += 1) {
      await text.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await page.waitForTimeout(250);
    }
    expect(await text.evaluate((el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(left + width / 3, top + height / 2));
    })).toBe(true);
    await expect(steps.nth(i).locator(".sheet-page")).not.toHaveAttribute("data-draw", "wait");
  }
  if (isMobile) return;
  // By the last step the earlier sheets are still there, underneath.
  const tops = await page.locator(".sheet").evaluateAll((all) => all.map((sheet) => sheet.getBoundingClientRect().top));
  expect(Math.max(...tops.slice(0, 2)) - Math.min(...tops)).toBeLessThan(40);
});

test("the project page opens with its real dashboard, and phones load the small one once", async ({ page }, info) => {
  const pictures: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/models/hub")) pictures.push(pathname);
  });
  await page.goto("/");
  await expect(page.locator(".masthead.is-animated")).toBeVisible();
  await page.evaluate(() => {
    const hero = document.querySelector<HTMLElement>(".masthead")!;
    window.scrollTo({ top: hero.offsetHeight - hero.firstElementChild!.clientHeight, behavior: "instant" });
  });
  const picture = page.locator(".hero-dive img");
  await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain(
    info.project.name.startsWith("mobile") ? "/models/hub-small.webp" : "/models/hub.webp");
  if (info.project.name.startsWith("mobile")) expect(pictures).not.toContain("/models/hub.webp");

  for (const route of ["/work/hh-hub", "/work/pet-care-crm"]) {
    await page.goto(route);
    const dashboard = page.locator("section[aria-labelledby=case-title] figure img");
    await expect(dashboard).toBeInViewport({ ratio: 0.5 });
  }
});

test("one flick of the wheel never makes the laptop leap to its next pose", () => {
  for (const [time, limit] of [[.26, 4.2], [.36, Infinity]] as const) {
    for (const goal of [1, -2 * Math.PI]) {
      const item = { value: 0, speed: 0 };
      let [frames, widest] = [0, 0];
      while (item.value !== goal && frames < 300) {
        const before = item.value;
        chase(item, goal, time, 1 / 60, limit);
        widest = Math.max(widest, Math.abs(item.value - before));
        // It never swings past the pose it was sent to.
        expect(Math.abs(item.value)).toBeLessThanOrEqual(Math.abs(goal));
        frames += 1;
      }
      expect(widest).toBeLessThan(Math.min(limit / 60 + .001, Math.abs(goal) * .06));
      // A whole turn still arrives in well under three seconds.
      expect(frames).toBeLessThan(150);
    }
  }
});

test("a movement takes as long on a slow device as on a fast one", () => {
  const seconds = (step: number) => {
    const item = { value: 0, speed: 0 };
    let time = 0;
    while (item.value < .99 && time < 10) {
      chase(item, 1, .1, step, .8);
      time += step;
    }
    return time;
  };
  // It can only be out by the length of a frame, and a tenth for the rounder steps.
  for (const step of [1 / 144, 1 / 10, 1 / 4, 1 / 2]) expect(Math.abs(seconds(step) - seconds(1 / 60))).toBeLessThan(step + .1 * seconds(1 / 60));
});

test("parts glide to their places instead of snapping", () => {
  const steps = Array.from({ length: 100 }, (_, i) => settle((i + 1) / 100) - settle(i / 100));
  expect(settle(0)).toBe(0);
  expect(settle(1)).toBe(1);
  // Twice the average speed at most, both when leaving and when coming back.
  expect(Math.max(...steps)).toBeLessThan(.0215);
  expect(Math.max(steps[0], -steps[99])).toBeLessThan(.002);
  // It settles just past its place, never with a bounce.
  expect(Math.max(...steps.map((_, i) => settle(i / 100)))).toBeLessThan(1.03);
});

test("slow devices keep real time, and one late frame never makes a leap", () => {
  const play = (gaps: number[]) => {
    const pass = stepper();
    let now = 1000;
    pass(now);
    return gaps.map((gap) => pass(now += gap));
  };
  // Eight frames a second: two seconds of drawing must move things on by about two seconds.
  const slow = play(Array.from({ length: 16 }, () => 125));
  expect(slow.reduce((sum, step) => sum + step, 0)).toBeGreaterThan(1.7);
  // Two frames a second are slow frames too while something moves, not pauses.
  const pass = stepper();
  let [now, moved] = [1000, 0];
  pass(now);
  for (let i = 0; i < 10; i += 1) moved += pass(now += 500, true);
  expect(moved).toBeGreaterThan(3.5);
  // After a real pause, the first step is a small one.
  expect(pass(now += 5000)).toBeLessThan(.02);
  // Coming back from another tab in the middle of a movement never makes a leap either.
  expect(pass(now += 60_000, true)).toBeLessThanOrEqual(.05);
  for (let i = 0; i < 5; i += 1) pass(now += 16, true);
  expect(pass(now += 300, true)).toBeLessThan(.12);
  // A single hiccup on a fast screen counts as three frames at most.
  const hiccup = play([16, 16, 16, 16, 200, 16, 16]);
  expect(Math.max(...hiccup)).toBeLessThanOrEqual(0.05);
});
