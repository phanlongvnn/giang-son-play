import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'www');

const rootFiles = ['index.html', 'game60.js', 'game60-data.js', 'toc-gop.js'];
const rootDirs = ['combat60', 'intro', 'pc'];
const skipRel = new Set([
  'intro/assets/minh-uoc-40-v3.mp4',
  'pc/son-ha/v6b/gs-visit.js'
]);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

let fileCount = 0;
let totalBytes = 0;

function copyFile(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  fileCount++;
  totalBytes += fs.statSync(dst).size;
}

function copyDir(relDir) {
  const srcDir = path.join(root, relDir);
  if (!fs.existsSync(srcDir)) return;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const rel = relDir + '/' + entry.name;
    if (skipRel.has(rel)) continue;
    const src = path.join(root, rel);
    const dst = path.join(out, rel);
    if (entry.isDirectory()) copyDir(rel);
    else copyFile(src, dst);
  }
}

for (const file of rootFiles) {
  const src = path.join(root, file);
  if (!fs.existsSync(src)) throw Error('Missing required root file: ' + file);
  copyFile(src, path.join(out, file));
}

for (const dir of rootDirs) {
  copyDir(dir);
}

// Provide empty no-op gs-visit.js so offline APK never makes external analytics calls or 404s.
const visitStub = path.join(out, 'pc/son-ha/v6b/gs-visit.js');
fs.writeFileSync(visitStub, '// Offline Android APK build: analytics disabled.\n');
fileCount++;

console.log(
  `Prepared Android www/ bundle: ${fileCount} files, ${(totalBytes / 1048576).toFixed(2)} MB`
);
