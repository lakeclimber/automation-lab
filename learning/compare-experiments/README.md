# Compare two experiments

An interactive fictional paired comparison of two video hooks for a toy/ramp clip. No actual video, viewers, recordings, user data, Instagram, AI API, uploads or schedule. This is an original deterministic simulation, not a randomized experiment in social media and not a model of how humans actually respond. It uses the same underlying synthetic draw for A/B within each trial/viewer index; shared seed, sample size, repeats and aligned conditions make the intended hook comparison transparent.

## Three steps
1. **Control**: choose the question or action hook in side-by-side conditions, and deliberately vary B's length or audience. The design flags confounds and identical conditions. Match other conditions.
2. **Repeat**: choose 1/3/6/12 trials, 20/40/80 hypothetical viewers, and one of three reproducible seeds. Simulate an unavailable B result or no retention in the first trial. Missing is null, genuine zero is measured. Means and paired differences use only complete pairs; all raw trials remain visible, and coverage is reported.
3. **Interpret**: view measured rates, paired differences and observed range (descriptive, not confidence interval). Compare both audience scenarios using identical settings apart from shared audience. Default seed 11, 6 trials of 40, equal duration: question-curious A=56.25%, B=31.25%, paired delta B−A=−25pp; motion-curious A=31.25%, B=56.25%, delta +25pp. These are artificial programmed preferences, not generalizable. Report both samples, avoid cherry-picking. A larger mean does not mean universal winner.

The toy probability depends on chosen hook/audience interaction, duration, and shared trial-level variation: base .45, preferred hook +.16 or other −.12, 6s +.03 or 10s −.12, plus bounded shared variation from deterministic 32-bit mixer. A zero fixture sets both probabilities to 0 on first trial; an unavailable B trial is masked null without altering other outcomes. Count retained by comparison of each paired uniform draw against probability. Pairwise mean difference is B minus A; range is observed min and max paired difference; no p values, effects in real life, or fabricated significance. For a fixed shared audience and matched duration, the toy probabilities are ordered and the viewer draws are shared. New seeds, sample sizes and repetitions can change effect extent or tie but cannot reverse its direction. Real independent samples can reverse due to sampling fluctuation. Changing audience can reverse the contrast (a programmed interaction, not sampling uncertainty). A controlled change in this model illustrates its own programmed mechanism only; real experiment design needs suitable random assignment, outcomes, balance and review. Observational associations are not causal evidence.

References:
- [NIST: design of experiments](https://www.itl.nist.gov/div898/handbook/pri/section1/pri11.htm)
- [NIST: randomization, balance, replication](https://www.itl.nist.gov/div898/handbook/pri/section3/pri331.htm)
- [NIST: one factor at a time and interaction limitations](https://www.itl.nist.gov/div898/handbook/pri/section2/pri212.htm)
- [Penn State: observational and experimental studies](https://online.stat.psu.edu/stat502/Lesson01)

## Integration
Four runtime files, README and two test sources. Place in `learning/compare-experiments/` alongside existing shared nav/accessibility/session assets. The previously planned compare-experiments ID is now available in the integrated nine-module review candidate, at Build/Advanced with optional student, creator and builder recommendations. The session helper records only the local module path, not results or completion; all guide, filter and larger-text settings persist in the same tab. No physical phone or novice or screen-reader testing claimed.

Tests: `node --test model.test.cjs`. `CHROME_EXECUTABLE=/path/to/chrome python3 test_browser.py` with Playwright, from this module. Optional screenshots with `COMPARE_EVIDENCE` pointing outside runtime.
