// Launcher: `npm start` at the repo root shows a menu of the local tools and opens the one you pick in the browser.
//   npm start                 menu (type 1, 2 or 3, then Enter)
//   npm start -- hub          straight to one tool (hub | studio | tuner); also `npm run hub|studio|tuner`
//   --no-browser              start (or find) the server without opening a browser tab
// When the tool already runs, the browser is just opened again. Ctrl+C stops the server. No npm packages needed.
// Guide: docs/tools/launcher/launcher-guide.md

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const TOOLS = {
  hub: {
    name: "Asset Hub", desc: "xem toàn bộ nhân vật (đã có / còn thiếu) và VFX của lib-fx",
    port: 8766, probe: "/api/ping", cwd: ROOT, args: (port) => ["tools/asset_hub/server.py", "--port", port, "--no-browser"],
    needs: [],
  },
  studio: {
    name: "Rig & Pose Studio", desc: "dựng rig, tạo pose, khớp, dây chằng (Puppet Kit)",
    port: 8765, probe: "/api/state", cwd: ROOT, args: (port) => ["tools/studio/server.py", "--port", port, "--no-browser"],
    needs: ["numpy", "scipy", "PIL"],
  },
  tuner: {
    name: "Frame Tuner", desc: "tách khung từ clip, dọn, chọn khung, xuất sheet",
    port: 8767, probe: "/api/ping", cwd: path.join(ROOT, "tools", "frame_tuner"), args: (port) => ["serve.py", port],
    needs: ["numpy", "scipy", "PIL"], ffmpeg: true,
  },
};
const ORDER = ["hub", "studio", "tuner"];

function findPython() {
  const local = process.env.LOCALAPPDATA;
  const candidates = [];
  if (local) for (const v of ["313", "312", "311", "310"]) candidates.push(path.join(local, "Programs", "Python", `Python${v}`, "python.exe"));
  candidates.push("python", "python3", "py");
  for (const c of candidates) {
    if (c.includes(path.sep) && !existsSync(c)) continue;
    const r = spawnSync(c, ["-c", "import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)"], { stdio: "ignore", windowsHide: true });
    if (r.status === 0) return c;   // the Microsoft Store stub exits non-zero here
  }
  return null;
}

async function probe(port, p) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}${p}`, { signal: AbortSignal.timeout(800) });
    return r.status < 500;
  } catch { return false; }
}

const NO_BROWSER = process.argv.includes("--no-browser");

function openBrowser(url) {
  if (NO_BROWSER) return;
  const cmd = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  spawn(cmd[0], cmd[1], { stdio: "ignore", detached: true, windowsHide: true }).unref();
}

async function launch(key) {
  const t = TOOLS[key];
  const url = `http://127.0.0.1:${t.port}/`;
  if (await probe(t.port, t.probe)) {
    console.log(`[${t.name}] đang chạy rồi: mở lại ${url}`);
    openBrowser(url);
    return;
  }
  const py = findPython();
  if (!py) {
    console.error("Không tìm thấy Python 3.10+. Cài từ https://www.python.org/downloads/ và tick \"Add python.exe to PATH\".");
    process.exit(1);
  }
  if (t.needs.length) {
    const r = spawnSync(py, ["-c", `import ${t.needs.join(", ")}`], { stdio: "ignore" });
    if (r.status !== 0) {
      console.error(`[${t.name}] thiếu gói Python. Chạy:  "${py}" -m pip install numpy scipy pillow`);
      process.exit(1);
    }
  }
  if (t.ffmpeg && spawnSync(process.platform === "win32" ? "where" : "which", ["ffmpeg"], { stdio: "ignore" }).status !== 0) {
    console.warn(`[${t.name}] ffmpeg không có trên PATH: tách clip sẽ lỗi (winget install Gyan.FFmpeg). Tool vẫn mở.`);
  }
  console.log(`[${t.name}] ${url}   (Ctrl+C để dừng)`);
  const child = spawn(py, t.args(String(t.port)), {
    cwd: t.cwd, stdio: "inherit", env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" },
  });
  let opened = false;
  const started = Date.now();
  const wait = setInterval(async () => {
    if (opened) return;
    if (await probe(t.port, t.probe)) { opened = true; clearInterval(wait); openBrowser(url); }
    else if (Date.now() - started > 30000) { clearInterval(wait); console.warn(`[${t.name}] server chưa trả lời sau 30 s; mở tay ${url}`); }
  }, 400);
  child.on("exit", (code) => {
    clearInterval(wait);
    if (code) console.error(`[${t.name}] server dừng với mã ${code}. Cổng ${t.port} có đang bị chương trình khác dùng không?`);
    process.exit(code ?? 0);
  });
  process.on("SIGINT", () => child.kill("SIGINT"));
}

async function menu() {
  console.log("\n  fal-image-lab: chọn công cụ\n");
  ORDER.forEach((k, i) => console.log(`  ${i + 1}. ${TOOLS[k].name.padEnd(18)} ${TOOLS[k].desc}`));
  console.log("");
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((res) => rl.question("  Chọn 1-3 (Enter = 1): ", res));
  rl.close();
  const a = answer.trim().toLowerCase() || "1";
  const key = ORDER[+a - 1] || (TOOLS[a] ? a : null);
  if (!key) { console.error(`  Không hiểu "${answer}".`); process.exit(1); }
  return key;
}

const arg = (process.argv.slice(2).find((a) => !a.startsWith("--")) || "").toLowerCase();
if (arg && !TOOLS[arg]) { console.error(`Tool không có: ${arg}. Dùng: ${ORDER.join(" | ")}`); process.exit(1); }
launch(arg || (await menu()));
