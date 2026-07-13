import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const roots = ['src', 'test'];
const focusedTestPattern = /\b(?:describe|it|test)(?:\.(?:concurrent|each))*\.only(?:\.(?:concurrent|each))*\s*\(|\bf(?:describe|it)\s*\(/;
const offenders = [];

async function scanDirectory(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error?.code === 'ENOENT') return;
    throw error;
  }

  for (const entry of entries) {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      await scanDirectory(path);
      continue;
    }

    if (!entry.isFile() || !/\.(spec|e2e-spec)\.ts$/.test(entry.name)) continue;

    const content = await readFile(path, 'utf8');
    if (focusedTestPattern.test(content)) {
      offenders.push(relative(process.cwd(), path));
    }
  }
}

await Promise.all(roots.map((root) => scanDirectory(join(process.cwd(), root))));

if (offenders.length > 0) {
  console.error('Focused tests are not allowed in committed API test files:');
  offenders.forEach((path) => console.error(`- ${path}`));
  process.exit(1);
}
