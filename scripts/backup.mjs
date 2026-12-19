import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

const destDir = path.join(root, "backup", stamp);
fs.mkdirSync(destDir, { recursive: true });

const dbSrc = path.join(root, "prisma", "dev.db");
if (fs.existsSync(dbSrc)) {
  fs.copyFileSync(dbSrc, path.join(destDir, "dev.db"));
  console.log(`Backed up database -> backup/${stamp}/dev.db`);
} else {
  console.log("No prisma/dev.db found (skipped).");
}

const uploadsSrc = path.join(root, "storage", "uploads");
if (fs.existsSync(uploadsSrc)) {
  const uploadsDest = path.join(destDir, "uploads");
  fs.cpSync(uploadsSrc, uploadsDest, { recursive: true });
  const count = fs.readdirSync(uploadsDest).length;
  console.log(`Backed up ${count} upload(s) -> backup/${stamp}/uploads/`);
} else {
  console.log("No storage/uploads directory found (skipped).");
}
