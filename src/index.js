import { runProbes, lawStatus, PROBES } from './bot.js';
import { LAWS } from './law.js';

export { PROBES, gradeProbe, runProbes, lawStatus } from './bot.js';
export { LAWS, DISCLAIMER } from './law.js';
export { WIDGETS, detectWidgets, DISCLOSURE_TEXT } from './widgets.js';
export { inspectImage, AI_SOURCE_TYPES } from './images.js';
export { scanSite, siteFindings, pageImages, jsonLdSourceTypes, visibleText } from './site.js';
export { formatBot, formatSite, formatBotMarkdown, FIX_TEXT } from './report.js';

/** Probe a bot and map the answers onto the disclosure rules. target: from store-bot-accuracy-test. */
export async function checkBot(target, { runs = 1 } = {}) {
  const probes = await runProbes(target, { runs, probes: PROBES });
  return { target: target.name, probes, laws: lawStatus(probes, LAWS) };
}
