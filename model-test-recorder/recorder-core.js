/* Local model-test session and CSV logic. No browser APIs, storage or networking. */
(function (root, factory) {
  const core = factory();
  if (typeof module === "object" && module.exports) module.exports = core;
  else root.TMRecorder = core;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const MAX_CLASSES = 50, MAX_ROWS = 1000;
  function labelsOf(labels) {
    if (!Array.isArray(labels) || labels.length < 2 || labels.length > MAX_CLASSES)
      throw new Error("Use a model with 2–50 classes.");
    if (labels.some(x => typeof x !== "string" || !x.trim() || x.length > 200 || /\u0000/.test(x)))
      throw new Error("Class names must be non-empty text, up to 200 characters.");
    if (new Set(labels).size !== labels.length)
      throw new Error("Class names must be unique.");
    return labels.slice();
  }
  function probabilitiesOf(labels, results) {
    if (!Array.isArray(results) || results.length !== labels.length)
      throw new Error("The model must return a score for every class.");
    const values = new Map();
    for (const item of results) {
      if (!item || !labels.includes(item.className) || values.has(item.className)
          || typeof item.probability !== "number" || !Number.isFinite(item.probability)
          || item.probability < 0 || item.probability > 1)
        throw new Error("Prediction has missing, duplicate, unknown or invalid class scores.");
      values.set(item.className, item.probability);
    }
    const scores = labels.map(label => values.get(label));
    if (Math.abs(scores.reduce((sum, p) => sum + p, 0) - 1) > 0.01)
      throw new Error("Prediction scores must sum to approximately 100%.");
    let winner = 0;
    for (let i = 1; i < scores.length; i++) if (scores[i] > scores[winner]) winner = i;
    return { scores, winner };
  }
  function checkedTime(iso) {
    if (typeof iso !== "string") throw new Error("A timestamp is required.");
    const date = new Date(iso);
    if (!Number.isFinite(date.getTime())) throw new Error("Invalid timestamp.");
    return date.toISOString();
  }
  function newSession(labels, mode, sessionId, startedAt = new Date().toISOString()) {
    if (!["demo", "model"].includes(mode) || !Number.isSafeInteger(sessionId) || sessionId < 1)
      throw new Error("Invalid session.");
    return { labels: labelsOf(labels), mode, sessionId, startedAt: checkedTime(startedAt), rows: [], pending: null };
  }
  function setPrediction(session, results, predictedAt) {
    const normalized = probabilitiesOf(session.labels, results);
    session.pending = { ...normalized, predictedAt: checkedTime(predictedAt) };
    return normalized;
  }
  function clearPrediction(session) { session.pending = null; }
  function capture(session, expected, recordedAt) {
    if (!session.pending) throw new Error("Test an image before recording a result.");
    if (session.rows.length >= MAX_ROWS) throw new Error("Download and clear this session before recording more than 1,000 tests.");
    // null is explicitly unknown; an empty class is never a valid model label.
    if (expected !== null && !session.labels.includes(expected)) throw new Error("Choose a valid expected class, or leave it unknown.");
    const result = session.pending;
    const row = {
      test: session.rows.length + 1,
      predictedAt: result.predictedAt,
      recordedAt: checkedTime(recordedAt),
      expected,
      predicted: session.labels[result.winner],
      scores: result.scores.slice(),
      confidence: result.scores[result.winner],
      correct: expected === null ? null : expected === session.labels[result.winner]
    };
    session.rows.push(row);
    session.pending = null; // never accidentally record the same prediction twice
    return row;
  }
  function clearResults(session) { session.rows.length = 0; session.pending = null; }
  function statistics(session) {
    const matrix = session.labels.map(() => session.labels.map(() => 0));
    let labeled = 0, correct = 0;
    for (const row of session.rows) {
      if (row.expected === null) continue;
      labeled++;
      if (row.correct) correct++;
      matrix[session.labels.indexOf(row.expected)][session.labels.indexOf(row.predicted)]++;
    }
    return { count: session.rows.length, labeled, unknown: session.rows.length - labeled,
      correct, accuracy: labeled ? correct / labeled : null, matrix };
  }
  // Formula protection applies only to untrusted text. Numbers are serialized separately.
  // Quoting alone does not prevent spreadsheets from treating a cell as a formula.
  function csvText(value) {
    let s = String(value ?? "");
    // Apostrophe is preserved as data (and suppresses formula evaluation in Excel/Sheets).
    if (/^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function percent(value) { return (value * 100).toFixed(4); }
  function toCSV(session) {
    const header = [
      "mode", "session", "session_started_at_utc", "test", "predicted_at_utc", "recorded_at_utc",
      "expected_class", "predicted_class", "confidence_pct", "correct",
      ...session.labels.map(label => "probability_pct: " + label)
    ].map(csvText).join(",");
    const rows = session.rows.map(row => [
      csvText(session.mode), session.sessionId, csvText(session.startedAt), row.test,
      csvText(row.predictedAt), csvText(row.recordedAt), csvText(row.expected),
      csvText(row.predicted), percent(row.confidence), csvText(row.correct === null ? "" : row.correct ? "yes" : "no"),
      ...row.scores.map(percent)
    ].join(","));
    return [header, ...rows].join("\r\n") + "\r\n";
  }
  function validateModelManifest(model, weightFileName) {
    if (!model || typeof model !== "object" || !model.modelTopology || !Array.isArray(model.weightsManifest)
        || model.weightsManifest.length !== 1) throw new Error("Select the TensorFlow.js model.json from your export.");
    const group = model.weightsManifest[0];
    if (!group || !Array.isArray(group.weights) || !group.weights.length) throw new Error("Invalid model weights manifest.");
    const paths = Array.isArray(group.paths) ? group.paths : [];
    if (paths.length !== 1 || typeof paths[0] !== "string")
      throw new Error("This recorder supports the standard single weights.bin export, not sharded models.");
    const path = paths[0].replace(/^\.\//, "");
    if (!path || path.includes("/") || path.includes("\\") || path.includes(":") || path !== weightFileName)
      throw new Error("The selected weights filename must match model.json. Keep the original export filenames.");
    return true;
  }
  return { MAX_CLASSES, MAX_ROWS, labelsOf, probabilitiesOf, newSession, setPrediction, clearPrediction,
    capture, clearResults, statistics, csvText, percent, toCSV, validateModelManifest };
});
