# Lakeclimber Automation Lab

**Johannes Wong · BSc (Hons) Agricultural Science at UTAR**

I see a problem. I build a solution. I want solutions to be simple and free, and to help other students build their own using free AI.

[**Personal portfolio and real project evidence**](https://lakeclimber.github.io/) · [LinkedIn](https://www.linkedin.com/in/johannes-wong-66ab38345/) · [Instagram](https://www.instagram.com/lakeclimber/)

## Start here: free interactive Learning Centre

[**Open the Learning Centre →**](https://lakeclimber.github.io/automation-lab/learning/)

Choose a guide for your goal, then explore nine browser-based playgrounds. Change inputs, see what happens, and learn from the result rather than answering exam-style questions. No account, paid AI, or real Instagram requests are required for the playgrounds.

| If you want to… | Try this |
|---|---|
| Understand how AI learns | [Explore AI foundations](https://lakeclimber.github.io/automation-lab/learning/learning-hub/) · [Train a tiny text model](https://lakeclimber.github.io/automation-lab/learning/tiny-ai/) |
| Collect and validate information | [Compare screenshots, DOM and API data](https://lakeclimber.github.io/automation-lab/learning/analytics-playground/) · [Build a workflow](https://lakeclimber.github.io/automation-lab/learning/project-builder/) · [Verify a backup](https://lakeclimber.github.io/automation-lab/learning/backup-restore/) |
| Test and improve a solution | [Sensor data](https://lakeclimber.github.io/automation-lab/learning/sensor-data/) · [Image model evaluation](https://lakeclimber.github.io/automation-lab/learning/image-model-evaluation/) · [Adaptive sampling](https://lakeclimber.github.io/automation-lab/learning/adaptive-sampling/) · [Compare two experiments](https://lakeclimber.github.io/automation-lab/learning/compare-experiments/) |

The labs use fictional examples, including simulated model predictions and analytics. The tiny text model trains in the page. Nothing in a fictional exercise proves the same result in a real deployment.

If you try a lab, useful feedback is the module, device/browser, what you tried, what you expected, and what happened. Please use fictional examples and do not include passwords, account IDs, or private data in public issues.

## Three problems, three tools

| Problem | What I built | Evidence and status |
|---|---|---|
| My viral chicken Reel wasn't being logged | Reel Logger: timestamped Python collection, data validation and a dashboard | **5,045,109 observed views** as of 23 Dec 2026, 17:53:13 MYT; 1,962 readings. Twenty gaps longer than three minutes remain unconnected. [Actual chart](reel-actual-views.png). Dated observation, not a live counter or forecast. |
| Useful messages were hard to organize for AI | REXPORT Plus: deliberate, user-selected local-first archive and export | [Published Chrome Web Store listing, v1.6.66](https://chromewebstore.google.com/detail/rexport-plus/ddfikpadidhiimlhbfjpmoefdjfimodo); clean-install and archive-preserving upgrade checks. Actual isolated offline test: [one selected synthetic chat document](rexport-selected-synthetic-chat.png) produced a [verified handoff](rexport-generated-synthetic-handoff.txt) with an unrelated document excluded. No provider submission. |
| Keeping original files searchable can mean paying for storage | Winnie Library: existing Mac + Telegram, local OCR and hash-based deduplication | **6,000+ original-file upload receipts verified**, 23 Dec 2026 snapshot. [Actual isolated chicken search](winnie-chicken-search.png) returned one verified match in a four-record demo catalogue. Byte-for-byte restore pilots passed; the full-device trial is ongoing and not every file has been independently restored. Designed without a new paid storage subscription or per-file AI charge, not a promise of unlimited storage. |

## Free AI tools I actually found useful

[Free AI Tools I Actually Found Useful](free-ai-tools.html) — Claude, Muse, Antigravity, DeepSeek, ChatGPT, Stitch, Gemini, NotebookLM, Teachable Machine, Flow, Ollama/Qwen, local OCR/Vision and There's An AI For That, with beginner exercises and free-tier limits/warnings.

Homepage: https://lakeclimber.github.io/automation-lab/ · Suggested topics: `local-first`, `automation`, `free-ai-tools`, `creator-analytics`, `data-validation` (repo metadata needs GitHub UI/API permission).

## Learn the method for free

Try the [optional browser debugging lesson](https://lakeclimber.github.io/automation-lab/#debugging-lab). Diagnose a synthetic counter reversal, compare the rejected reading with the verified source, and validate the repaired data before accepting it.

For the offline version, download [demo.py](demo.py) and [synthetic_views.csv](synthetic_views.csv) into the same folder and run:

```bash
python3 demo.py
```

The exercise uses only synthetic data, preserves missing intervals, and teaches validation and SHA-256 deduplication. It needs no paid AI, signup, network requests, or personal data.

No private conversations, private phone media, credentials, private extension source or raw account exports are included in this repository. The portfolio distinguishes actual results, isolated demos, and experimental prototypes.

## Verify a site change before publishing

Run these checks locally with Python 3 (no additional packages needed):

```sh
python3 -m unittest discover -s tests -v
python3 scripts/check_site.py
python3 demo.py
```

The site checker checks local HTML references, fragments, images (alt attribute and file presence), media posters, ordinary srcset paths, and duplicate IDs. It deliberately does not fetch external links, test full accessibility, or replace visual and deployment QA. The synthetic workshop checks the recorded time-series gaps and file-fingerprint example. The public-repository regression workflow runs on pull requests and main-branch changes, with read-only repository permissions and no scheduled jobs. If repository visibility changes to private, the job skips.
