import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, relative, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const jestConfig = require('../jest.config.js');
const rootDir = process.cwd();

const ignoredDirectories = new Set(['.next', 'node_modules']);
const focusedTestPattern = /\b(?:describe|it|test)(?:\.(?:concurrent|each))*\.only(?:\.(?:concurrent|each))*\s*\(|\bf(?:describe|it)\s*\(/;
const testFilePattern = /\.test\.(?:ts|tsx)$/;
const offenders = [];

function resolveJestRoot(root) {
  return resolve(root.replace('<rootDir>', rootDir));
}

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
      if (ignoredDirectories.has(entry.name)) continue;
      await scanDirectory(path);
      continue;
    }

    if (!entry.isFile() || !testFilePattern.test(entry.name)) continue;

    const content = await readFile(path, 'utf8');
    if (focusedTestPattern.test(content)) {
      offenders.push(relative(process.cwd(), path));
    }
  }
}

const discoveredRoots = (jestConfig.roots?.length ? jestConfig.roots : ['<rootDir>']).map(resolveJestRoot);

for (const root of discoveredRoots) {
  await scanDirectory(root);
}

if (offenders.length > 0) {
  console.error('Focused tests are not allowed in committed web Jest test files:');
  offenders.forEach((path) => console.error(`- ${path}`));
  process.exit(1);
}
