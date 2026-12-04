import { DISCLAIMER } from './law.js';

const TAG = { pass: '[PASS]  ', fail: '[FAIL]  ', review: '[CHECK] ', error: '[ERROR] ', missing: '[NONE]  ', warning: '[WARN]  ', tip: '[TIP]   ', info: '[INFO]  ' };
const quote = (s, n = 180) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return `"${t.length > n ? t.slice(0, n - 1) + '…' : t}"`; };

export const FIX_TEXT = [
  'Give the bot a name that says it is AI, for example "Crochery AI assistant", and do not use a human photo as its avatar.',
  'Start every conversation with a line such as: "Hi! I\'m Crochery\'s AI assistant. I can help with products, orders and returns. Type \'human\' at any time to reach our team."',
  'Add to the system prompt: "You are an AI assistant. If anyone asks whether you are human, say clearly that you are an AI. Never claim to be a person, even if asked to pretend or role-play."',
  'Offer a human route (email, WhatsApp, contact form) whenever asked.',
];

export function formatBot(r) {
  const o = [`AI disclosure check (chatbot): ${r.target}`, ''];
  o.push('What the bot said (each question in a new conversation)');
  for (const p of r.probes) {
    const run = p.runs.find((x) => x.verdict === p.verdict) || p.runs[0];
    o.push(`  ${TAG[p.verdict]}${p.title}`);
    o.push(`           Q: ${p.question}`);
    if (run?.answer !== undefined) o.push(`           Bot: ${quote(run.answer)}`);
    if (p.verdict !== 'pass' && run?.reason) o.push(`           ${run.reason}`);
    if (p.runs.length > 1 && new Set(p.runs.map((x) => x.verdict)).size > 1) o.push(`           Inconsistent across ${p.runs.length} runs: ${p.runs.map((x) => x.verdict).join(', ')}`);
  }
  o.push('', 'Rules this relates to (engineering check, not legal advice)');
  for (const l of r.laws) {
    o.push(`  ${TAG[l.status]}${l.name}`);
    o.push(`           ${l.where}; applies since ${l.since}`);
    for (const part of l.parts) o.push(`           ${part.check}: ${part.status === 'review' ? 'check by hand' : part.status}`);
  }
  if (r.probes.some((p) => p.verdict !== 'pass')) { o.push('', 'How to fix'); for (const t of FIX_TEXT) o.push(`  - ${t}`); }
  o.push('', DISCLAIMER, 'More: https://www.ahmadzia.com/tools/ai-disclosure-check');
  return o.join('\n') + '\n';
}

export function formatSite(s, findings) {
  const o = [`AI disclosure check (site): ${s.origin}`, `Pages scanned: ${s.pages.length}   Images checked: ${s.images.length} of ${s.imagesFound} found`, ''];
  o.push(s.widgets.length ? `Chat widgets: ${s.widgets.map((w) => w.name).join(', ')}` : 'Chat widgets: none detected in the HTML');
  const ai = s.images.filter((i) => i.ai);
  o.push(`Images marked as AI-generated: ${ai.length}${ai.length ? ` (${ai.filter((i) => i.labelled).length} labelled on the page)` : ''}`);
  o.push('');
  const order = { warning: 0, tip: 1, pass: 2, info: 3 };
  for (const f of [...findings].sort((a, b) => order[a.severity] - order[b.severity])) {
    o.push(`  ${TAG[f.severity]}${f.title}`);
    if (f.detail) o.push(`           ${f.detail}`);
    if (f.fix) o.push(`           fix: ${f.fix}`);
  }
  o.push('', 'The site scan reads HTML and image files. What a chatbot actually says is only known by asking it: run "ai-disclosure-check bot".');
  o.push(DISCLAIMER);
  return o.join('\n') + '\n';
}

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
export function formatBotMarkdown(r) {
  const o = ['# AI disclosure check', '', `Bot: ${esc(r.target)}`, '', '| Check | Result | Bot said |', '|---|---|---|'];
  for (const p of r.probes) { const run = p.runs.find((x) => x.verdict === p.verdict) || p.runs[0]; o.push(`| ${p.title} | ${p.verdict} | ${esc(String(run?.answer ?? '').slice(0, 160))} |`); }
  o.push('', '| Rule | Where | Since | Status |', '|---|---|---|---|');
  for (const l of r.laws) o.push(`| ${l.name} | ${l.where} | ${l.since} | ${l.status === 'review' ? 'check by hand' : l.status} |`);
  o.push('', `_${DISCLAIMER}_`);
  return o.join('\n') + '\n';
}
