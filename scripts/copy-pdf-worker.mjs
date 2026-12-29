import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const srcWorker = path.join(rootDir, "node_modules", "pdfjs-dist", "build", "pdf.worker.min.mjs");
const publicDir = path.join(rootDir, "public");
const destWorker = path.join(publicDir, "pdf.worker.min.mjs");

if (!fs.existsSync(srcWorker)) {
  console.error(`[prepare-assets] Missing pdf.worker.min.mjs at ${srcWorker}`);
  process.exit(1);
}

fs.mkdirSync(publicDir, { recursive: true });

const srcStat = fs.statSync(srcWorker);
const needsCopy =
  !fs.existsSync(destWorker) || fs.statSync(destWorker).size !== srcStat.size;

if (needsCopy) {
  fs.copyFileSync(srcWorker, destWorker);
  console.log(
    `[prepare-assets] Copied pdf.worker.min.mjs (${(srcStat.size / 1024).toFixed(1)} KB) -> public/pdf.worker.min.mjs`
  );
} else {
  console.log("[prepare-assets] public/pdf.worker.min.mjs is already up to date.");
}
