// Capture screenshots of the translated app for README
const fs = require("fs");
const PORT = process.argv[2] || "57442";
const IMG = "E:/sourcecode/AI/插件/antigravity-zh-cn/docs/images";

async function main() {
  fs.mkdirSync(IMG, { recursive: true });
  const targets = await fetch(`http://127.0.0.1:${PORT}/json/list`).then(r => r.json());
  const page = targets.find(t => t.type === "page" && t.url.startsWith("https://127.0.0.1"));
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (method, params = {}) => new Promise((res, rej) => {
    const mid = ++id; pending.set(mid, { res, rej });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? p.rej(new Error(JSON.stringify(msg.error))) : p.res(msg.result);
    }
  };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  await send("Page.enable"); await send("Runtime.enable");
  const evalJs = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result?.value;
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // ensure at main state (close any open panel via Escape)
  await evalJs(`document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))`);
  await sleep(800);

  // Shot 1: main window
  let shot = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(IMG + "/antigravity-desktop-zh-cn-home.png", Buffer.from(shot.data, "base64"));
  console.log("home screenshot saved");

  // open settings
  const clicked = await evalJs(`(()=>{const b=document.querySelector("[data-testid=settings-button]");if(b){b.click();return "ok";}return "no-btn";})()`);
  console.log("settings click:", clicked);
  await sleep(3500);

  // Shot 2: settings
  shot = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(IMG + "/antigravity-desktop-zh-cn-settings.png", Buffer.from(shot.data, "base64"));
  console.log("settings screenshot saved");

  ws.close(); process.exit(0);
}
main().catch(e => { console.error("ERR", e.message); process.exit(1); });
