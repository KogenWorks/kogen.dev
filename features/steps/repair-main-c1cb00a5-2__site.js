import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const { When, Then } = require('@cucumber/cucumber');

When('repair-main-c1cb00a5-2: I run {string}', { timeout: -1 }, function (commandLine) {
  const [command, ...args] = commandLine.split(' ');
  this.repairMainBenchLink = spawnSync(command, args, { encoding: 'utf8', maxBuffer: Infinity });
});

Then('repair-main-c1cb00a5-2: the command succeeds', function () {
  const { status, error, stdout, stderr } = this.repairMainBenchLink;
  assert.equal(status, 0, `${error ?? ''}\n${stdout}\n${stderr}`);
});
