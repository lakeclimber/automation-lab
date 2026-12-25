# DOM to JSON Lab

A free, no-account browser lesson inspired by the basic architecture of user-directed chat export. This is independent educational code using only six fictional messages. It does not access REXPORT source, real websites, user sessions, APIs, or private chats.

Open `index.html` with a local static web server, or a static Pages host. Start with three mounted messages, then load the remaining three. Experiment with selectors and download JSON. The fixture has a known total, unlike most real chat pages; never infer complete historical coverage merely from a successful DOM query or valid JSON.

The lab uses a scoped CSS query, textContent rather than injecting arbitrary HTML, stable synthetic IDs, explicit coverage fields, and a local download. An invalid selector or non-message match is rejected. Changing the selector or mounted messages invalidates an earlier result.

## What to learn next

1. HTML versus DOM: source markup is not always the same as the live tree.
2. CSS selectors and field extraction.
3. JavaScript arrays/objects versus JSON text, and how `JSON.parse`/ `JSON.stringify` relate.
4. Coverage, deduplication, and official exports versus a rendered snapshot.

No network access, automatic scraping, private source, extension permissions, or external dependencies. Only export data you have authorisation to access and retain.

## Browser checks

With Python Playwright and Chromium installed, run `python3 test_browser.py` from this directory. Set CHROME_EXECUTABLE to an existing Chrome/Chromium executable when needed. The test uses an isolated browser profile, a loopback server, blocks outbound requests, and writes QA screenshots. Tested 21 checks on Chrome, including partial/full coverage, JSON download, invalid selectors, no runtime errors, and responsive widths 320/390/768/1280.
