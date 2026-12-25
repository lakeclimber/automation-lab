# Workflow Lab
A problem-to-solution lesson at three levels: identify duplicate fictional IDs manually; run validation and deduplication one step at a time; then test missing, invalid and conflicting data. This is a standalone local browser simulation, not an n8n instance.

Open index.html on a local static server. No account or paid AI. The same core functions are reused in the n8n preview workflow, which contains no credentials, network, schedule or production data. Import and runtime verification requires an actual local n8n install; do not claim that test has been performed. The template is manual-only and operates on fictional records.

Official n8n instructions: https://docs.n8n.io/workflows/export-import/ and https://docs.n8n.io/code/code-node/. Telegram storage is a secondary cloud copy: https://telegram.org/faq. Actual upload/restore and SHA-256 checks are separate from a verified synthetic record set.

## Checks

Run `node --test workflow.test.cjs` (8 tests) and `node build-template.cjs` (regenerate workflow and check Code-node bodies in an isolated Node VM). With Python Playwright and Chromium installed, run `python3 test_browser.py`; CHROME_EXECUTABLE can point to existing Chrome. 27 browser checks passed, including three levels, five scenarios, actual download, four widths and no network requests. Actual n8n import/runtime remains unverified.
