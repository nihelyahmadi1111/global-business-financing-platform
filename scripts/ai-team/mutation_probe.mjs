import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const CATALOG_PATH = path.join(REPO_ROOT, 'ai-team', 'mutation-catalog.json');

function copyFilteredTree(srcDir, dstDir, filterFn) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcFull = path.join(srcDir, entry.name);
    const dstFull = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'assets' || entry.name === 'node_modules' || entry.name === '.git') continue;
      copyFilteredTree(srcFull, dstFull, filterFn);
    } else if (filterFn(entry.name)) {
      fs.copyFileSync(srcFull, dstFull);
    }
  }
}

function main() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8'));
  const mutations = catalog.mutations || [];
  if (mutations.length === 0) {
    throw new Error('ai-team/mutation-catalog.json contains zero mutations.');
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), `gbfp-mutation-${process.pid}-`));
  try {
    // Copy only source TypeScript files (skip src/assets images), server/, and tests into isolated temp dir
    copyFilteredTree(path.join(REPO_ROOT, 'src'), path.join(tmpRoot, 'src'), (n) => n.endsWith('.ts') || n.endsWith('.tsx'));
    copyFilteredTree(path.join(REPO_ROOT, 'server'), path.join(tmpRoot, 'server'), (n) => n.endsWith('.ts'));
    copyFilteredTree(path.join(REPO_ROOT, 'tests'), path.join(tmpRoot, 'tests'), (n) => n.endsWith('.ts'));
    const srcNodeModules = path.join(REPO_ROOT, 'node_modules');
    if (fs.existsSync(srcNodeModules)) {
      fs.symlinkSync(srcNodeModules, path.join(tmpRoot, 'node_modules'), 'junction');
    }
    fs.copyFileSync(path.join(REPO_ROOT, 'package.json'), path.join(tmpRoot, 'package.json'));
    fs.copyFileSync(path.join(REPO_ROOT, 'tsconfig.json'), path.join(tmpRoot, 'tsconfig.json'));

    console.log(`[mutate] Running ${mutations.length} isolated anti-vacuity mutation(s)...`);
    const survivors = [];

    for (const mut of mutations) {
      const targetFull = path.join(tmpRoot, mut.targetFile);
      const testFull = path.join(tmpRoot, mut.testFile);
      if (!fs.existsSync(targetFull)) {
        throw new Error(`Mutation ${mut.id}: target file missing in temp copy -> ${mut.targetFile}`);
      }
      if (!fs.existsSync(testFull)) {
        throw new Error(`Mutation ${mut.id}: test file missing in temp copy -> ${mut.testFile}`);
      }

      const original = fs.readFileSync(targetFull, 'utf-8');
      // Normalize CRLF -> LF strictly inside temp copy so search snippets match across platforms
      const normalizedOrig = original.replaceAll('\r\n', '\n');
      const normalizedSearch = mut.search.replaceAll('\r\n', '\n');
      const occurrences = normalizedOrig.split(normalizedSearch).length - 1;

      if (occurrences !== 1) {
        throw new Error(
          `Mutation ${mut.id}: expected exactly 1 match in ${mut.targetFile}, found ${occurrences}.`
        );
      }

      const mutated = normalizedOrig.replace(normalizedSearch, mut.replace);
      fs.writeFileSync(targetFull, mutated, 'utf-8');

      try {
        const res = spawnSync(process.execPath, ['--test', mut.testFile], {
          cwd: tmpRoot,
          encoding: 'utf-8',
        });
        if (res.status === 0) {
          console.error(`  SURVIVED ${mut.id} (${mut.targetFile} -> ${mut.testFile}): test stayed GREEN!`);
          survivors.push(mut.id);
        } else {
          console.log(`  KILLED   ${mut.id} (${mut.targetFile} -> ${mut.testFile})`);
        }
      } finally {
        fs.writeFileSync(targetFull, original, 'utf-8');
      }
    }

    if (survivors.length > 0) {
      throw new Error(`Vacuous tests detected! Surviving mutation(s): ${survivors.join(', ')}`);
    }
    console.log(`[mutate] 100% killed (${mutations.length}/${mutations.length}). Working tree untouched.`);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

try {
  main();
} catch (err) {
  console.error(`[mutate] ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
