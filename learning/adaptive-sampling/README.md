# Adaptive Sampling Lab
Visual educational playground for fictional cumulative Reel-like counts. No Instagram account, API request, real scheduler, notification, AI credits or network. The synthetic reference is entirely known to the evaluator; the timer only sees a provider response at scheduled sample times. All results are computed in a browser, no prerecorded success metrics.

## Learn by trying
- Observe steady, sudden burst, delayed batches or missing data. Compare fixed 1/5/15/30-minute attempts with an adaptive timer.
- Modify the count-error target, observed-rate trigger or heartbeat cap. Inspect actual sample dots, causal held-value steps and the event-to-detection interval.
- Compare measured call counts, absolute errors, over-budget minutes and detection delay; inspect decision reason, actual elapsed rate, rolling median and MAD, and the complete reference table. Undefined/missing responses are not zero.

Heuristic: from consecutive valid reads compute Δcount/Δminutes, and retain five rates. Rate estimate max(1,current,median+2*MAD), budget divided by estimated rate then rounded down to one of 1/2/3/5/10/15/30 min, capped by 5/15/30 heartbeat. Rate above threshold or deviation above max(threshold,3 prior MADs) returns to 1 min. Shrink immediately for budget; expand by one interval after three stable observations. Missing retry 1 min resets stability, does not overwrite last valid reading; decreasing totals restart rate history. This is not a guarantee, an optimum, production code, or a reproduction of any published algorithm. Real APIs require their own authorization, limits and backoff.

181 minute marks across a 180-minute experiment. Count error compares last available read with fictional truth (no interpolation, no future inputs). Detection is first valid sample reaching the synthetic event's first changed count. Report delay including provider lag, missing read coverage and longest age since a valid read; no guarantee of provider freshness. Simulated batches are distinct from Meta's documented potential 48-hour Insights delay. No user data.

Primary reading: [NIST MAD](https://itl.nist.gov/div898/handbook/eda/section3/eda356.htm); [Algabroun & Håkansson adaptive sampling](https://link.springer.com/article/10.1007/s10922-024-09881-1); [Meta Insights limitations](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights). The research motivates adaptive collection, but this heuristic is simpler and was not calibrated to those datasets.

## Integration
Four runtime files + model/browser source tests + this README. Place in `learning/adaptive-sampling/` alongside shared navigation, text and session helper. Integrated as intermediate practice in the review candidate, with optional creator, student and builder guide links. Return and resume retain the guide, filters and shared larger-text preference only, not model results or completion. No production/public changes.

Tests: `node --test model.test.cjs`; run `CHROME_EXECUTABLE=/path/to/chrome python3 test_browser.py` from this directory with Playwright and Chrome available. Optional screenshots via ADAPTIVE_EVIDENCE outside runtime.
