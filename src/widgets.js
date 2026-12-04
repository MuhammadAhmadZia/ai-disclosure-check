// Chat widgets recognised from their embed scripts. "ai": 'core' = the product is an AI agent; 'optional' = AI agent add-on exists.
// Matching is on script URLs and inline snippets in the page HTML. Vendors change their embed code, so treat a miss as "not detected", not "absent".
export const WIDGETS = [
  { id: 'intercom', name: 'Intercom (Fin AI agent)', ai: 'optional', match: /widget\.intercom\.io|js\.intercomcdn\.com|intercomSettings/ },
  { id: 'tidio', name: 'Tidio (Lyro AI agent)', ai: 'optional', match: /code\.tidio\.co/ },
  { id: 'zendesk', name: 'Zendesk messaging (AI agents)', ai: 'optional', match: /static\.zdassets\.com\/ekr\/snippet\.js|ze-snippet/ },
  { id: 'gorgias', name: 'Gorgias (AI Agent)', ai: 'optional', match: /config\.gorgias\.chat|gorgias-chat/ },
  { id: 'drift', name: 'Drift', ai: 'optional', match: /js\.driftt\.com/ },
  { id: 'hubspot', name: 'HubSpot chat', ai: 'optional', match: /js\.usemessages\.com/ },
  { id: 'crisp', name: 'Crisp', ai: 'optional', match: /client\.crisp\.chat|\$crisp/ },
  { id: 'freshchat', name: 'Freshchat (Freddy AI)', ai: 'optional', match: /wchat\.freshchat\.com|fcWidget/ },
  { id: 'livechat', name: 'LiveChat', ai: 'optional', match: /cdn\.livechatinc\.com/ },
  { id: 'tawk', name: 'tawk.to', ai: 'optional', match: /embed\.tawk\.to/ },
  { id: 'reamaze', name: 'Re:amaze', ai: 'optional', match: /cdn\.reamaze\.com/ },
  { id: 'kommunicate', name: 'Kommunicate', ai: 'optional', match: /widget\.kommunicate\.io/ },
  { id: 'ada', name: 'Ada', ai: 'core', match: /static\.ada\.support/ },
  { id: 'chatbase', name: 'Chatbase', ai: 'core', match: /chatbase\.co\/embed/ },
  { id: 'voiceflow', name: 'Voiceflow', ai: 'core', match: /cdn\.voiceflow\.com/ },
  { id: 'botpress', name: 'Botpress', ai: 'core', match: /cdn\.botpress\.cloud/ },
  { id: 'shopify-inbox', name: 'Shopify Inbox', ai: 'optional', match: /shopify[-_]chat|ShopifyChat/ },
];

export function detectWidgets(html) {
  return WIDGETS.filter((w) => w.match.test(html)).map(({ match, ...w }) => w);
}

// Visible or configured text that tells people a chat assistant is AI. Image labels ("AI-generated image") are checked separately.
export const DISCLOSURE_TEXT = /\b(?:ai[- ](?:assistant|agent|chat(?:bot)?|powered (?:assistant|chat|support|agent)|helper|support agent)|virtual (?:assistant|agent)|chat ?bot|(?:assistant|chat|support) (?:is )?powered by (?:ai|artificial intelligence|gpt|openai|claude|gemini)|automated assistant|you are (?:chatting|talking) (?:with|to) (?:an? )?(?:ai|bot|virtual))\b/i;
