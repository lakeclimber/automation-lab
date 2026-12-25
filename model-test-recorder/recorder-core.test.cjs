const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./recorder-core.js');
const T = '2026-01-01T12:00:00Z';
const R = '2026-01-01T12:00:01Z';
const labels = ['Leaf', 'Stone'];
const scores = [{className:'Leaf', probability:.7},{className:'Stone', probability:.3}];
const session = () => C.newSession(labels, 'demo', 1, T);
function rec(s, expected, prediction=scores) {
  C.setPrediction(s, prediction, T); return C.capture(s, expected, R);
}
test('new session has no evidence or accuracy', () => {
  const s = session();
  assert.deepEqual(C.statistics(s),{count:0,labeled:0,unknown:0,correct:0,accuracy:null,matrix:[[0,0],[0,0]]});
  assert.throws(()=>C.capture(s,'Leaf',R), /before recording/);
});
test('class labels reject duplicate, empty, nonstring and excessive values', () => {
  for(const bad of [null,[],['only'],['A','A'],['A',' '],['A',12],['A','x'.repeat(201)],Array(51).fill('x')])
    assert.throws(()=>C.labelsOf(bad));
});
test('label ordering preserved and input arrays not mutated', () => {
  const original = labels.slice(), s=C.newSession(original, 'model', 2);
  original.reverse(); assert.deepEqual(s.labels,labels);
  const v = C.setPrediction(s, scores.slice().reverse(),T);
  assert.deepEqual(v.scores,[.7,.3]); assert.equal(v.winner,0);
});
test('prediction rejects unknown or duplicate class, omitted and nonfinite scores, invalid sum and bounds', () => {
  for(const bad of [
    [], [scores[0],{className:'Other',probability:.3}],
    [scores[0],{className:'Leaf',probability:.3}],
    [{className:'Leaf',probability:NaN},scores[1]],
    [{className:'Leaf',probability:1.1},{className:'Stone',probability:-.1}],
    [{className:'Leaf',probability:.5},{className:'Stone',probability:.3}]
  ]) assert.throws(()=>C.setPrediction(session(),bad,T));
});
test('timestamp validation and normalization', () => {
  const s=session();
  assert.throws(()=>C.setPrediction(s,scores,'invalid'));
  const row=rec(s,'Leaf');
  assert.equal(row.predictedAt,'2026-01-01T12:00:00.000Z');
  assert.equal(row.recordedAt,'2026-01-01T12:00:01.000Z');
});
test('ties deterministic in metadata order', () => {
  const s=session(); const x=rec(s,null,[{className:'Stone',probability:.5},{className:'Leaf',probability:.5}]);
  assert.equal(x.predicted,'Leaf');assert.equal(x.correct,null);
});
test('labeled and unknown tests compute confusion counts and accuracy correctly', () => {
  const s=session();rec(s,'Leaf');rec(s,'Stone');rec(s,null);
  rec(s,'Stone',[{className:'Leaf',probability:.1},{className:'Stone',probability:.9}]);
  assert.deepEqual(C.statistics(s), {count:4,labeled:3,unknown:1,correct:2,accuracy:2/3,matrix:[[1,0],[1,1]]});
});
test('confidence is not accuracy; unknown-only accuracy remains null', () => {
  const s=session();rec(s,null);assert.equal(C.statistics(s).accuracy,null);
  rec(s,'Stone');assert.equal(C.statistics(s).accuracy,0);assert.equal(s.rows[1].confidence,.7);
});
test('one manual capture per prediction and invalid ground truth is blocked', () => {
  const s=session();C.setPrediction(s,scores,T);
  assert.throws(()=>C.capture(s,'Paper',R),/expected/);assert.equal(s.rows.length,0);
  C.capture(s,'Leaf',R);assert.throws(()=>C.capture(s,'Leaf',R),/before recording/);assert.equal(s.rows.length,1);
});
test('reset clears prediction and rows; model sessions remain isolated', () => {
  const s=session();rec(s,'Leaf');C.setPrediction(s,scores,T);
  C.clearResults(s);assert.equal(s.pending,null);assert.equal(s.rows.length,0);assert.equal(C.statistics(s).accuracy,null);
  const other=C.newSession(['Cat','Dog'],'model',3);assert.equal(other.rows.length,0);
  assert.throws(()=>C.setPrediction(other,scores,T));
});
test('CSV quote escaping, multiline and formula prefix protection', () => {
  assert.equal(C.csvText('Cat, "a"'), '"Cat, ""a"""');
  assert.equal(C.csvText('line\nnext'), '"line\nnext"');
  for(const text of ['=HYPERLINK("x")',' +1','-2','@SUM(A1)','\tX','\rX','\nX','\uFEFF=3','＝1',' ＋X','－1','＠X'])
    assert.ok(C.csvText(text).startsWith('"\''),text);
  assert.equal(C.csvText('Leaf'), '"Leaf"');
});
test('CSV contains per-class probabilities and blank values for unknown ground truth', () => {
  const s=C.newSession(['=test','Cat, "white"'],'model',4);
  const p=[{className:'=test',probability:.8},{className:'Cat, "white"',probability:.2}];
  C.setPrediction(s,p,T);C.capture(s,'=test',R);C.setPrediction(s,p,T);C.capture(s,null,R);
  let csv=C.toCSV(s);
  assert.ok(csv.includes('"probability_pct: Cat, ""white"""'));
  assert.ok(csv.includes('"\'=test","\'=test",80.0000,"yes",80.0000,20.0000'));
  assert.ok(csv.includes('"","\'=test",80.0000,"",80.0000,20.0000'));
  assert.equal(csv.split('\r\n').length,4);
});
test('maximum record count enforced without mutating evidence', () => {
  const s=session();
  for(let i=0;i<C.MAX_ROWS;i++)rec(s,null);
  C.setPrediction(s,scores,T);assert.throws(()=>C.capture(s,null,R),/1,000/);assert.equal(s.rows.length,C.MAX_ROWS);
});
test('model manifest accepts standard local export and refuses remote/sharded or mismatched weights', () => {
  const make=(paths,weights=[{name:'test'}])=>({modelTopology:{class_name:'Sequential'},weightsManifest:[{paths,weights}]});
  assert.equal(C.validateModelManifest(make(['./model.weights.bin']),'model.weights.bin'),true);
  for(const paths of [[],['a.bin','b.bin'],['https://example.invalid/a.bin'],['../a.bin'],['a.bin']])
    assert.throws(()=>C.validateModelManifest(make(paths),'model.weights.bin'));
  assert.throws(()=>C.validateModelManifest(make(['model.weights.bin'],[]),'model.weights.bin'));
});

test('session start UTC included in CSV to distinguish evidence across refreshes', () => {
  const a=C.newSession(labels,'demo',1,T), b=C.newSession(labels,'demo',1,R);
  rec(a,'Leaf');rec(b,'Leaf');
  assert.notEqual(C.toCSV(a),C.toCSV(b));
  assert.ok(C.toCSV(a).includes('"session_started_at_utc"'));
  assert.equal(a.startedAt,'2026-01-01T12:00:00.000Z');
});
