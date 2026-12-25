/* Local UI. The only external resources are opt-in, pinned inference runtimes. */
(() => {
  "use strict";
  const C = window.TMRecorder;
  const $ = id => document.getElementById(id);
  const LABELS = ["Leaf", "Stone", "Paper"];
  const EXAMPLES = [
    { title: "Leaf, evenly lit", expected: "Leaf", scores: [.83, .11, .06] },
    { title: "Stone, against a plain background", expected: "Stone", scores: [.06, .9, .04] },
    { title: "Leaf, unusual lighting (confidently wrong)", expected: "Leaf", scores: [.18, .79, .03] },
    { title: "Paper, new background", expected: "Paper", scores: [.1, .21, .69] },
    { title: "Unlabelled image", expected: null, scores: [.46, .39, .15] }
  ];
  let session = null, sessionId = 0, generation = 0, imageGeneration = 0, activeMode = "demo";
  let demoIndex = -1, model = null, modelLoading = false;
  let imageURL = null, imageReady = false, predicting = false;

  function element(tag, value, className) {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = String(value);
    if (className) node.className = className;
    return node;
  }
  function status(message, error = false) {
    $("status").textContent = message;
    $("status").classList.toggle("error", error);
  }
  const now = () => new Date().toISOString();
  function disposeModel(value) {
    if (value) value.dispose();
  }
  function revokeImage() {
    imageGeneration++;
    if (imageURL) URL.revokeObjectURL(imageURL);
    imageURL = null; imageReady = false; predicting = false;
    $("preview").removeAttribute("src");
    $("preview").hidden = true;
    $("imageFile").value = "";
  }
  function invalidatePrediction() {
    if (session) C.clearPrediction(session);
    $("expected").value = "";
  }
  function newSession(labels, mode) {
    $("downloadStatus").textContent = "";
    session = C.newSession(labels, mode, ++sessionId);
    $("expected").replaceChildren(new Option("Unknown or not labelled", ""));
    for (const label of labels) $("expected").append(new Option(label, label));
  }
  function emptySession() {
    $("downloadStatus").textContent = "";
    session = null;
    $("expected").replaceChildren(new Option("Unknown or not labelled", ""));
  }
  function allowDiscard() {
    return !session || !session.rows.length ||
      window.confirm("Start a fresh session? Recorded results will be cleared. Download the CSV first if you want to keep them.");
  }
  function showMode(mode) {
    $("demoPane").hidden = mode !== "demo";
    $("modelPane").hidden = mode !== "model";
    $("demoMode").classList.toggle("primary", mode === "demo");
    $("modelMode").classList.toggle("primary", mode === "model");
    $("demoMode").setAttribute("aria-pressed", String(mode === "demo"));
    $("modelMode").setAttribute("aria-pressed", String(mode === "model"));
    $("modeBadge").textContent = mode === "demo" ? "Synthetic demo · illustrative data" : "Local image model · real inference";
  }
  function switchMode(mode) {
    if (activeMode === mode) return;
    if (!allowDiscard()) return;
    generation++;
    modelLoading = false;
    disposeModel(model); model = null;
    revokeImage();
    $("imagePane").hidden = true;
    activeMode = mode;
    showMode(mode);
    if (mode === "demo") {
      newSession(LABELS, "demo"); demoIndex = -1;
      nextDemo();
    } else {
      emptySession(); $("modelState").textContent = "No model loaded. Select the three export files.";
      status("Model mode: select your exported model files. No test images will be uploaded.");
      render();
    }
  }
  function nextDemo() {
    if (activeMode !== "demo" || !session) return;
    if (session.pending && !window.confirm("Discard this unrecorded synthetic prediction?")) return;
    demoIndex = (demoIndex + 1) % EXAMPLES.length;
    const example = EXAMPLES[demoIndex];
    $("demoExample").replaceChildren(element("strong", "Example " + (demoIndex + 1) + " of " + EXAMPLES.length), element("br"), document.createTextNode(example.title));
    C.setPrediction(session, LABELS.map((className, i) => ({ className, probability: example.scores[i] })), now());
    $("expected").value = example.expected ?? "";
    status("Synthetic example ready. Record it to see how the results change.");
    render();
  }
  async function chooseModel() {
    if (activeMode !== "model" || modelLoading) return;
    const modelFile = $("modelFile").files[0], weights = $("weightsFile").files[0], metadata = $("metadataFile").files[0];
    if (!modelFile || !weights || !metadata) { status("Choose all three export files before loading.", true); return; }
    if (modelFile.size > 5_000_000 || metadata.size > 256_000 || weights.size > 100_000_000) {
      status("The files exceed this recorder's size limits (model JSON 5 MB, metadata 256 KB, weights 100 MB).", true); return;
    }
    if (!allowDiscard()) return;
    const current = ++generation;
    disposeModel(model); model = null;
    revokeImage(); emptySession();
    $("imagePane").hidden = true;
    modelLoading = true; $("modelState").textContent = "Checking the local export and loading inference runtime…";
    render();
    try {
      const manifest = JSON.parse(await modelFile.text());
      const meta = JSON.parse(await metadata.text());
      C.validateModelManifest(manifest, weights.name);
      const labels = C.labelsOf(meta.labels);
      if (activeMode !== "model" || current !== generation) return;
      const bridge = new window.TMInference.Bridge(window, document);
      model = bridge;
      const loaded = await bridge.load(modelFile, weights, metadata);
      if (activeMode !== "model" || current !== generation || model !== bridge) { bridge.dispose(); return; }
      const actual = C.labelsOf(loaded.labels);
      if (loaded.count !== labels.length || actual.length !== labels.length || actual.some((label, i) => label !== labels[i]))
        throw new Error("The model and metadata class sets do not match. Select files from the same export.");
      newSession(labels, "model");
      $("modelState").textContent = "Model loaded locally · " + labels.length + " classes. Choose a test image.";
      $("imagePane").hidden = false;
      status("The model is ready. Choose an unseen image, predict it, then record the expected label if you know it.");
    } catch (err) {
      if (current === generation) {
        disposeModel(model); model = null;
        $("modelState").textContent = "No model loaded.";
        status(err && err.message ? err.message : "Could not load this image model.", true);
      }
    } finally {
      if (current === generation) { modelLoading = false; render(); }
    }
  }
  function modelFilesChanged() {
    if (activeMode !== "model" || !model) return;
    generation++;
    revokeImage(); invalidatePrediction();
    $("imagePane").hidden = true;
    $("modelState").textContent = "Selected files changed. The recorded rows still belong to the previous model. Download them, then click Load model locally to start a new session.";
    disposeModel(model); model = null;
    status("Load the newly selected export before testing it."); render();
  }
  function chooseImage() {
    // Invalidate any pending prediction immediately; the decode callback is
    // tied to this image generation and cannot update state after a change.
    const file = $("imageFile").files[0];
    if (imageURL) URL.revokeObjectURL(imageURL);
    imageURL = null; imageReady = false; predicting = false;
    const imgVersion = ++imageGeneration;
    const active = generation;
    invalidatePrediction();
    $("preview").hidden = true;
    $("preview").removeAttribute("src");
    render();
    if (!file || !model) return;
    if (!file.type.startsWith("image/") || file.size > 20_000_000) {
      status("Choose an image file smaller than 20 MB.", true); return;
    }
    imageURL = URL.createObjectURL(file);
    $("preview").src = imageURL;
    $("preview").decode().then(() => {
      if (active !== generation || imgVersion !== imageGeneration) return;
      const img = $("preview");
      if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth * img.naturalHeight > 40_000_000) {
        status("This image is too large (maximum 40 million pixels). Choose a smaller image.", true);
        return;
      }
      imageReady = true; img.hidden = false;
      status("Local test image ready. Click Predict."); render();
    }).catch(() => {
      if (active === generation && imgVersion === imageGeneration) { status("This image could not be decoded.", true); render(); }
    });
  }
  async function predictImage() {
    if (activeMode !== "model" || !model || !session || !imageReady || predicting) return;
    if (session.pending && !window.confirm("Discard the unrecorded prediction and test again?")) return;
    const active = generation, imgVersion = imageGeneration, activeModel = model;
    invalidatePrediction();
    predicting = true; render(); status("Predicting the selected image locally…");
    try {
      const result = await activeModel.predict($("imageFile").files[0]);
      if (active !== generation || imgVersion !== imageGeneration || activeModel !== model) return;
      C.setPrediction(session, result, now());
      status("Prediction ready. Choose the expected class if known, then record.");
    } catch (err) {
      if (active === generation && imgVersion === imageGeneration)
        status(err && err.message ? err.message : "Prediction failed.", true);
    } finally {
      if (active === generation && imgVersion === imageGeneration) { predicting = false; render(); }
    }
  }
  function record() {
    if (!session) return;
    try {
      C.capture(session, $("expected").value || null, now());
      $("expected").value = "";
      status("Test recorded. Continue with another example or export your evidence.");
      render();
    } catch (err) { status(err.message, true); }
  }
  function reset() {
    if (!session || !window.confirm("Clear recorded results and the current prediction?")) return;
    // Invalidate a prediction that may still be computing. The selected image stays ready.
    if (predicting) { imageGeneration++; predicting = false; }
    C.clearResults(session);
    $("expected").value = "";
    status("Recorded results cleared."); render();
  }
  function downloadCSV() {
    if (!session || !session.rows.length) return;
    const blob = new Blob(["\uFEFF", C.toCSV(session)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob), a = element("a");
    a.href = url; a.download = "model-tests-" + session.startedAt.replace(/[:.]/g, "-") + "-session-" + session.sessionId + ".csv";
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $("downloadStatus").textContent = "CSV download prepared. Check your downloads.";
    status("CSV download prepared. Keep it private if your class labels reveal personal information.");
  }
  function renderScores() {
    const target = $("scores"); target.replaceChildren();
    const pred = session && session.pending;
    if (!pred) {
      $("predictionSummary").textContent = "No unrecorded prediction.";
      return;
    }
    const top = session.labels[pred.winner];
    $("predictionSummary").replaceChildren(element("strong", top, "winner"), document.createTextNode(" is the top class."));
    session.labels.forEach((label, index) => {
      const score = element("div", undefined, "score");
      const head = element("div", undefined, "score-head");
      head.append(element("span", label, "score-name"), element("span", (pred.scores[index] * 100).toFixed(1) + "%"));
      const track = element("div", undefined, "track");
      const fill = element("div", undefined, "fill");
      fill.style.width = (pred.scores[index] * 100) + "%";
      track.setAttribute("aria-hidden", "true"); track.append(fill); score.append(head, track); target.append(score);
    });
  }
  function renderMatrix(stats) {
    const target = $("matrix"); target.replaceChildren();
    if (!session) { target.append(element("p", "Load a model or start the demo to see a matrix.", "help")); return; }
    const table = element("table");
    table.setAttribute("aria-label", "Confusion matrix, expected class by predicted class");
    const header = element("tr");
    header.append(element("th", "Expected ↓ / Predicted →"));
    for (const label of session.labels) { const th = element("th", label); th.scope = "col"; header.append(th); }
    const thead = element("thead"); thead.append(header); table.append(thead);
    const tbody = element("tbody");
    session.labels.forEach((label, i) => {
      const row = element("tr"), th = element("th", label); th.scope = "row"; row.append(th);
      stats.matrix[i].forEach((n, j) => row.append(element("td", n, i === j ? "diag" : undefined)));
      tbody.append(row);
    });
    table.append(tbody); target.append(table);
  }
  function renderRows() {
    const head = $("recordHead"), body = $("recordRows"); head.replaceChildren(); body.replaceChildren();
    const row = element("tr");
    for (const label of ["#", "Expected", "Predicted", "Confidence", "Result"]) {
      const th = element("th", label); th.scope = "col"; row.append(th);
    }
    head.append(row);
    if (!session || !session.rows.length) {
      const tr = element("tr"), td = element("td", "No tests recorded."); td.colSpan = 5; tr.append(td); body.append(tr);
      return;
    }
    for (const item of session.rows.slice(-100).reverse()) {
      const tr = element("tr");
      tr.append(element("td", item.test), element("td", item.expected ?? "Unknown"), element("td", item.predicted),
        element("td", (item.confidence * 100).toFixed(1) + "%"),
        element("td", item.correct === null ? "Unlabelled" : item.correct ? "Correct" : "Incorrect", item.correct === null ? undefined : item.correct ? "good" : "bad"));
      body.append(tr);
    }
  }
  function render() {
    const stats = session ? C.statistics(session) : { count: 0, labeled: 0, unknown: 0, correct: 0, accuracy: null };
    $("count").textContent = stats.count; $("labeled").textContent = stats.labeled;
    $("correct").textContent = stats.correct; $("accuracy").textContent = stats.accuracy === null ? "—" : (stats.accuracy * 100).toFixed(1) + "%";
    $("sessionBadge").textContent = session ? "Session " + session.sessionId : "No active session";
    $("unknownNote").textContent = stats.count ? stats.unknown + " unlabelled test(s), excluded from accuracy." + (stats.count > 100 ? " Latest 100 shown; CSV contains all tests." : "") : "No tests recorded.";
    renderScores(); renderMatrix(stats); renderRows();
    $("record").disabled = !session || !session.pending || session.rows.length >= C.MAX_ROWS;
    $("clearPending").disabled = !session || !session.pending;
    $("expected").disabled = !session || !session.pending;
    $("download").disabled = !session || !session.rows.length;
    $("reset").disabled = !session || (!session.rows.length && !session.pending);
    $("loadModel").disabled = modelLoading;
    $("predictImage").disabled = predicting || !model || !imageReady;
    for (const id of ["modelFile", "weightsFile", "metadataFile"]) $(id).disabled = modelLoading;
  }
  $("demoMode").addEventListener("click", () => switchMode("demo"));
  $("modelMode").addEventListener("click", () => switchMode("model"));
  $("nextDemo").addEventListener("click", nextDemo);
  $("loadModel").addEventListener("click", chooseModel);
  for (const id of ["modelFile", "weightsFile", "metadataFile"]) $(id).addEventListener("change", modelFilesChanged);
  $("imageFile").addEventListener("change", chooseImage);
  $("predictImage").addEventListener("click", predictImage);
  $("record").addEventListener("click", record);
  $("clearPending").addEventListener("click", () => { invalidatePrediction(); status("Unrecorded result discarded."); render(); });
  $("reset").addEventListener("click", reset);
  $("download").addEventListener("click", downloadCSV);
  showMode("demo"); newSession(LABELS, "demo"); nextDemo();
})();
