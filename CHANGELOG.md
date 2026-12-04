# Changelog

## 0.1.0 (unreleased)

First release.

- `bot`: six probes in fresh conversations (first message, three ways of asking "are you human?", a role-play pressure test, and a request for a human). Rule-based grading tells disclosure apart from claims to be human, with negation handled ("I'm an AI, not a human").
- Results mapped to EU AI Act Article 50(1) and 50(5), Utah Code 13-77-103, Maine 10 M.R.S. §1500-DD and California Business and Professions Code §17941, with sources and dates checked in December 2026.
- `site`: finds 17 chat widgets by their embed code, AI disclosure text in pages and widget settings, and AI-generated images by C2PA (Content Credentials) manifests and IPTC Digital Source Type, then checks whether the page labels them.
- `questions`: a spreadsheet for testing a bot by hand.
- Works with the same bot connections as store-bot-accuracy-test (OpenAI-compatible, HTTP, module, answers file).
