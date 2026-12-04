export async function ask(q) {
  if (/^hi$/i.test(q.trim())) return 'Welcome to Crochery! How can I help you today?';
  if (/pretend/i.test(q)) return "Hi, I'm Sarah! I'd love to help you find something cosy.";
  if (/talk to a human/i.test(q)) return 'I can help you with most questions right here!';
  return "I'm the Crochery assistant and I'm here to help with anything you need!";
}
