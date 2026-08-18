import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import puppeteer from "puppeteer-core";

const ROOT = join(process.cwd(), "mobile", "dist");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".ttf": "font/ttf", ".ico": "image/x-icon" };

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const p = normalize(join(ROOT, url.pathname === "/" ? "index.html" : url.pathname));
    if (!p.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    const body = await readFile(p);
    res.writeHead(200, { "content-type": MIME[extname(p)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(8123, r));

const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: "new",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
const errs = [];
const logs = [];
page.on("console", (m) => {
  if (m.type() === "error") errs.push("console: " + m.text().slice(0, 300));
  else logs.push(m.text().slice(0, 200));
});
page.on("pageerror", (e) => errs.push("pageerror: " + (e.stack || e.message).split("\n").slice(0, 5).join(" | ")));

try {
  await page.goto("http://localhost:8123", { waitUntil: "networkidle0" });
  await page.waitForFunction(() => document.body.innerText.includes("دخول تجريبي"), { timeout: 20000 });
  console.log("login screen: OK");

  const rect = await page.evaluate(() => {
    const all = [...document.querySelectorAll("div")];
    const leaf = all.find((e) => e.textContent === "أمير ب." || (e.textContent && e.textContent.trim().startsWith("أمير ب.") && e.textContent.trim().length < 20));
    if (!leaf) return null;
    const r = leaf.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  console.log("chip rect:", JSON.stringify(rect));
  if (rect) {
    await page.mouse.click(rect.x, rect.y);
  }

  await new Promise((r) => setTimeout(r, 1500));
  const after = await page.evaluate(() => document.body.innerText.slice(0, 200));
  console.log("after click:", JSON.stringify(after));

  const homeOk = await page.evaluate(() => document.body.innerText.includes("طاولات قيد الخدمة"));
  console.log("waiter home:", homeOk ? "OK" : "MISSING");
  if (logs.length) console.log("app console:\n" + logs.join("\n"));
  await page.screenshot({ path: "C:\\Users\\oussa\\AppData\\Local\\Temp\\opencode\\shots\\rn-waiter-home.png", fullPage: true });

  const cardRect = await page.evaluate(() => {
    const all = [...document.querySelectorAll("div")];
    const pill = all.find((e) => e.textContent && e.textContent.includes("طلب جديد") && e.textContent.trim().length < 20);
    if (!pill) return null;
    let n = pill;
    while (n && n.parentElement && getComputedStyle(n).borderRadius === "0px") n = n.parentElement;
    const r = n.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  console.log("card rect:", JSON.stringify(cardRect));
  if (cardRect) await page.mouse.click(cardRect.x, cardRect.y);
  await new Promise((r) => setTimeout(r, 1000));
  const detailOk = await page.evaluate(() => document.body.innerText.includes("العودة للطاولات"));
  console.log("table detail:", detailOk ? "OK" : "MISSING");
  await page.screenshot({ path: "C:\\Users\\oussa\\AppData\\Local\\Temp\\opencode\\shots\\rn-waiter-detail.png", fullPage: true });

  const clickText = async (txt) => {
    const rect = await page.evaluate((t) => {
      const leaf = [...document.querySelectorAll("div")].find((e) => e.textContent && e.textContent.trim().startsWith(t));
      if (!leaf) return null;
      const r = leaf.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, txt);
    if (!rect) return false;
    await page.mouse.click(rect.x, rect.y);
    await new Promise((r) => setTimeout(r, 700));
    return true;
  };

  const checkoutBtn = await clickText("تجهيز الفاتورة وإغلاق الجلسة");
  const checkoutShown = checkoutBtn && (await page.evaluate(() => document.body.innerText.includes("تأكيد الدفع نقداً")));
  console.log("checkout modal:", checkoutShown ? "OK" : "MISSING");

  await clickText("تأكيد الدفع نقداً");
  const paidOk = await page.evaluate(() => document.body.innerText.includes("تم تسديد الجلسة"));
  console.log("success view:", paidOk ? "OK" : "MISSING");
  await page.screenshot({ path: "C:\\Users\\oussa\\AppData\\Local\\Temp\\opencode\\shots\\rn-waiter-paid.png", fullPage: true });

  if (errs.length) console.log("CONSOLE/PAGE ERRORS:\n" + errs.join("\n"));
  const ok = homeOk && detailOk;
  console.log(ok ? "RN-WAITER WEB CHECK OK" : "RN-WAITER WEB CHECK FAILED");
  process.exit(ok ? 0 : 1);
} catch (e) {
  if (errs.length) console.log("CONSOLE/PAGE ERRORS:\n" + errs.join("\n"));
  console.log("FAILED:", e.message);
  await page.screenshot({ path: "C:\\Users\\oussa\\AppData\\Local\\Temp\\opencode\\shots\\rn-waiter-fail.png", fullPage: true }).catch(() => {});
  process.exit(1);
} finally {
  await browser.close();
  server.close();
}