import { detectWidgets, DISCLOSURE_TEXT } from './widgets.js';
import { inspectImage } from './images.js';

const UA = 'ai-disclosure-check/0.1 (+https://www.ahmadzia.com/tools/ai-disclosure-check)';

async function fetchBuf(url, { timeoutMs = 15000, maxBytes = 3_000_000, fetchImpl = globalThis.fetch } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetchImpl(url, { headers: { 'user-agent': UA }, signal: ctl.signal, redirect: 'follow' });
    if (!r.body?.getReader) { const b = Buffer.from(await r.arrayBuffer()); return { status: r.status, url: r.url || url, type: r.headers.get('content-type') || '', buf: b.subarray(0, maxBytes) }; }
    const reader = r.body.getReader();
    const chunks = [];
    let size = 0;
    while (size < maxBytes) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); size += value.length; }
    reader.cancel().catch(() => {});
    return { status: r.status, url: r.url || url, type: r.headers.get('content-type') || '', buf: Buffer.concat(chunks).subarray(0, maxBytes) };
  } finally { clearTimeout(t); }
}

const attr = (tag, name) => { const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag); return m ? (m[2] ?? m[3] ?? m[4]) : null; };
const decode = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

export function visibleText(html) {
  return decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>|<!--[\s\S]*?-->/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

/** Images on a page with whatever the page says about them. */
export function pageImages(html, base) {
  const out = [];
  const seen = new Set();
  const push = (src, alt, context, from) => {
    if (!src || /^data:|\.svg(\?|$)/i.test(src)) return;
    let abs;
    try { abs = new URL(decode(src.trim().split(/\s+/)[0]), base).href; } catch { return; }
    if (seen.has(abs) || /(?:logo|icon|sprite|badge|payment|flag|avatar)[^/]*$/i.test(abs.split('?')[0])) return;
    seen.add(abs);
    out.push({ url: abs, alt: decode(alt || ''), context: context || '', from });
  };
  for (const m of html.matchAll(/<meta[^>]+>/gi)) if (/property\s*=\s*["']og:image["']/i.test(m[0])) push(attr(m[0], 'content'), '', '', 'og:image');
  for (const m of html.matchAll(/<figure[\s\S]*?<\/figure>|<img[^>]*>/gi)) {
    const chunk = m[0];
    const img = /<img[^>]*>/i.exec(chunk)?.[0];
    if (!img) continue;
    const src = attr(img, 'src') || attr(img, 'data-src') || attr(img, 'srcset');
    const caption = /<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i.exec(chunk)?.[1];
    push(src, attr(img, 'alt'), caption ? visibleText(caption) : '', 'img');
  }
  return out;
}

/** schema.org digitalSourceType values in JSON-LD (TrainedAlgorithmicMediaDigitalSource and friends). */
export function jsonLdSourceTypes(html) {
  const found = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    for (const t of m[1].matchAll(/digitalSourceType"\s*:\s*"([^"]+)"/g)) found.push(t[1].replace(/^https?:\/\/schema\.org\//, ''));
  }
  return found;
}

function productLinks(html, base, limit) {
  const links = new Set();
  for (const m of html.matchAll(/<a[^>]+href\s*=\s*["']([^"'#]+)["']/gi)) {
    try {
      const u = new URL(decode(m[1]), base);
      if (u.origin === new URL(base).origin && /\/(?:products?|shop|item|p)\/[^/?]+/i.test(u.pathname)) links.add(u.origin + u.pathname);
    } catch { /* bad href */ }
    if (links.size >= limit) break;
  }
  return [...links];
}

/**
 * Scan a site: home page plus a few product pages.
 * opts: { pages: product pages to open (default 3), images: images to download (default 12), fetchImpl, log }
 */
export async function scanSite(url, { pages = 3, images = 12, fetchImpl, log = () => {} } = {}) {
  const origin = new URL(url).origin;
  const home = await fetchBuf(url, { fetchImpl });
  if (home.status >= 400) throw new Error(`${url} returned HTTP ${home.status}`);
  const pagesToScan = [{ url: home.url, html: home.buf.toString('utf8') }];
  for (const link of productLinks(pagesToScan[0].html, home.url, pages)) {
    try { const r = await fetchBuf(link, { fetchImpl }); if (r.status < 400 && /html/i.test(r.type)) pagesToScan.push({ url: r.url, html: r.buf.toString('utf8') }); } catch (e) { log(`Could not open ${link}: ${e.message}`); }
  }
  log(`Scanned ${pagesToScan.length} page(s) on ${origin}`);

  const widgets = new Map();
  const disclosures = [];
  const imgs = [];
  const schemaTypes = [];
  for (const p of pagesToScan) {
    for (const w of detectWidgets(p.html)) widgets.set(w.id, w);
    const text = visibleText(p.html);
    const inline = [...p.html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join(' ');
    const hit = DISCLOSURE_TEXT.exec(text) || DISCLOSURE_TEXT.exec(inline);
    if (hit) {
      const src = DISCLOSURE_TEXT.test(text) ? text : inline;
      const i = src.search(DISCLOSURE_TEXT);
      disclosures.push({ page: p.url, where: DISCLOSURE_TEXT.test(text) ? 'page text' : 'widget or script settings', snippet: src.slice(Math.max(0, i - 40), i + 60).replace(/\s+/g, ' ').trim() });
    }
    schemaTypes.push(...jsonLdSourceTypes(p.html).map((t) => ({ page: p.url, type: t })));
    for (const img of pageImages(p.html, p.url)) if (!imgs.some((x) => x.url === img.url)) imgs.push({ ...img, page: p.url });
  }

  const checked = [];
  for (const img of imgs.slice(0, images)) {
    try {
      const r = await fetchBuf(img.url, { fetchImpl });
      if (r.status >= 400) { checked.push({ ...img, error: `HTTP ${r.status}` }); continue; }
      const m = inspectImage(r.buf);
      const label = /\bai\b|a\.i\.|artificial intelligence|ai[- ]generated|generated (?:with|by|using) ai|made with ai|synthetic|computer[- ]generated|digitally (?:created|generated)/i.test(`${img.alt} ${img.context}`);
      const schemaLabel = schemaTypes.some((s) => s.page === img.page && /TrainedAlgorithmicMedia/i.test(s.type));
      checked.push({ ...img, bytes: r.buf.length, ...m, labelled: label || schemaLabel });
    } catch (e) { checked.push({ ...img, error: e.message }); }
  }
  return { origin, pages: pagesToScan.map((p) => p.url), widgets: [...widgets.values()], disclosures, schemaTypes, images: checked, imagesFound: imgs.length };
}

/** Findings from a site scan. */
export function siteFindings(s) {
  const f = [];
  const add = (severity, code, title, detail, fix) => f.push({ severity, code, title, detail, fix });
  if (!s.widgets.length) add('info', 'no-widget', 'No known chat widget found in the page HTML', 'Some widgets load from tag managers or apps and do not appear in the HTML.', 'If your site has a chatbot, test it directly: ai-disclosure-check bot ...');
  for (const w of s.widgets) add(w.ai === 'core' ? 'warning' : 'tip', 'widget', `Chat widget: ${w.name}`, w.ai === 'core' ? 'This product is an AI agent.' : 'This product offers an AI agent. If yours is turned on, the rules on AI disclosure apply.', 'Test what the bot says with the bot command. Name it so it is clearly AI (for example "Crochery AI assistant"), avoid a human photo as its avatar, and put "AI" in its first message.');
  if (s.widgets.length && !s.disclosures.length) add('warning', 'no-disclosure-text', 'No AI disclosure text found in the page or widget settings', 'Widgets often load their greeting later, so this is not proof there is none.', 'Open the chat and check that the bot says it is AI before or in its first message.');
  for (const d of s.disclosures) add('pass', 'disclosure-text', `AI disclosure text found (${d.where})`, `"…${d.snippet}…" on ${d.page}`, null);
  const ai = s.images.filter((i) => i.ai);
  const unlabelled = ai.filter((i) => !i.labelled);
  if (unlabelled.length) add('warning', 'ai-images-unlabelled', `${unlabelled.length} image${unlabelled.length === 1 ? '' : 's'} carry an AI-generated marker but the page does not say so`, unlabelled.slice(0, 5).map((i) => `${i.url} (${i.label}${i.c2pa ? ', Content Credentials' : ''})`).join('; '),
    'If an image looks like a real photo of people, places or events, EU Article 50(4) can require you to disclose that it is AI-generated or edited. For product images, a short caption or alt text such as "AI-generated image" builds trust, and you can add "digitalSourceType" to the image in your structured data.');
  if (ai.length && !unlabelled.length) add('pass', 'ai-images-labelled', `${ai.length} AI-generated image${ai.length === 1 ? ' is' : 's are'} labelled on the page`, null, null);
  const provenance = s.images.filter((i) => i.c2pa && !i.ai);
  if (provenance.length) add('info', 'content-credentials', `${provenance.length} image${provenance.length === 1 ? ' has' : 's have'} Content Credentials (C2PA) without an AI-generated marker`, 'They record where the image came from (camera or editing software).', null);
  return f;
}
