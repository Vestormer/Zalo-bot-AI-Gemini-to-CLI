import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

const DEFAULT_TARGET = path.join(process.env.LOCALAPPDATA || "", "AntigravityCLIControl");
const HOOK_RE = /^[ \t]*\/\/ \[ZALOBOT-HOOK:START\][\s\S]*?\/\/ \[ZALOBOT-HOOK:END\][ \t]*\r?\n?/gm;
const FILES = [
  "app/server.js",
  "app/core/apiRouter.js",
  "app/public/main.js",
  "extension/background.js",
  "extension/extension/background.js"
];
const args = process.argv.slice(2);
const argVal = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : ""; };

async function run() {
  let target = argVal("--target") ? path.resolve(argVal("--target")) : "";
  let delData = args.includes("--delete-data") ? true : (args.includes("--keep-data") ? false : null);
  if (!target || delData === null) {
    const rl = readline.createInterface({ input: stdin, output: stdout });
    try {
      if (!target) {
        const ans = (await rl.question(`Thu muc can go [${DEFAULT_TARGET}]: `)).trim();
        target = path.resolve(ans.replace(/^"|"$/g, "") || DEFAULT_TARGET);
      }
      if (delData === null && fs.existsSync(path.join(target, "app/data/zalobot.json"))) {
        const ans = (await rl.question("Xoa luon cau hinh app/data/zalobot.json? (y/N): ")).trim().toLowerCase();
        delData = ans === "y" || ans === "yes";
      }
    } finally { rl.close(); }
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.join(target, "Backup", "zalobot-uninstall-" + stamp);
  fs.mkdirSync(backupDir, { recursive: true });
  for (const rel of FILES) {
    const fp = path.join(target, rel);
    if (!fs.existsSync(fp)) continue;
    const dst = path.join(backupDir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(fp, dst);
    const raw = fs.readFileSync(fp, "utf8");
    const cleaned = raw.replace(HOOK_RE, "");
    if (cleaned !== raw) fs.writeFileSync(fp, cleaned, "utf8");
  }

  for (const dir of ["app/features/zalobot", "app/public/features/zalobot"]) {
    const dp = path.join(target, dir);
    if (fs.existsSync(dp)) fs.rmSync(dp, { recursive: true, force: true });
  }
  const dataFile = path.join(target, "app/data/zalobot.json");
  if (delData && fs.existsSync(dataFile)) fs.unlinkSync(dataFile);

  console.log(`Da go sach Zalo Bot khoi: ${target}`);
  console.log(`Sao luu tai: ${backupDir}`);
  console.log(fs.existsSync(dataFile) ? "Da giu lai app/data/zalobot.json." : "Khong con tep app/data/zalobot.json.");
}

run().catch((err) => { console.error(err?.message || err); process.exit(1); });
