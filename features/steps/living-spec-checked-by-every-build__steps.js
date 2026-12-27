import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

function snapshotTree(rootDir) {
  const entries = new Map();
  function walk(currentDir, relPrefix) {
    const dirents = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const dirent of dirents) {
      if (relPrefix === '' && (dirent.name === '.git' || dirent.name === 'node_modules')) {
        continue;
      }
      const relPath = relPrefix ? `${relPrefix}/${dirent.name}` : dirent.name;
      const fullPath = path.join(currentDir, dirent.name);
      if (dirent.isDirectory()) {
        entries.set(relPath, 'dir');
        walk(fullPath, relPath);
      } else if (dirent.isSymbolicLink()) {
        entries.set(relPath, `link:${fs.readlinkSync(fullPath)}`);
      } else if (dirent.isFile()) {
        const hash = crypto.createHash('sha256').update(fs.readFileSync(fullPath)).digest('hex');
        entries.set(relPath, `file:${hash}`);
      }
    }
  }
  walk(rootDir, '');
  return entries;
}

function diffSnapshots(before, after) {
  const diffs = [];
  for (const [k, v] of before.entries()) {
    if (!after.has(k)) diffs.push(`removed: ${k}`);
    else if (after.get(k) !== v) diffs.push(`modified: ${k}`);
  }
  for (const k of after.keys()) {
    if (!before.has(k)) diffs.push(`created: ${k}`);
  }
  return diffs;
}

function createIsolatedWorkspace(repoRoot) {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'kogen-spec-ws-'));
  const workDir = path.join(tmpRoot, 'repo');
  const tmpDir = path.join(tmpRoot, 'tmp');
  fs.mkdirSync(workDir);
  fs.mkdirSync(tmpDir);
  for (const entry of fs.readdirSync(repoRoot)) {
    if (entry === '.git') continue;
    const srcPath = path.join(repoRoot, entry);
    const dstPath = path.join(workDir, entry);
    if (entry === 'spec') {
      fs.cpSync(srcPath, dstPath, { recursive: true });
    } else {
      fs.symlinkSync(srcPath, dstPath);
    }
  }
  return { tmpRoot, workDir, tmpDir };
}

function runSpecExpectFailure(workDir, relPath, tmpDir, label, timeoutMs) {
  let failed = false;
  try {
    execFileSync('sh', [relPath], {
      cwd: workDir,
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ...process.env, TMPDIR: tmpDir },
      timeout: timeoutMs,
    });
  } catch (err) {
    assert.notEqual(err.code, 'ETIMEDOUT', `${label}: ${relPath} timed out instead of failing`);
    assert.ok(
      typeof err.status === 'number' && err.status !== 0,
      `${label}: expected nonzero exit status, got ${err.status}`,
    );
    failed = true;
  }
  assert.ok(failed, `${label}: expected ${relPath} to exit nonzero, but it exited 0`);
}

function listSortedFiles(dir, ext) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(ext))
    .map((entry) => entry.name)
    .sort();
}

Given('living-spec-checked-by-every-build: the repository checkout is ready', function () {
  this.repoRoot = process.cwd();
  assert.ok(fs.existsSync(this.repoRoot), 'repository root does not exist');
});

When('living-spec-checked-by-every-build: I inspect the living spec entrypoint {string}', function (relPath) {
  this.entrypointPath = relPath;
});

When('living-spec-checked-by-every-build: I read the file {string}', function (relPath) {
  this.filePath = relPath;
  const fullPath = path.join(this.repoRoot, relPath);
  this.fileContent = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : null;
});

When(
  'living-spec-checked-by-every-build: I inspect the prose files under {string} and feature files under {string}',
  function (proseDir, featuresDir) {
    this.proseDir = proseDir;
    this.featuresDir = featuresDir;
  },
);

Then(
  'living-spec-checked-by-every-build: {string} is executable and exits 0 when run with sh',
  { timeout: 110000 },
  function (relPath) {
    const fullPath = path.join(this.repoRoot, relPath);
    assert.ok(fs.existsSync(fullPath), `${relPath} does not exist`);
    fs.accessSync(fullPath, fs.constants.X_OK);
    execFileSync('sh', [relPath], {
      cwd: this.repoRoot,
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: 105000,
    });
  },
);

Then(
  'living-spec-checked-by-every-build: running {string} with a dedicated TMPDIR exits 0 and leaves the repository tree unchanged',
  { timeout: 110000 },
  function (relPath) {
    const fullPath = path.join(this.repoRoot, relPath);
    assert.ok(fs.existsSync(fullPath), `${relPath} does not exist`);
    const before = snapshotTree(this.repoRoot);
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kogen-spec-tmpdir-'));
    try {
      execFileSync('sh', [relPath], {
        cwd: this.repoRoot,
        encoding: 'utf8',
        stdio: 'pipe',
        env: { ...process.env, TMPDIR: tmpDir },
        timeout: 105000,
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
    const after = snapshotTree(this.repoRoot);
    const diffs = diffSnapshots(before, after);
    assert.deepEqual(diffs, [], `expected ${relPath} to leave repository tree unchanged, saw: ${diffs.join(', ')}`);
  },
);

Then(
  'living-spec-checked-by-every-build: {string} fails on parse error, uncovered requirement ID, duplicate requirement ID, scenario without Then, unbound step, and unused binding',
  { timeout: 110000 },
  function (relPath) {
    const fullPath = path.join(this.repoRoot, relPath);
    assert.ok(fs.existsSync(fullPath), `${relPath} does not exist`);

    const mutations = [
      {
        label: 'parse error',
        mutate(workDir) {
          const featuresDir = path.join(workDir, 'spec', 'features');
          const firstFeature = listSortedFiles(featuresDir, '.feature')[0];
          assert.ok(firstFeature, 'no feature file found under spec/features');
          fs.writeFileSync(path.join(featuresDir, firstFeature), 'NotAValidKeyword: broken\n');
        },
      },
      {
        label: 'uncovered requirement ID',
        mutate(workDir) {
          const proseDir = path.join(workDir, 'spec', 'prose');
          const firstProse = listSortedFiles(proseDir, '.md')[0];
          assert.ok(firstProse, 'no prose file found under spec/prose');
          fs.appendFileSync(path.join(proseDir, firstProse), '\n## UNCOVERED-999\nUncovered requirement.\n');
        },
      },
      {
        label: 'duplicate requirement ID',
        mutate(workDir) {
          const proseDir = path.join(workDir, 'spec', 'prose');
          const firstProse = listSortedFiles(proseDir, '.md')[0];
          assert.ok(firstProse, 'no prose file found under spec/prose');
          const prosePath = path.join(proseDir, firstProse);
          const content = fs.readFileSync(prosePath, 'utf8');
          const match = content.match(/^## ([A-Z]+-\d+)\b/m);
          assert.ok(match, `no requirement ID heading found in ${firstProse}`);
          fs.appendFileSync(prosePath, `\n## ${match[1]}\nDuplicate requirement.\n`);
        },
      },
      {
        label: 'scenario without Then',
        mutate(workDir) {
          const featuresDir = path.join(workDir, 'spec', 'features');
          const firstFeature = listSortedFiles(featuresDir, '.feature')[0];
          assert.ok(firstFeature, 'no feature file found under spec/features');
          const featurePath = path.join(featuresDir, firstFeature);
          const lines = fs.readFileSync(featurePath, 'utf8').split(/\r?\n/);
          let inFirstScenario = false;
          let strippingThen = false;
          let strippedAny = false;
          const out = [];
          for (const line of lines) {
            if (/^\s*Scenario:/.test(line)) {
              if (inFirstScenario) {
                inFirstScenario = false;
                strippingThen = false;
              } else {
                inFirstScenario = true;
              }
              out.push(line);
              continue;
            }
            if (inFirstScenario && /^\s*Then\b/.test(line)) {
              strippingThen = true;
              strippedAny = true;
              continue;
            }
            if (inFirstScenario && strippingThen && /^\s*(?:And|But)\b/.test(line)) {
              continue;
            }
            if (inFirstScenario && strippingThen && /^\s*(?:Given|When)\b/.test(line)) {
              strippingThen = false;
            }
            out.push(line);
          }
          assert.ok(strippedAny, `no Then step found in first scenario of ${firstFeature}`);
          fs.writeFileSync(featurePath, `${out.join('\n')}\n`);
        },
      },
      {
        label: 'unbound step',
        mutate(workDir) {
          const featuresDir = path.join(workDir, 'spec', 'features');
          const firstFeature = listSortedFiles(featuresDir, '.feature')[0];
          assert.ok(firstFeature, 'no feature file found under spec/features');
          const featurePath = path.join(featuresDir, firstFeature);
          const lines = fs.readFileSync(featurePath, 'utf8').split(/\r?\n/);
          const idx = lines.findIndex((line) => /^\s*Then\b/.test(line));
          assert.ok(idx !== -1, `no Then step found in ${firstFeature}`);
          lines.splice(idx + 1, 0, '    Then intentionally unbound step for runner check');
          fs.writeFileSync(featurePath, `${lines.join('\n')}\n`);
        },
      },
      {
        label: 'unused binding',
        mutate(workDir) {
          const proseDir = path.join(workDir, 'spec', 'prose');
          const featuresDir = path.join(workDir, 'spec', 'features');
          const proseFiles = listSortedFiles(proseDir, '.md');
          const featureFiles = listSortedFiles(featuresDir, '.feature');
          let removed = false;
          for (const pf of proseFiles) {
            const stem = pf.slice(0, -3);
            const matchingFeature = `${stem}.feature`;
            if (featureFiles.includes(matchingFeature)) {
              fs.rmSync(path.join(proseDir, pf));
              fs.rmSync(path.join(featuresDir, matchingFeature));
              removed = true;
              break;
            }
          }
          assert.ok(removed, 'no matching prose and feature pair found to test unused binding');
        },
      },
    ];

    for (const { label, mutate } of mutations) {
      const { tmpRoot, workDir, tmpDir } = createIsolatedWorkspace(this.repoRoot);
      try {
        mutate(workDir);
        runSpecExpectFailure(workDir, relPath, tmpDir, label, 30000);
      } finally {
        fs.rmSync(tmpRoot, { recursive: true, force: true });
      }
    }
  },
);

Then(
  'living-spec-checked-by-every-build: {string} fails when an expected assertion value in a scenario is broken',
  { timeout: 110000 },
  function (relPath) {
    const fullPath = path.join(this.repoRoot, relPath);
    assert.ok(fs.existsSync(fullPath), `${relPath} does not exist`);
    const { tmpRoot, workDir, tmpDir } = createIsolatedWorkspace(this.repoRoot);
    try {
      const featuresDir = path.join(workDir, 'spec', 'features');
      const featureFiles = listSortedFiles(featuresDir, '.feature');
      let mutated = false;
      for (const file of featureFiles) {
        const filePath = path.join(featuresDir, file);
        const content = fs.readFileSync(filePath, 'utf8');
        if (content.includes('$99/yr')) {
          fs.writeFileSync(filePath, content.replace('$99/yr', '$999999/yr'));
          mutated = true;
          break;
        }
      }
      if (!mutated) {
        for (const file of featureFiles) {
          const filePath = path.join(featuresDir, file);
          const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
          const idx = lines.findIndex((line) => /^\s*Then\b.*"[^"]+"/.test(line));
          if (idx !== -1) {
            lines[idx] = lines[idx].replace(/"[^"]+"/, '"__BROKEN_ASSERTION__"');
            fs.writeFileSync(filePath, `${lines.join('\n')}\n`);
            mutated = true;
            break;
          }
        }
      }
      assert.ok(mutated, 'could not find a scenario assertion literal to break');
      runSpecExpectFailure(workDir, relPath, tmpDir, 'broken assertion', 100000);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  },
);

Then('living-spec-checked-by-every-build: the file contains {string}', function (expected) {
  assert.notEqual(this.fileContent, null, `${this.filePath} does not exist`);
  assert.ok(
    this.fileContent.includes(expected),
    `expected ${this.filePath} to contain ${JSON.stringify(expected)}`,
  );
});

Then('living-spec-checked-by-every-build: there are {int} markdown files in {string}', function (expectedCount, relDir) {
  const fullDir = path.join(this.repoRoot, relDir);
  assert.ok(fs.existsSync(fullDir), `${relDir} does not exist`);
  const mdFiles = listSortedFiles(fullDir, '.md');
  assert.equal(mdFiles.length, expectedCount, `expected ${expectedCount} markdown files in ${relDir}, found ${mdFiles.length}`);
});

Then(
  'living-spec-checked-by-every-build: there are {int} scenarios across feature files in {string}',
  function (expectedCount, relDir) {
    const fullDir = path.join(this.repoRoot, relDir);
    assert.ok(fs.existsSync(fullDir), `${relDir} does not exist`);
    const featureFiles = listSortedFiles(fullDir, '.feature');
    let scenarioCount = 0;
    for (const file of featureFiles) {
      const lines = fs.readFileSync(path.join(fullDir, file), 'utf8').split(/\r?\n/);
      for (const line of lines) {
        if (/^  Scenario:/.test(line)) scenarioCount += 1;
      }
    }
    assert.equal(scenarioCount, expectedCount, `expected ${expectedCount} scenarios in ${relDir}, found ${scenarioCount}`);
  },
);

Then(
  'living-spec-checked-by-every-build: {string} registers check {string} with command {string} immediately after check {string}',
  function (relPath, checkName, checkRun, prevCheckName) {
    const fullPath = path.join(this.repoRoot, relPath);
    assert.ok(fs.existsSync(fullPath), `${relPath} does not exist`);
    const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
    const prevIdx = lines.findIndex((line) => line === `    - name: ${prevCheckName}`);
    assert.ok(prevIdx !== -1, `expected ${relPath} to contain check ${prevCheckName}`);
    assert.equal(
      lines[prevIdx + 2],
      `    - name: ${checkName}`,
      `expected check ${checkName} immediately after check ${prevCheckName} in ${relPath}`,
    );
    assert.equal(
      lines[prevIdx + 3],
      `      run: '${checkRun}'`,
      `expected check ${checkName} to run '${checkRun}' in ${relPath}`,
    );
  },
);
