import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const MAX_LINES = 300;
const ROOT_DIR = process.cwd();
const SCAN_DIRS = ['src', 'scripts'];
const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.scss', '.css']);
const IGNORE_SEGMENTS = new Set(['node_modules', '.next', 'coverage', 'dist']);

function walk(dir, files = []) {
  let entries = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return files;
  }

  for (const entry of entries) {
    if (IGNORE_SEGMENTS.has(entry)) continue;
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      walk(fullPath, files);
    } else if (EXTENSIONS.has(extname(entry))) {
      files.push(fullPath);
    }
  }
  return files;
}

const violations = [];
let checked = 0;

for (const scanDir of SCAN_DIRS) {
  for (const filePath of walk(join(ROOT_DIR, scanDir))) {
    const content = readFileSync(filePath, 'utf8');
    const lineCount = content.split(/\r?\n/).length;
    checked += 1;
    if (lineCount > MAX_LINES) {
      violations.push({ file: relative(ROOT_DIR, filePath), lineCount });
    }
  }
}

if (violations.length > 0) {
  console.error(`File line limit check failed (max ${MAX_LINES} lines):`);
  for (const v of violations) {
    console.error(`  - ${v.file}: ${v.lineCount} lines`);
  }
  process.exit(1);
}

console.log(`OK: Checked ${checked} source files; all are <= ${MAX_LINES} lines.`);
