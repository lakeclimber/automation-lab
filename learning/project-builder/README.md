# Build your first AI workflow
Project sandbox for the AI Playground at `learning/project-builder/`. This additional module is a draft candidate, not yet published. Its audience-guide links select the student, creator or business scenario; the generic entry defaults to student. The return link goes back to the parent audience hub.

## Objective
Teach **problem → input → choose a process → verify → output**, not a specific automation vendor and not the existing DOM/JSON or n8n tutorial. Learners choose a project, inspect clean versus tricky source data, select an AI-draft simulation or actual rule code, choose the kind of validation, connect adjacent visual nodes, run, inspect every claim, and repair unsupported output using evidence. Increasing levels: student source-checked notes; creator snapshot difference and missing versus zero; business FAQ/restock alert with threshold and unknown ETA.

The model is deterministic JavaScript. The AI option is clearly marked as a fictional possible draft, not live AI or statistical inference. The rule option actually extracts data, computes a cumulative view difference, or evaluates a stock threshold; the evidence check compares typed claims and derived values, not arbitrary prose. Format checks and skipped checks cannot mark output verified. A repaired result is supported only by this synthetic fixture, not proven real-world truth. Unknowns stay unknown; an unsupported invented forecast is omitted. No actual API, Instagram, personal data, accounts, scraping, network runtime, payment or automated submission.

## Try it
Run `python3 -m http.server 8000` from the repository root, then open `http://localhost:8000/learning/` and choose the project from a guide or the catalog. The direct module is `http://localhost:8000/learning/project-builder/`. The page keeps no personal records. Its Larger Text button shares the existing AI Playground sessionStorage preference key; controls can be operated with the keyboard and mobile layout is single-column.

## Reproduce checks
Use Node to run `node --test model.test.cjs`. With Python and Playwright installed, run `python3 test_browser.py`; optionally set CHROME_EXECUTABLE to the path of a local browser executable. Set SCREENSHOTS=1 only if screenshots of this synthetic prototype are wanted. Actual novice usability and physical mobile devices still need testing, as do all real integrations. Do not claim real account support.
