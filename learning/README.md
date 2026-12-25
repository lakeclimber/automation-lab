# AI Playground: learn by trying
Choose a route for children with a trusted adult, older adults, students, creators, business owners or technical builders. Then practise AI and data skills with three local, interactive playgrounds: six visual foundations, a tiny trained text classifier, and analytics extraction with fictional data. Optional questions are collapsed. Larger-text preferences and local progress stay in the browser; no account, model-service credit, or private records are required.

## Run locally
From this directory run `python3 -m http.server 8000` and open `http://localhost:8000`. External learning-resource links are optional and have their own access requirements. The analytics fixture is fictional; recorded OCR text and simulated API results are labeled; the tiny classifier actually trains on a small fictional data set.

## Reproduce the browser and model checks
Use Python with Playwright and an installed compatible Chromium. Set `CHROME_EXECUTABLE` to a local Chrome/Chromium executable if not using Playwright's default browser. Run `python3 test_routes.py`, `python3 learning-hub/test_visual.py`, `python3 tiny-ai/test_browser.py`, `python3 analytics-playground/test_browser.py`, and `node --test tiny-ai/model.test.cjs`. The suite does not need real accounts or make live API requests.

Automated browser and model tests are not a substitute for real-device and novice usability observations. Before live release ask a novice to choose a suitable audience route, identify an appropriate free tool, finish a visual exercise, explain actual versus simulated data, and return without losing the chosen route.
