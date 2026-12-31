/**
 * Captures et mesures header/logo — vitrine locale uniquement.
 * Usage : node docs/phase-10-vitrine/capture-mesures.mjs avant|apres
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const phase = process.argv[2] === "apres" ? "apres" : "avant";
const root = dirname(fileURLToPath(import.meta.url));
const outDir = join(root, "captures", phase);
mkdirSync(outDir, { recursive: true });

const WIDTHS = [390, 430, 768, 1024, 1236, 1280, 1440, 1920];
const PAGES = [
  ["accueil", "/"],
  ["projets", "/nos-projets"],
  ["a-propos", "/a-propos"],
  ["devis", "/demande-de-devis"],
  ["devis-avant-achat", "/demande-de-devis?besoin=etude_avant_achat"],
  ["methode", "/notre-methode"],
  ["yvelines", "/maitre-oeuvre-yvelines"],
  ["contact", "/contact"],
  ["maitrise", "/maitrise-oeuvre"],
];

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9224;
const chrome = spawn(
  chromePath,
  [
    `--remote-debugging-port=${port}`,
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--user-data-dir=/tmp/bework-phase10-chrome-apres",
    "--hide-scrollbars",
  ],
  { stdio: "ignore" },
);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForChrome() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await sleep(250);
  }
  throw new Error("Chrome DevTools indisponible");
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout ${method}`));
      }, 20000);
      this.pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
    });
  }
}

async function connect() {
  const created = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" });
  const target = await created.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  const cdp = new Cdp(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  return { cdp, ws };
}

async function goto(cdp, url, width, height = 900) {
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 768,
  });
  await cdp.send("Page.navigate", { url });
  await sleep(1100);
}

async function measure(cdp) {
  const { result } = await cdp.send("Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => {
      const header = document.querySelector("header");
      const logo = document.querySelector("header img");
      const signature = document.querySelector("header p");
      const cta = [...document.querySelectorAll("header a")].find((a) => /Étudier|Projet/.test(a.textContent || ""));
      const h1 = document.querySelector("h1");
      const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
      const cs = (el) => el ? getComputedStyle(el) : null;
      const box = (el) => el ? el.getBoundingClientRect() : null;
      const hb = box(header);
      const lb = box(logo);
      const sb = box(signature);
      const cb = box(cta);
      const h1b = box(h1);
      const ctaStyle = cs(cta);
      return {
        viewport: { w: window.innerWidth, h: window.innerHeight },
        header: hb && { w: Math.round(hb.width), h: Math.round(hb.height * 100) / 100 },
        logo: lb && { w: Math.round(lb.width * 100) / 100, h: Math.round(lb.height * 100) / 100 },
        signature: signature && { text: signature.innerText.replace(/\\s+/g, " ").trim(), w: Math.round(sb.width), h: Math.round(sb.height) },
        cta: cta && { text: (cta.textContent || "").trim(), w: Math.round(cb.width), h: Math.round(cb.height), color: ctaStyle.color, bg: ctaStyle.backgroundColor },
        h1: h1 && { text: h1.innerText, size: cs(h1).fontSize, w: Math.round(h1b.width), h: Math.round(h1b.height) },
        overflowX: overflow,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    })()`,
  });
  return result.value;
}

async function screenshot(cdp, file) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png", fromSurface: true });
  writeFileSync(file, Buffer.from(data, "base64"));
}

async function interact(cdp) {
  await cdp.send("Runtime.evaluate", {
    expression: `document.querySelector("#avant-achat")?.scrollIntoView()`,
  });
  await sleep(400);
  await screenshot(cdp, join(outDir, "accueil-1280-avant-achat.png"));

  const calc = await cdp.send("Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => {
      const inputs = [...document.querySelectorAll(".vt-calc input")];
      if (inputs[1]) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
        setter.call(inputs[1], "86000");
        inputs[1].dispatchEvent(new Event("input", { bubbles: true }));
      }
      return document.querySelector(".vt-calc-total")?.textContent || "";
    })()`,
  });

  await cdp.send("Runtime.evaluate", {
    expression: `document.querySelector("#technologie")?.scrollIntoView()`,
  });
  await sleep(400);
  await screenshot(cdp, join(outDir, "accueil-1280-plateforme.png"));

  await cdp.send("Runtime.evaluate", {
    expression: `document.querySelector(".vt-doc")?.click()`,
  });
  await sleep(300);
  await screenshot(cdp, join(outDir, "accueil-1280-document.png"));
  await cdp.send("Runtime.evaluate", {
    expression: `document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`,
  });

  return { calcTotalAfter86000: calc.result.value };
}

async function main() {
  await waitForChrome();
  const { cdp, ws } = await connect();
  const measures = [];

  for (const width of WIDTHS) {
    await goto(cdp, "http://127.0.0.1:3000/", width);
    const m = await measure(cdp);
    measures.push({ page: "accueil", width, ...m });
    await screenshot(cdp, join(outDir, `accueil-${width}.png`));
    console.log(
      `mesure ${width}: header=${m.header?.h} logo=${m.logo?.h} cta=${m.cta?.color} overflow=${m.overflowX} sig=${m.signature?.text}`,
    );
  }

  for (const [name, path] of PAGES.slice(1)) {
    for (const width of [390, 1280]) {
      await goto(cdp, `http://127.0.0.1:3000${path}`, width);
      await screenshot(cdp, join(outDir, `${name}-${width}.png`));
    }
  }

  await goto(cdp, "http://127.0.0.1:3000/", 1280);
  const extras = await interact(cdp);
  writeFileSync(join(outDir, "mesures.json"), JSON.stringify({ measures, extras }, null, 2));
  ws.close();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    chrome.kill("SIGTERM");
  });
