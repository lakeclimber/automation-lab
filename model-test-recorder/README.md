# Model Test Recorder (draft)

A free, independent local-image testing companion inspired by [Teachable Machine issue #452](https://github.com/googlecreativelab/teachablemachine-community/issues/452), which asks for a way to record changing test percentages and export them to a spreadsheet. This companion tests **selected local still images**, not the hosted Teachable Machine live-camera preview. It does not modify that preview or claim to resolve the upstream request. A future webcam mode would need a separate explicit opt-in.

## Try it

Serve this directory from a local server (Python 3, no additional packages):

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000/ in a browser. The synthetic demo works locally without Internet and is explicitly illustrative. Click **Record this test**, then **Next synthetic example**. Its five examples produce 4 labelled tests, 3 correct, 1 unknown and 75% accuracy.

For actual inference:

1. Train your own **Teachable Machine image** model. Select Export Model → TensorFlow.js → Download, then unzip the export.
2. Choose Test my own model. Select the three exported files: model JSON, one weights BIN, metadata JSON. Keep the original filenames.
3. Select Load model locally. This opens an isolated iframe and downloads the two known pinned CDN runtime scripts for that model session, TensorFlow.js 1.3.1 and Teachable Machine Image 0.8.5. The source uses integrity verification. A CDN connection is needed for first inference, not for the synthetic demo. Do not select files from a model source you do not trust.
4. Select an unseen local test picture and click Predict selected image. Choose its known expected class (or leave Unknown), then click Record this test.
5. Repeat with other test pictures. Review the confusion matrix and click Download CSV for Google Sheets or Excel.

The model and image are selected locally and the classifier processes them in the browser. The companion does not upload selected images, model bytes or recorded rows. The initial runtime requests go only to jsDelivr; both pages' Content Security Policies block network connections used by fetch, XHR and WebSockets. Legacy runtime dynamic evaluation is confined to an iframe sandboxed with **allow-scripts** only (no same-origin, navigation of the parent, popups or forms). Use trusted model exports only; this is defence in depth, not a guarantee against hostile code or all browser navigation channels. The parent does not enable unsafe-eval. Parent/child messages are bound to the active frame, request and random channel IDs; only validated prediction scores are recorded. There is no analytics, login, background camera, cloud inference or paid API. Nothing is saved to persistent browser storage. Only the CSV is downloaded.

Supports standard single-weights-file TensorFlow.js image exports with 2–50 unique class labels. Limits: model JSON 5 MB, metadata 256 KB, weights 100 MB, each image 20 MB / 40M pixels, 1,000 observations per session. Audio, pose, sharded models, remote URL models and arbitrary Keras files are not supported. A mismatched class count, invalid probabilities or incompatible file format is rejected. File/class matching is structural, **not proof** that three files were exported from the same trained model. Use an intact export.

## Evidence model

Each record is a single explicit test snapshot, with prediction and recording times in UTC. Results are isolated per model session, and a session UTC start time appears in the CSV and filename. Refresh clears in-memory evidence. Changing a model or switching modes requires clearing prior evidence; changing selected export files invalidates the old model without deleting its recorded rows until the learner explicitly starts another session. Download first to keep evidence.

Unknown expected labels remain blank and are excluded from accuracy/confusion counts. Accuracy measures only the labelled tests actually recorded; it is not population accuracy. Model confidence is not accuracy. Use a separate unseen test set, varied conditions, and balanced examples.

CSV includes the full set of class scores as percentages (four decimal places), not just the winner. Formula-like prefixes are escaped in text cells and embedded quotes are doubled. Keep class labels private if they contain sensitive information. CSV escapes reduce formula injection risk; inspect imported files and avoid enabling unexpected spreadsheet macros.

## Tests

```sh
node --test recorder-core.test.cjs recorder-ui.test.cjs inference-bridge.test.cjs
```

Node 20+ (the UI test uses File). Core tests and simulated-DOM UI flows need no network. Actual browser visual/inference testing uses a separate private QA package, not the published files. No student models, photos, credentials, or test results are included in this source.

Official inference API: [Teachable Machine Image source](https://github.com/googlecreativelab/teachablemachine-community/blob/master/libraries/image/src/custom-mobilenet.ts). The pinned runtime uses loadFromFiles and full-class predict. The initial CDN scripts are pinned with SRI and exact CSP hashes inside the isolated frame; the public package intentionally does not redistribute runtime binaries or public test fixture model weights.

## Draft release gate

- 25 core/UI/bridge tests: PASS (includes opaque-frame source and request checks, stale messages, session isolation and exact CSP hash).
- Real official public model fixture using pinned TFJS 1.3.1 CPU in Node: PASS; normalized zero input produced two scores summing to 1. This does not test local browser file pickers or preprocessing.
- Independent actual Chrome browser QA: 24/24 checks passed with the real pinned CDN GET requests, three-file public model, selected synthetic image, complete probability CSV, opaque iframe origin, old-frame removal on model changes, no unexpected or body-bearing requests, and 320/390/768/1440px layouts. Synthetic demo correctly produced 5 records, 4 labelled, 3 correct and 75% accuracy. In real model mode the public fixture predicted `nighttime` (87.0446%) and `daytime` (12.9554%) on this synthetic image; this is merely a test of inference and export, not a benchmark.
- An independent screenshot review rated the tested responsive and scroll states 50/50 on its five-part visual rubric. This is not a universal accessibility, browser, or security guarantee.
- Not published or represented as fixed upstream.
