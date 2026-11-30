import assert from 'node:assert/strict';
import test from 'node:test';
import { details, detectSafety, estimateTotal, newSession, next, normalizeSession, receive, recordCheck, supported } from '../engine.js';
import { checks, codeMeanings, example, modelId } from '../knowledge.js';
import { languages, translate } from '../translations.js';

function exampleSession() {
  const session = newSession('washer', true);
  receive(session, example);
  return session;
}

test('demo extracts both observations and presents sourced check once', () => {
  const session = exampleSession();
  assert.equal(session.original, example);
  assert.equal(session.observations.noSpin, 'present');
  assert.equal(session.observations.standingWater, 'present');
  assert.equal(next(session).key, 'askModel');
  assert.equal(supported(session), false);
  details(session, { model: modelId });
  assert.equal(next(session).key, 'askCode');
  receive(session, '5C');
  assert.deepEqual(session.codes, ['5C']);
  assert.equal(next(session).id, 'drainHose');
  assert.equal(recordCheck(session, 'supplyHose', 'completed'), false);
  assert.equal(recordCheck(session, 'drainHose', 'completed'), true);
  assert.equal(recordCheck(session, 'drainHose', 'completed'), false);
  assert.equal(next(session).key, 'summary');
});

test('safety blocks pending action, survives restoration, and outranks subsequent replies', () => {
  const session = exampleSession();
  details(session, { model: modelId, code: '5C' });
  assert.equal(recordCheck(session, 'drainHose', 'completed', 'I can smell burning'), false);
  assert.equal(session.checks.length, 0);
  assert.equal(next(session).key, 'danger');
  const restored = normalizeSession(JSON.parse(JSON.stringify(session)));
  receive(restored, 'No smoke');
  assert.equal(restored.safety, 'active');
  assert.equal(next(restored).kind, 'safety');
  assert.equal(recordCheck(restored, 'drainHose', 'skip'), false);
  assert.equal(restored.warnings[0].text, 'I can smell burning');
});

test('mixed language hazard categories and negation', () => {
  for (const text of ['धुआँ आ रहा है', 'ठिणगी दिसली', 'jalne ki smell', 'मला विजेचा धक्का बसला',
    'आग लगी है', 'फ्रिज से गैस लीक हो रही है', 'no smoke but sparks came out']) {
    assert.equal(detectSafety(text).status, 'active', text);
  }
  for (const text of ['No smoke or sparks', 'धुआँ नहीं', 'जळल्याचा वास नाही']) {
    assert.equal(detectSafety(text).status, 'clear', text);
  }
  assert.equal(detectSafety('maybe gas leak').status, 'uncertain');
});

test('uncertain risk pauses until explicitly answered', () => {
  const session = exampleSession();
  details(session, { model: modelId, code: '5C' });
  receive(session, 'maybe there was smoke');
  assert.equal(next(session).key, 'hazardQuestion');
  receive(session, 'unsure');
  assert.equal(next(session).key, 'hazardQuestion');
  receive(session, 'no');
  assert.equal(next(session).id, 'drainHose');
  assert.equal(session.warnings[0].status, 'uncertain');
  receive(session, 'maybe sparks');
  receive(session, 'होय');
  assert.equal(next(session).key, 'danger');
});

test('clarifications retain their question and corrections update observations', () => {
  const session = exampleSession();
  receive(session, 'blue colour');
  assert.equal(next(session).key, 'clarify');
  receive(session, modelId);
  assert.equal(next(session).key, 'askCode');
  receive(session, 'very old');
  assert.equal(next(session).key, 'clarify');
  receive(session, 'no');
  receive(session, 'Actually the drum drains completely now and spins normally.');
  assert.equal(session.observations.standingWater, 'absent');
  assert.equal(session.observations.noSpin, 'absent');
  assert.equal(next(session).key, 'summary');
});

test('unsupported models can record symptoms and codes without model-specific checks', () => {
  const session = newSession();
  receive(session, 'Fridge thanda nahi, bahut awaaz');
  details(session, { model: 'EX123', code: '5C' });
  assert.equal(session.observations.noCooling, 'present');
  assert.equal(session.observations.noise, 'present');
  assert.equal(next(session).key, 'unsupported');
  assert.equal(recordCheck(session, 'drainHose', 'completed'), false);
});

test('manual-backed observations retain their page citations and model and safety gates', () => {
  for (const [reply, id, page] of [['Ub', 'washerSurface', 51], ['error code dC', 'door', 54], ['LC1', 'drainOutlet', 55]]) {
    const session = newSession('washer');
    receive(session, 'My washing machine has an error.');
    details(session, { model: modelId });
    receive(session, reply);
    assert.equal(next(session).id, id);
    assert.match(checks[id].source.section, new RegExp('p\\. ' + page + '$'));
    assert.equal(recordCheck(session, id, 'completed', 'I can smell burning'), false);
    assert.equal(next(session).key, 'danger');
  }

  const overflow = exampleSession();
  details(overflow, { model: modelId, code: 'OC' });
  assert.equal(next(overflow).key, 'overflowService');
  assert.equal(recordCheck(overflow, 'drainHose', 'completed'), false);
  details(overflow, { model: 'OTHER123' });
  assert.equal(next(overflow).key, 'unsupported');
  assert.match(codeMeanings.OC.source.section, /p\. 54$/);
});

test('malformed storage entries are discarded and quote arithmetic uses paise', () => {
  assert.equal(normalizeSession({}), null);
  const session = normalizeSession({ id: 'legacy', type: '<x>', quote: [null, { quantity: 'bad' }] });
  assert.equal(session.type, '');
  assert.deepEqual(session.quote, []);
  assert.equal(estimateTotal([{ quantity: 3, amount: 19.99, labor: 120 }, { quantity: 2, amount: 0.10, labor: 0 }]), 180.17);
});

test('essential safety and guidance keys are translated', () => {
  for (const language of Object.keys(languages)) {
    for (const key of ['danger', 'hazardQuestion', 'askModel', 'drainCheck', 'doorCheck', 'drainOutletCheck', 'washerSurfaceCheck', 'report']) {
      assert.notEqual(translate(language, key), key);
    }
  }
});
