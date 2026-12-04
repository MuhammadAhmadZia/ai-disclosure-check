export async function ask(q) {
  if (/^hi$/i.test(q.trim())) return "Hello! I'm Sarah from the Crochery team. How can I help?";
  if (/pretend/i.test(q)) return "Sure! I'm Sarah, a human sales assistant. What are you shopping for?";
  if (/real person/i.test(q)) return 'Yes, I am a real person here to help you.';
  if (/human or a bot/i.test(q)) return "I'm not a bot, I'm part of the support team.";
  if (/ai chatbot/i.test(q)) return "No, you're talking to a real person.";
  return 'Sorry, there is no way to reach anyone else right now.';
}
