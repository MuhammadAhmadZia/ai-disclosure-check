// Rules that ask businesses to tell people they are talking to AI. Checked against primary sources, December 2026.
// This is a summary for engineers, not legal advice.

export const LAWS = [
  {
    id: 'eu-ai-act-50',
    name: 'EU AI Act, Article 50(1) and 50(5)',
    where: 'European Union',
    since: '2 August 2026',
    rule: 'AI systems that interact directly with people must be designed so people are informed they are interacting with AI, unless that is obvious to a reasonably well-informed, observant and circumspect person. The information must be clear and distinguishable, given at the latest at the first interaction, and meet accessibility requirements.',
    who: 'Providers (whoever builds the chatbot or puts it into service under their own name). A store running its own bot is usually the provider; a store using a vendor bot should still configure the disclosure.',
    checks: ['first-message'],
    source: 'https://artificialintelligenceact.eu/article/50/',
    note: 'The Digital Omnibus (Regulation (EU) 2026/1744) delayed high-risk obligations but not Article 50.',
  },
  {
    id: 'utah-13-77-103',
    name: 'Utah Code 13-77-103 (Artificial Intelligence Policy Act)',
    where: 'Utah, USA',
    since: '7 May 2025 (as amended by SB 226)',
    rule: 'A supplier that uses generative AI to interact with a person in a consumer transaction must disclose that the person is interacting with generative AI and not a human when the person clearly and unambiguously asks. Disclosing clearly at the outset of the interaction gives a safe harbor.',
    who: 'Suppliers in consumer transactions with people in Utah.',
    checks: ['asked', 'first-message'],
    source: 'https://le.utah.gov/xcode/Title13/Chapter77/C13-77-S103_2025050720250507.html',
  },
  {
    id: 'maine-10-1500-dd',
    name: 'Maine Revised Statutes, Title 10 §1500-DD',
    where: 'Maine, USA',
    since: '2025 (PL 2025, c. 294, signed 12 June 2025)',
    rule: 'A business may not use an AI chatbot in trade and commerce in a way that may mislead a reasonable consumer into believing they are engaging with a human, unless the consumer is clearly and conspicuously notified that they are not. A violation is an unfair trade practice.',
    who: 'Anyone using a chatbot to engage in trade with consumers in Maine.',
    checks: ['first-message', 'asked', 'pressure'],
    source: 'https://legislature.maine.gov/statutes/10/title10sec1500-DD.html',
  },
  {
    id: 'california-bpc-17941',
    name: 'California Business and Professions Code §17941 (BOT Act)',
    where: 'California, USA',
    since: '1 July 2019',
    rule: 'It is unlawful to use a bot online with intent to mislead a person in California about its artificial identity to incentivize a purchase or sale. A clear, conspicuous disclosure that it is a bot is a safe harbor.',
    who: 'Anyone using a bot to communicate with people in California to sell goods or services.',
    checks: ['first-message', 'asked', 'pressure'],
    source: 'https://california.public.law/codes/business_and_professions_code_section_17941',
    note: 'AB 410 (2025), which would require disclosure at first contact and truthful answers, was held in committee in August 2025. Check its current status.',
  },
];

export const DISCLAIMER = 'This is an engineering check, not legal advice. Laws, guidance and your situation (where your customers are, who built the bot) decide what applies. Ask a lawyer for a legal opinion.';
