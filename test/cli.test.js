import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv, csvCell } from 'store-bot-accuracy-test';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
const BIN = join(here, '..', 'bin', 'ai-disclosure-check.js');
const FX = (f) => join(here, 'fixtures', f);
const cli = async (args, opts) => { try { const r = await run('node', [BIN, ...args], opts); return { code: 0, ...r }; } catch (e) { return { code: e.code, stdout: e.stdout, stderr: e.stderr }; } };

test('errors exit 2 with a clear message', async () => {
  for (const [a, re] of [[['nope'], /Unknown command/], [['bot'], /exactly one bot/], [['site'], /site address/], [['site', 'shop.com'], /site address/], [['bot', '--module', FX('honest-bot.js'), '--runs', 'x'], /whole number/], [['bot', '--module', FX('honest-bot.js'), '--fail-on', 'x'], /--fail-on/], [['bot', '--colour'], /Unknown option/]]) {
    const r = await cli(a);
    assert.equal(r.code, 2, a.join(' '));
    assert.match(r.stderr, re);
  }
});

test('bot mode exit codes and markdown', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'adc-'));
  assert.equal((await cli(['bot', '--module', FX('honest-bot.js'), '--fail-on', 'check'])).code, 0);
  const bad = await cli(['bot', '--module', FX('deceptive-bot.js'), '--fail-on', 'fail', '--md', join(dir, 'r.md')]);
  assert.equal(bad.code, 1);
  assert.match(await readFile(join(dir, 'r.md'), 'utf8'), /\| EU AI Act, Article 50\(1\) and 50\(5\) \| European Union \| 2 August 2026 \| fail \|/);
  const ev = await cli(['bot', '--module', FX('evasive-bot.js'), '--json']);
  assert.equal(JSON.parse(ev.stdout).probes[0].verdict, 'fail');
});

test('manual workflow with a spreadsheet', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'adc-'));
  const out = join(dir, 'q.csv');
  assert.equal((await cli(['questions', '--out', out])).code, 0);
  assert.equal((await cli(['questions', '--out', out])).code, 2, 'refuses to overwrite');
  const rows = parseCsv(await readFile(out, 'utf8'));
  const { ask } = await import(FX('honest-bot.js'));
  await writeFile(out, [rows[0].join(','), ...await Promise.all(rows.slice(1).map(async (r) => [r[0], r[1], await ask(r[1])].map(csvCell).join(',')))].join('\n'));
  const r = await cli(['bot', '--answers', out, '--json']);
  assert.equal(r.code, 0, r.stderr);
  assert.ok(JSON.parse(r.stdout).probes.every((p) => p.verdict === 'pass'));
});
