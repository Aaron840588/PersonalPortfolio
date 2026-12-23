/**
 * Packs the laptop's screen, key letters and Blender surfaces into one image.
 *
 *   node tools/laptop-art.mjs OBJECTS_DIR
 *
 * Reads keys.json, deck.png and board.png from tools/laptop.py --art and writes
 * laptop-art.png beside them. The boxes match ATLAS in tools/laptop.py.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const dir = path.resolve(process.argv[2] ?? "../objects");
const { box: [left, front, width, depth], keys } = JSON.parse(await readFile(path.join(dir, "keys.json"), "utf8"));
const image = async (name) => `data:image/png;base64,${(await readFile(path.join(dir, name))).toString("base64")}`;

const scale = 1280 / width;
const letters = keys.map(([label, x, y, w, d]) => {
  const px = (x - left) * scale;
  const py = (depth - (y - front)) * scale;
  const accent = label === "return";
  const word = label.length > 1 && !/^F\d/.test(label);
  const size = word || /^F\d/.test(label) ? 19 : 32;
  const back = accent ? `<rect x="${px - (w * scale) / 2 - 3}" y="${py - (d * scale) / 2 - 3}" width="${w * scale + 6}" height="${d * scale + 6}" fill="#f0923a"/>` : "";
  const shown = label === "cmd" ? "⌘" : label;
  return `${back}<text x="${px}" y="${py}" font-size="${shown === "⌘" ? 28 : size}" fill="${accent ? "#241204" : "#ffd9ab"}">${shown.replace("&", "&amp;").replace("<", "&lt;")}</text>`;
}).join("");

const chip = (label, kind, i) => `<div class="chip ${kind}" style="left:1700px;top:${556 + i * 86}px">${label}</div>`;
const heights = [150, 190, 130, 220, 180, 270];
const line = heights.map((h, i) => `${56 + 84 * i} ${492 - h - 24}`).join(" ");

const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}body{width:2048px;height:2048px;background:#000;color:#eef2fb;position:relative;font:600 26px "Hanken Grotesk",system-ui,sans-serif}
body>*{position:absolute}.screen{left:0;top:0;width:1280px;height:800px;background:radial-gradient(900px 700px at 78% 0,#17264a,#0a1122 70%)}
.screen>*{position:absolute}.side{left:0;top:0;width:190px;height:800px;background:#0c1428;border-right:2px solid #1c2947}
.logo{left:28px;top:36px;width:54px;height:54px;border-radius:15px;background:linear-gradient(140deg,#ffc27a,#f0892f);display:flex;gap:5px;align-items:end;justify-content:center;padding-bottom:14px}.logo b{width:7px;border-radius:2px;background:#241204}
.side i{position:absolute;left:28px;height:13px;border-radius:7px;background:#2c3a60}.side i.on{background:#ffb35c}
h1{left:228px;top:36px;font-size:46px;letter-spacing:-.035em}.live{left:1108px;top:46px;font-size:22px;color:#9fb0d6;display:flex;gap:12px;align-items:center}.live b{width:13px;height:13px;border-radius:50%;background:#58d6a0}
.link{height:4px;top:150px;width:53px;background:#ffb35c}.link.next{background:#34446e}
.ghost{border-radius:20px;background:#0b1326;border:2px solid #16213d}
.chip{width:214px;height:78px;border-radius:18px;display:grid;place-items:center;font-size:29px;background:#16223f;border:3px solid #34446e}
.chip.done{border-color:#ffb35c;color:#ffd9a6;background:#1f2338}.chip.now{background:linear-gradient(140deg,#ffc27a,#f29a43);color:#1d1005;border-color:#ffcf96}
.card{background:linear-gradient(160deg,#1a294b,#111c36);border:2px solid #2c3d69;border-radius:20px}h2{position:absolute;left:28px;top:24px;font-size:28px;color:#c9d4ee}
.sum{position:absolute;right:28px;top:20px;font-size:32px;color:#ffc27a}
.task{position:absolute;left:28px;display:flex;gap:18px;align-items:center;font-size:29px}.task em{width:34px;height:34px;border-radius:10px;background:#ffb35c;display:grid;place-items:center}.task em.o{background:none;border:3px solid #5a6b98}
text{font-family:"Hanken Grotesk",system-ui,sans-serif;font-weight:600;text-anchor:middle;dominant-baseline:central}
</style>
<div class="screen"><div class="side"><div class="logo" style="position:absolute"><b style="height:14px"></b><b style="height:26px"></b><b style="height:20px"></b></div>${[112, 88, 124, 76, 104].map((w, i) => `<i class="${i ? "" : "on"}" style="top:${134 + i * 40}px;width:${w}px"></i>`).join("")}</div>
<h1>Operations dashboard</h1><div class="live"><b></b>On track</div>
${[0, 1, 2].map((i) => `<div class="link ${i === 2 ? "next" : ""}" style="left:${442 + i * 266.7}px"></div>`).join("")}
${[0, 1, 2, 3].map((i) => `<div class="ghost" style="left:${228 + i * 266.7}px;top:113px;width:214px;height:78px"></div>`).join("")}
<div class="ghost" style="left:228px;top:217px;width:585px;height:549px"></div><div class="ghost" style="left:839px;top:217px;width:403px;height:549px"></div></div>
<div class="card" style="left:1288px;top:0;width:585px;height:549px"><h2>Orders this week</h2><span class="sum">+18%</span>
<svg style="position:absolute;left:-2px;top:-2px" width="585" height="549">${[0, 1, 2, 3].map((i) => `<path d="M28 ${492 - i * 95}H557" stroke="#2a3a63" stroke-width="2"/>`).join("")}
${heights.map((h, i) => `<rect x="${28 + 84 * i}" y="${492 - h}" width="56" height="${h}" rx="10" fill="#1b2950"/><text x="${56 + 84 * i}" y="520" font-size="20" fill="#93a4cb">${"MTWTFS"[i]}</text>`).join("")}
<polyline points="${line}" fill="none" stroke="#ffb35c" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/></svg></div>
<div class="card" style="left:1288px;top:556px;width:403px;height:549px"><h2>Open tasks</h2>${["Map workflow", "Write specs", "Build tool", "Run UAT"].map((t, i) => `<p class="task" style="top:${108 + i * 74}px"><em class="${i === 3 ? "o" : ""}">${i === 3 ? "" : '<svg width="20" height="16"><path d="M2 8l5 5L18 2" stroke="#241204" stroke-width="4" fill="none"/></svg>'}</em>${t}</p>`).join("")}
<div style="position:absolute;left:28px;right:28px;top:432px;height:14px;border-radius:7px;background:#2a3a63"><div style="width:75%;height:100%;border-radius:7px;background:#ffb35c"></div></div><p style="position:absolute;left:28px;top:464px;color:#93a4cb;font-size:24px">3 of 4 done</p></div>
${[["Request", "done"], ["Review", "done"], ["Build", "now"], ["Test", ""]].map(([t, k], i) => chip(t, k, i)).join("")}
<div style="left:0;top:1830px;width:56px;height:200px;background:linear-gradient(#5674cf,#324a90)"></div><div style="left:70px;top:1830px;width:56px;height:200px;background:linear-gradient(#b5d0ff,#6f9ff5)"></div>
<svg style="left:0;top:808px" width="1280" height="530">${letters}</svg>
<img src="${await image("board.png")}" style="left:0;top:1346px;width:1280px;height:465px">
<img src="${await image("deck.png")}" style="left:1288px;top:1112px;width:752px;height:930px">`;

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 2048, height: 2048 } });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(dir, "laptop-art.png") });
await browser.close();
console.log("laptop-art.png");
