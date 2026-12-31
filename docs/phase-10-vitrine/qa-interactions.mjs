import { spawn } from "node:child_process";

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9225;
const chrome = spawn(
  chromePath,
  [
    `--remote-debugging-port=${port}`,
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--user-data-dir=/tmp/bework-phase10-qa",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitChrome() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return;
    } catch {}
    await sleep(200);
  }
  throw new Error("chrome unavailable");
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
        this.errors.push(msg.params.args?.map((a) => a.value || a.description).join(" "));
      }
      if (msg.method === "Runtime.exceptionThrown") {
        this.errors.push(msg.params.exceptionDetails?.text || "exception");
      }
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
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async eval(expression) {
    const { result } = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    return result.value;
  }
}

async function main() {
  await waitChrome();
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
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.send("Page.navigate", { url: "http://127.0.0.1:3000/" });
  await sleep(1500);

  const report = {};
  report.consoleErrors = [];

  report.cta = await cdp.eval(`(() => {
    const a = [...document.querySelectorAll("header a")].find((el) => (el.textContent || "").includes("Étudier mon projet"));
    const s = a ? getComputedStyle(a) : null;
    return a && { color: s.color, bg: s.backgroundColor, text: a.textContent.trim() };
  })()`);

  report.footerCta = await cdp.eval(`(() => {
    const a = [...document.querySelectorAll("footer a")].find((el) => (el.textContent || "").includes("Étudier mon projet"));
    const s = a ? getComputedStyle(a) : null;
    return a && { color: s.color, bg: s.backgroundColor };
  })()`);

  report.baBefore = await cdp.eval(`document.querySelector(".vt-ba-handle")?.getAttribute("aria-valuenow")`);
  await cdp.eval(`document.querySelector(".vt-ba-handle")?.focus()`);
  await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", windowsVirtualKeyCode: 39 });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", windowsVirtualKeyCode: 39 });
  await sleep(100);
  report.baAfterKey = await cdp.eval(`document.querySelector(".vt-ba-handle")?.getAttribute("aria-valuenow")`);

  const box = await cdp.eval(`(() => {
    const el = document.querySelector(".vt-ba");
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width * 0.2, y: r.top + r.height / 2 };
  })()`);
  if (box) {
    await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.x + 80, y: box.y, button: "left" });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x + 80, y: box.y, button: "left", clickCount: 1 });
    await sleep(100);
  }
  report.baAfterDrag = await cdp.eval(`document.querySelector(".vt-ba-handle")?.getAttribute("aria-valuenow")`);

  report.calcDefault = await cdp.eval(`document.querySelector(".vt-calc-total")?.textContent`);
  await cdp.eval(`(() => {
    const input = document.querySelectorAll(".vt-calc input")[1];
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(input, "86000");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await sleep(100);
  report.calc86000 = await cdp.eval(`document.querySelector(".vt-calc-total")?.textContent`);
  await cdp.eval(`[...document.querySelectorAll("button")].find((b) => (b.textContent || "").includes("Réinitialiser"))?.click()`);
  await sleep(100);
  report.calcReset = await cdp.eval(`document.querySelector(".vt-calc-total")?.textContent`);

  await cdp.eval(`document.querySelector(".vt-doc")?.click()`);
  await sleep(150);
  report.modalOpen = await cdp.eval(`Boolean(document.querySelector(".vt-modal"))`);
  await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", windowsVirtualKeyCode: 27 });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(150);
  report.modalClosedEsc = await cdp.eval(`!document.querySelector(".vt-modal")`);

  await cdp.eval(`[...document.querySelectorAll(".vt-demo-tabs button")].find((b) => b.textContent === "Dépenses")?.click()`);
  await sleep(100);
  report.depenses = await cdp.eval(`document.querySelector(".vt-screen")?.innerText.includes("69") || document.querySelector(".vt-screen")?.innerText`);

  await cdp.send("Page.navigate", { url: "http://127.0.0.1:3000/demande-de-devis?besoin=etude_avant_achat" });
  await sleep(1200);
  report.needAvantAchat = await cdp.eval(`document.body.innerText.includes("Étude d’un bien avant achat")`);
  report.honeypot = await cdp.eval(`(() => {
    const hp = document.querySelector(".vt-hp");
    if (!hp) return null;
    const s = getComputedStyle(hp);
    const input = hp.querySelector("input");
    return { left: s.left, width: s.width, tabIndex: input?.tabIndex, ariaHidden: hp.getAttribute("aria-hidden") };
  })()`);

  await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 }).catch(() => null);
  report.consoleErrors = cdp.errors;
  console.log(JSON.stringify(report, null, 2));
  ws.close();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => chrome.kill("SIGTERM"));
