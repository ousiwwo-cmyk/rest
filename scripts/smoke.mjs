import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import puppeteer from "puppeteer-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 4173;
const OUT = "C:\\Users\\oussa\\AppData\\Local\\Temp\\opencode\\shots";
mkdirSync(OUT, { recursive: true });

const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--port", String(PORT), "--strictPort"], { stdio: "pipe" });

await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error("preview timeout")), 20000);
  server.stdout.on("data", (d) => {
    if (String(d).includes("localhost")) { clearTimeout(to); res(); }
  });
  server.stderr.on("data", (d) => process.stderr.write(String(d)));
  server.on("exit", () => rej(new Error("server exited")));
});

const errors = [];
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu", "--window-size=1400,900"],
});

async function page(url, vp, name, actions) {
  const p = await browser.newPage();
  const errs = [];
  p.on("console", (m) => { if (m.type() === "error") { errs.push(`[${name}] console: ${m.text()}`); console.log(`[${name}] console error:`, m.text().slice(0, 400)); } });
  p.on("pageerror", (e) => { errs.push(`[${name}] pageerror: ${e.message}`); console.log(`[${name}] PAGE ERROR:`, e.stack ? e.stack.split("\n").slice(0, 4).join(" | ") : e.message); });
  await p.setViewport(vp);
  await p.goto(`http://localhost:${PORT}/#${url}`, { waitUntil: "networkidle0", timeout: 20000 });
  await new Promise((r) => setTimeout(r, 600));
  if (actions) await actions(p);
  await new Promise((r) => setTimeout(r, 400));
  await p.screenshot({ path: `${OUT}\\${name}.png`, fullPage: true });
  await p.close();
  return errs;
}

// الزبون
await page("/m/t12", { width: 390, height: 844, isMobile: true }, "01-customer-menu", async (p) => {
  const cards = await p.$$(".dish-card");
  if (cards.length < 5) throw new Error("dish cards missing");
  await cards[0].click();
  await new Promise((r) => setTimeout(r, 400));
  const sheet = await p.$(".sheet");
  if (!sheet) throw new Error("dish sheet missing");
  await p.click(".dish-sheet-add");
  await new Promise((r) => setTimeout(r, 300));
  await p.click(".cart-cta");
  await new Promise((r) => setTimeout(r, 400));
  const cartItemsN = await p.$$eval(".cart-item", (els) => els.length);
  if (cartItemsN === 0) throw new Error("cart empty in cart view");
  await p.click(".cart-view .btn-primary");
  await new Promise((r) => setTimeout(r, 500));
  const done = await p.$(".done-wrap");
  if (!done) throw new Error("confirmation missing");
});
await page("/m/t12", { width: 390, height: 844, isMobile: true }, "02-customer-orders", async (p) => {
  await p.click(".cust-orders-btn");
  await new Promise((r) => setTimeout(r, 400));
  if (!(await p.$(".oh-order"))) throw new Error("order history missing");
});

// KDS
await page("/kds", { width: 1500, height: 940 }, "03-kds", async (p) => {
  const cards = await p.$$(".kds-card");
  if (cards.length < 3) throw new Error("kds cards missing");
  const readyBtns = await p.$$(".kds-btn-ready");
  if (readyBtns.length) { await readyBtns[0].click(); await new Promise((r) => setTimeout(r, 300)); }
});

// النادل
await page("/waiter", { width: 1280, height: 860 }, "04-waiter-login", async (p) => {
  await p.click(".demo-chip");
  await p.click('.btn-primary[type="submit"]');
  await new Promise((r) => setTimeout(r, 600));
  if (!(await p.$(".waiter-body"))) throw new Error("waiter home missing");
  const active = await p.$$(".tbl-card");
  await active[0].click();
  await new Promise((r) => setTimeout(r, 400));
  if (!(await p.$(".tab-det"))) throw new Error("table detail missing");
});

// الكاشير
await page("/cashier", { width: 1360, height: 900 }, "05-cashier-pos", async (p) => {
  await p.click(".demo-chip:nth-child(2)");
  await p.click('.btn-primary[type="submit"]');
  await new Promise((r) => setTimeout(r, 500));
  const tiles = await p.$$(".pos-tile");
  await tiles[1].click();
  await tiles[2].click();
  await new Promise((r) => setTimeout(r, 200));
  await p.click(".pos-total .btn-primary");
  await new Promise((r) => setTimeout(r, 400));
  if (!(await p.$(".receipt"))) throw new Error("receipt missing");
  await p.click(".receipt + * .btn-success, .receipt .btn-success");
  await new Promise((r) => setTimeout(r, 300));
  await p.$$eval(".cashier-tabs button", (bs) => bs[1].click());
  await new Promise((r) => setTimeout(r, 400));
  if (!(await p.$(".cs-tbl"))) throw new Error("cashier tables screen missing");
  await p.click(".cs-tbl");
  await new Promise((r) => setTimeout(r, 300));
  if (!(await p.$(".modal .btn-success"))) throw new Error("settle modal missing");
});

// المدير
await page("/manager", { width: 1400, height: 920 }, "06-manager-dash", async (p) => {
  await p.click(".demo-chip:nth-child(3)");
  await p.click('.btn-primary[type="submit"]');
  await new Promise((r) => setTimeout(r, 500));
  if (!(await p.$(".metric-grid"))) throw new Error("dashboard missing");
  const links = await p.$$(".mng-nav a");
  for (let i = 1; i <= 4; i++) {
    await links[i].click();
    await new Promise((r) => setTimeout(r, 350));
  }
});
await page("/manager", { width: 1400, height: 920 }, "07-manager-tables-qr", async (p) => {
  await p.click(".demo-chip:nth-child(3)");
  await p.click('.btn-primary[type="submit"]');
  await new Promise((r) => setTimeout(r, 500));
  await p.$$eval(".mng-nav a", (as) => as[1].click());
  await new Promise((r) => setTimeout(r, 400));
  const btns = await p.$$(".mng-tbl .btn-soft");
  await btns[0].click();
  await new Promise((r) => setTimeout(r, 400));
  if (!(await p.$(".qr-frame"))) throw new Error("QR frame missing");
});

await browser.close();
server.kill();

if (errors.length) {
  console.error("CONSOLE/PAGE ERRORS:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("SMOKE OK — screenshots in " + OUT);
process.exit(0);