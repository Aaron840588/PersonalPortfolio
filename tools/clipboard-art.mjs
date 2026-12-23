/**
 * Draws the clipboard's three pages into one image.
 *
 *   node tools/clipboard-art.mjs OBJECTS_DIR
 *
 * The boxes match PAGES in tools/objects.py; all of the content is made up.
 */
import path from "node:path";
import { chromium } from "@playwright/test";

const dir = path.resolve(process.argv[2] ?? "../objects");
const step = (x, y, label, kind = "") => `<div class="step ${kind}" style="left:${x}px;top:${y}px">${label}</div>`;
const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}body{width:1024px;height:1264px;background:#e6eaf4;position:relative;color:#1a2440;font:600 27px "Hanken Grotesk",system-ui,sans-serif}
.page{position:absolute;width:480px;height:624px;background:linear-gradient(#f3f5fb,#e2e7f3)}.page>*{position:absolute}
h1{left:36px;top:38px;font-size:43px;letter-spacing:-.03em}.sub{left:36px;top:98px;font-size:21px;color:#66728f}
.box{left:38px;width:64px;height:64px;border:5px solid #8b97b5;border-radius:14px}.item{left:128px;font-size:32px}.note{left:128px;width:230px;height:9px;border-radius:5px;background:#bcc5da}
.step{width:178px;height:74px;border:5px solid #35466f;border-radius:16px;display:grid;place-items:center;font-size:27px;background:#fff}.step.now{background:#f7a64a;border-color:#f7a64a;color:#241204}.step.round{border-radius:40px}
td{padding:0 0 0 14px;height:56px;border-top:3px solid #c8d0e2;font-size:25px}table{left:36px;top:144px;width:408px;border-collapse:collapse}.ok{color:#1d7a55}.fix{color:#c2600c}
</style>
<div class="page" style="left:0;top:0"><h1>Release checklist</h1><p class="sub">Operations dashboard</p>
${["Requirements", "Workflow map", "Test cases", "User sign-off"].map((t, i) => { const y = 199 + 108.3 * i; return `<div class="box" style="top:${y - 32}px"></div><p class="item" style="top:${y - 34}px">${t}</p><div class="note" style="top:${y + 18}px;width:${[250, 210, 270, 180][i]}px"></div>`; }).join("")}</div>
<div class="page" style="left:512px;top:0"><h1>Workflow map</h1><p class="sub">From request to release</p>
<svg style="left:0;top:0" width="480" height="624" fill="none" stroke="#35466f" stroke-width="5"><path d="M130 236V280M218 317H262M351 354V398M262 435H218M130 472V500"/><path d="M130 398C60 380 60 340 60 317" stroke="#f08a2c" stroke-dasharray="12 9"/></svg>
${step(41, 162, "Request", "round")}${step(41, 280, "Review")}${step(262, 280, "Approve")}${step(262, 398, "Build", "now")}${step(41, 398, "Test")}${step(41, 500, "Release", "round")}</div>
<div class="page" style="left:0;top:640px"><h1>Test log</h1><p class="sub">Sample run</p><table>${[["Create order", "Pass"], ["Edit stock", "Pass"], ["Print invoice", "Fix"], ["Export report", "Pass"], ["Reset demo", "Pass"], ["Phone layout", "Pass"], ["Keyboard use", "Pass"]].map(([a, b]) => `<tr><td>${a}<td class="${b === "Fix" ? "fix" : "ok"}">${b}`).join("")}</table></div>`;

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1024, height: 1264 } });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(dir, "clipboard-art.png") });
await browser.close();
console.log("clipboard-art.png");
