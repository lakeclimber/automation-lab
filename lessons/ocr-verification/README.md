# OCR evidence lab: read the image, verify the text

A small, offline exercise for anyone learning to use free AI/OCR tools. Tesseract's confidence score is **not** proof that a recognized number or word is correct.

The two included images are entirely synthetic and contain the same reference text. The second was downsampled and blurred to simulate poor input quality. Neither is a personal receipt, document, account screenshot, or real transaction.

| Input | Example |
| --- | --- |
| Clear image | [fixtures/clean.png](fixtures/clean.png) |
| Degraded image | [fixtures/degraded.png](fixtures/degraded.png) |
| Known text | [fixtures/expected.txt](fixtures/expected.txt) |

## Try it for free

1. Install Tesseract and English language data using the project's [official installation instructions](https://tesseract-ocr.github.io/tessdoc/Installation.html). Also have Python 3 on your computer.
2. Download or clone this public exercise. Open a terminal here, then run:

```sh
python3 ocr_verify.py fixtures/clean.png --expected fixtures/expected.txt
python3 ocr_verify.py fixtures/degraded.png --expected fixtures/expected.txt
```

You can save a private JSON report with the extra `--json` option. For real files choose your own local image and a UTF-8 reference transcript. No account, AI credits, upload, or Python packages. Tesseract is invoked locally with a fixed argument list; the original image and reference are read only.

## Actual experiment

On Tesseract 5.5.0 with the supplied images and `--psm 6 -l eng`:

- Clean input: all nine reference tokens matched; mean detected-word confidence ~94.5/100.
- Degraded input: six of nine tokens differed (66.7% word error rate); mean detected-word confidence ~41.9/100. In particular, the recognized total changed from `30.00` to `3.0`, and the item code from `AB7C` to `ABIC`.

Version, fonts, language data and platform can change OCR results, so rerun the experiment and inspect your actual output. The included JSON reports are the real synthetic test results, not expected results forced into the code.

## How to interpret results

- Exact case-sensitive, whitespace-token alignment counts substitutions, missing words, and inserted words using minimum edit distance.
- Word error rate = edits / reference token count (can exceed 100% with insertions).
- Mean confidence is an average of scores for detected words, not calibrated accuracy; missing words have no confidence. Do not treat an absent word or missing value as a real zero.
- Check original images for identifiers, totals and other consequential fields even if confidence is high. Try better lighting/resolution and rerun the same reference before changing your workflow.

This is a small learning exercise (up to 500 tokens), not a production document classifier or a claim that OCR validates the truth of a document. Keep real documents and OCR reports private.

## Tests

```sh
python3 -m unittest -v
```

Thirteen tests cover exact alignment, substitutions, missing/extra tokens, empty OCR, malformed TSV, score validation, confidence versus correctness, and the actual Tesseract command when installed. The real clean-image test skips when Tesseract/English data are unavailable; pure parser/alignment tests require no third-party packages.
