import { spawn } from "node:child_process";
import puppeteer from "puppeteer-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 4173;

const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--port", String(PORT), "--strictPort"], { stdio: "pipe" });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error("preview timeout")), 20000);
  server.stdout.on("data", (d) => { if (String(d).includes("localhost")) { clearTimeout(to); res(); } });
  server.on("exit", () => rej(new Error("server exited")));
});

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
const problems = [];

function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await page.goto(`http://localhost:${PORT}/#/m/t12`, { waitUntil: "networkidle0" });
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 500));

const r1 = await page.evaluate(() => {
  const cs = (el) => getComputedStyle(el);
  const btn = document.querySelector(".dish-card");
  const bodyBg = cs(document.body).backgroundColor;
  const dir = document.documentElement.dir;
  const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
  const btnH = btn ? btn.getBoundingClientRect().height : 0;
  const fontsOk = matchMedia("(prefers-reduced-motion: no-preference)").matches === "boolean";
  return {
    dir, bodyBg, overflow, btnH, fontsOk,
    dishGridCols: getComputedStyle(document.querySelector(".dish-grid")).gridTemplateColumns,
  };
});
if (r1.dir !== "rtl") problems.push("RTL غير مفعل");
if (r1.overflow) problems.push("تمرير أفقي في واجهة الزبون (موبايل)");
if (r1.btnH < 130 || r1.btnH > 300) problems.push(`ارتفاع بطاقة الطبق غريب: ${r1.btnH}`);
console.log("mobile menu:", JSON.stringify(r1));

await page.click(".dish-card");
await new Promise((r) => setTimeout(r, 350));
await page.click(".dish-sheet-add");
await new Promise((r) => setTimeout(r, 300));
await page.click(".cart-cta");
await new Promise((r) => setTimeout(r, 300));
const cartBarPos = await page.evaluate(() => {
  const bar = document.querySelector(".cart-bar");
  const r = bar.getBoundingClientRect();
  return { bottomGap: window.innerHeight - r.bottom, present: !!bar };
});
if (cartBarPos.present && cartBarPos.bottomGap > 4) problems.push(`السلة العائمة ليست ملتصقة بالأسفل (فجوة ${cartBarPos.bottomGap}px)`);
console.log("cart bar:", JSON.stringify(cartBarPos));

// التباين
const checks = {
  "بحري/أبيض (زر أساسي)": contrast("#155B7A", "#FFFFFF"),
  "نحاس/أبيض (عنصر مميز)": contrast("#9C5B2C", "#FFFFFF"),
  "نعناع/أبيض (جاهز)": contrast("#1E7A55", "#FFFFFF"),
  "فلفل/أبيض (خطأ)": contrast("#BE3A25", "#FFFFFF"),
  "فحم/جبس (نص رئيسي)": contrast("#1C2E36", "#F6F1E6"),
  "نص ثانوي/جبس": contrast("#4D5D63", "#F6F1E6"),
};
for (const [k, v] of Object.entries(checks)) console.log(`contrast ${k}:`, v.toFixed(2), v >= 4.5 ? "OK" : "ضعيف!");

// KDS أحجام
await page.setViewport({ width: 1500, height: 940 });
await page.goto(`http://localhost:${PORT}/#/kds`, { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 400));
const kds = await page.evaluate(() => {
  const card = document.querySelector(".kds-card");
  const timer = document.querySelector(".kds-timer");
  const item = document.querySelector(".kds-item");
  const b = document.querySelector(".kds-btn-ready");
  const fs = (el) => el ? parseFloat(getComputedStyle(el).fontSize) : 0;
  return {
    twoZones: document.querySelectorAll(".kds-zone").length,
    cardFs: fs(card),
    timerFs: fs(timer),
    itemFs: fs(item),
    btnFs: fs(b),
    btnH: b ? b.getBoundingClientRect().height : 0,
    zonesDiff: (() => {
      const zh = document.querySelectorAll(".kds-zone-head");
      return zh.length === 2 ? [zh[0].style.background || getComputedStyle(zh[0]).backgroundImage.split(" ")[0], zh[1].style.background || getComputedStyle(zh[1]).backgroundImage.split(" ")[0]] : [];
    })(),
  };
});
console.log("KDS:", JSON.stringify(kds));
if (kds.twoZones < 2) problems.push("قسما KDS غير موجودين");
if (kds.timerFs < 28) problems.push(`مؤقت KDS صغير: ${kds.timerFs}px`);
if (kds.itemFs < 20) problems.push(`نص بطاقة KDS صغير: ${kds.itemFs}px`);
if (kds.btnH < 60) problems.push(`زر KDS صغير: ${kds.btnH}`);

// مدير: focus
await page.goto(`http://localhost:${PORT}/#/manager`, { waitUntil: "networkidle0" });
await page.click(".demo-chip:nth-child(3)");
await page.click('.btn-primary[type="submit"]');
await new Promise((r) => setTimeout(r, 500));
await page.keyboard.press("Tab");
const focus = await page.evaluate(() => {
  const el = document.activeElement;
  const s = getComputedStyle(el);
  return { tag: el.tagName, boxShadow: s.boxShadow.slice(0, 60) };
});
console.log("manager focus:", JSON.stringify(focus));
if (!focus.boxShadow.includes("3px")) problems.push("focus-visible غير واضح في المدير");

await browser.close();
server.kill();

if (problems.length) {
  console.error("PROBLEMS:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("VERIFY OK");
process.exit(0);