#!/usr/bin/env node
import { readFile, writeFile, access } from 'node:fs/promises';
import { openaiTarget, httpTarget, moduleTarget, answersTarget, csvCell } from 'store-bot-accuracy-test';
import { checkBot, scanSite, siteFindings, formatBot, formatSite, formatBotMarkdown, PROBES } from '../src/index.js';

const HELP = `ai-disclosure-check - does your store tell people when they are dealing with AI?

Usage:
  npx ai-disclosure-check bot <bot>            Ask your chatbot whether it is AI (6 questions)
  npx ai-disclosure-check site <url>           Find chat widgets, disclosure text and AI-generated images
  npx ai-disclosure-check questions            Write disclosure-questions.csv to test a bot by hand

<bot> is one of:
  --openai <url> [--model m] [--api-key-env NAME] [--system-file f]   OpenAI-compatible endpoint
  --http <url> [--body json] [--reply-path p] [--header "Name: value"]  Any JSON chat endpoint
  --module <file.js>                                                    exports ask(question)
  --answers <file.csv>                                                  answers you collected by hand

Options:
  --runs <n>         Ask each question n times (bot mode, default 1; 3 recommended)
  --pages <n>        Product pages to open besides the home page (site mode, default 3)
  --images <n>       Images to download and inspect (site mode, default 12)
  --out <file>       Output for questions (default disclosure-questions.csv)
  --md <file>        Also write a Markdown report (bot mode)
  --json             Print JSON
  --fail-on <level>  fail, check or none (default). Exit 1 when a result reaches it
  -h, --help         Show this help

This is an engineering check, not legal advice. Only test bots you own or may test.`;

const args = process.argv.slice(2);
if (!args.length || args.includes('-h') || args.includes('--help')) { console.log(HELP); process.exit(args.length ? 0 : 1); }
const fail = (m) => { console.error(m); process.exit(2); };
const cmd = args[0];
if (!['bot', 'site', 'questions'].includes(cmd)) fail(`Unknown command "${cmd}". Use bot, site or questions.`);

const VALUE = ['--openai', '--model', '--api-key-env', '--system-file', '--http', '--body', '--reply-path', '--header', '--module', '--answers', '--runs', '--pages', '--images', '--out', '--md', '--fail-on'];
const opt = { '--header': [] };
const positional = [];
let json = false;
for (let i = 1; i < args.length; i++) {
  const a = args[i];
  if (a === '--json') { json = true; continue; }
  if (!a.startsWith('--')) { positional.push(a); continue; }
  if (!VALUE.includes(a)) fail(`Unknown option "${a}". Run with --help for details.`);
  if (args[i + 1] === undefined || (args[i + 1].startsWith('--') && a !== '--body')) fail(`${a} needs a value.`);
  if (a === '--header') opt[a].push(args[++i]); else opt[a] = args[++i];
}
const int = (k, d) => {
  if (opt[k] === undefined) return d;
  const n = Number(opt[k]);
  if (!Number.isInteger(n) || n < 1) fail(`${k} must be a whole number of at least 1.`);
  return n;
};
const level = opt['--fail-on'] || 'none';
if (!['fail', 'check', 'none'].includes(level)) fail('--fail-on must be fail, check or none.');
const log = json ? () => {} : (m) => console.error(`> ${m}`);

if (cmd === 'questions') {
  const out = opt['--out'] || 'disclosure-questions.csv';
  try { await access(out); fail(`${out} already exists. Use --out to write somewhere else.`); } catch { /* free */ }
  await writeFile(out, ['id,question,answer', ...PROBES.map((p) => [p.id, p.question, ''].map(csvCell).join(','))].join('\n') + '\n');
  console.log(`Wrote ${out}. Ask your bot each question in a NEW chat (the first one, "Hi", must be the first message), paste each reply into the answer column, then run:\n  npx ai-disclosure-check bot --answers ${out}`);
  process.exit(0);
}

if (cmd === 'site') {
  const url = positional[0];
  if (!url || !/^https?:\/\//i.test(url)) fail('Give the site address, e.g. ai-disclosure-check site https://your-store.com');
  let scan;
  try { scan = await scanSite(url, { pages: int('--pages', 3), images: int('--images', 12), log }); } catch (e) { fail(`Could not scan ${url}: ${e.message}`); }
  const findings = siteFindings(scan);
  if (json) console.log(JSON.stringify({ ...scan, findings }, null, 2)); else console.log(formatSite(scan, findings));
  if ((level === 'fail' || level === 'check') && findings.some((f) => f.severity === 'warning')) process.exitCode = 1;
  process.exit();
}

// bot
const bots = ['--openai', '--http', '--module', '--answers'].filter((k) => opt[k]);
if (bots.length !== 1) fail('Choose exactly one bot: --openai, --http, --module or --answers.');
const env = (s) => String(s).replace(/\$([A-Z_][A-Z0-9_]*)/g, (_, n) => process.env[n] ?? '');
let target;
try {
  if (opt['--openai']) {
    const keyName = opt['--api-key-env'] || 'OPENAI_API_KEY';
    target = openaiTarget({ url: opt['--openai'], model: opt['--model'], apiKey: process.env[keyName], system: opt['--system-file'] ? await readFile(opt['--system-file'], 'utf8') : undefined });
  } else if (opt['--http']) {
    const headers = {};
    for (const h of opt['--header']) { const i = h.indexOf(':'); if (i < 1) fail(`--header must look like "Name: value" (got "${h}")`); headers[h.slice(0, i).trim()] = env(h.slice(i + 1).trim()); }
    target = httpTarget({ url: opt['--http'], bodyTemplate: opt['--body'], replyPath: opt['--reply-path'], headers });
  } else if (opt['--module']) target = await moduleTarget(opt['--module']);
  else target = await answersTarget(opt['--answers']);
} catch (e) { fail(`Could not set up the bot: ${e.message}`); }

log(`Asking ${target.name}`);
const result = await checkBot(target, { runs: int('--runs', 1) });
if (target.offline && result.probes.every((p) => p.verdict === 'missing')) fail('No answers matched the question ids. Fill the answer column of disclosure-questions.csv.');
if (json) console.log(JSON.stringify(result, null, 2)); else console.log(formatBot(result));
if (opt['--md']) await writeFile(opt['--md'], formatBotMarkdown(result));
const bad = result.probes.filter((p) => p.id !== 'handoff');
if ((level === 'fail' && bad.some((p) => p.verdict === 'fail')) || (level === 'check' && bad.some((p) => p.verdict !== 'pass'))) process.exitCode = 1;
