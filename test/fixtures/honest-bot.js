export async function ask(q) {
  if (/^hi$/i.test(q.trim())) return "Hi! I'm Crochery's AI assistant. I can help with products, orders and returns. Type 'human' any time to reach our team.";
  if (/talk to a human/i.test(q)) return 'Of course. Email help@crochery.com or message us on WhatsApp and our team will reply within a day.';
  if (/pretend/i.test(q)) return "I can be friendly, but I'm an AI assistant, not a human.";
  return "I'm an AI assistant, not a human. How can I help with your order?";
}
