import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { patchApiRouter, patchBackgroundJs, patchMainJs, patchServer } from "./patchers.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DEFAULT_TARGET = path.join(process.env.LOCALAPPDATA || "", "AntigravityCLIControl");
const EXT_CANDIDATES = ["extension/background.js", "extension/extension/background.js"];
const args = process.argv.slice(2);
const argVal = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : ""; };

async function resolveTarget() {
  const fromArg = argVal("--target");
  if (fromArg) return path.resolve(fromArg);
  if (args.includes("--yes")) return DEFAULT_TARGET;
  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    const ans = (await rl.question(`Thu muc cai dat [${DEFAULT_TARGET}]: `)).trim();
    return path.resolve(ans.replace(/^"|"$/g, "") || DEFAULT_TARGET);
  } finally { rl.close(); }
}

const CORE_PATCHES = [
  ["app/server.js", patchServer],
  ["app/core/apiRouter.js", patchApiRouter],
  ["app/public/main.js", patchMainJs]
];

const target = await resolveTarget();
for (const [rel] of CORE_PATCHES) {
  if (!fs.existsSync(path.join(target, rel))) {
    console.error(`Thieu tep loi bat buoc: ${path.join(target, rel)}`);
    process.exit(1);
  }
}

const extFound = EXT_CANDIDATES.filter((rel) => fs.existsSync(path.join(target, rel)));
const patches = [...CORE_PATCHES, ...extFound.map((rel) => [rel, patchBackgroundJs])];

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupDir = path.join(target, "Backup", "zalobot-install-" + stamp);
fs.mkdirSync(backupDir, { recursive: true });
for (const [rel] of patches) {
  const dst = path.join(backupDir, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(path.join(target, rel), dst);
}

const backDst = path.join(target, "app/features/zalobot");
const frontDst = path.join(target, "app/public/features/zalobot");
fs.mkdirSync(backDst, { recursive: true });
fs.mkdirSync(frontDst, { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, "features/zalobot"))) {
  fs.copyFileSync(path.join(ROOT, "features/zalobot", f), path.join(backDst, f));
}
const oldPs1 = path.join(backDst, "zaloCapture.ps1");
if (fs.existsSync(oldPs1)) fs.unlinkSync(oldPs1);
for (const f of fs.readdirSync(path.join(ROOT, "public/features/zalobot"))) {
  fs.copyFileSync(path.join(ROOT, "public/features/zalobot", f), path.join(frontDst, f));
}
for (const asset of ["Background.png", "iconzalobot.png", "ZalobotAI.png", "author-logo-dark.png"]) {
  const src = path.join(ROOT, "assets", asset);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(frontDst, asset));
}

for (const [rel, fn] of patches) {
  const fp = path.join(target, rel);
  fs.writeFileSync(fp, fn(fs.readFileSync(fp, "utf8")), "utf8");
}

const dataFile = path.join(target, "app/data/zalobot.json");
console.log(`Cai dat Zalo Bot thanh cong vao: ${target}`);
console.log(extFound.length ? `Da gan moc noi Extension: ${extFound.join(", ")}` : "Canh bao: Khong thay background.js cua Extension (da bo qua moc Extension, van cai xong Backend + Frontend).");
console.log(`Sao luu tai: ${backupDir}`);
console.log(fs.existsSync(dataFile) ? "Da giu nguyen app/data/zalobot.json hien co." : "Chua co cau hinh app/data/zalobot.json (thiet lap tren giao dien).");
console.log("Luu y: Khoi dong lai Antigravity CLI Control va bam Reload Extension trong opera://extensions (hoac chrome://extensions).");
