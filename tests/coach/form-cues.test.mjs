import test from 'node:test'; import assert from 'node:assert/strict';
import { DETECTORS, HOLD_DETECTORS } from '../../src/game/systems/exerciseRepDetectors.ts';
import { GOOD_SCORE, executionText, formCue, hasFormCue } from '../../src/app/coach/form-cues.ts';

test('every registered detector has a form cue, live and for the report (issue #26)', () => {
  for (const id of [...Object.keys(DETECTORS), ...Object.keys(HOLD_DETECTORS)]) {
    assert.ok(hasFormCue(id), `sem dica para ${id}`);
    const { live, report } = formCue(id);
    assert.ok(live.length > 3 && live.endsWith('.'), `dica ao vivo de ${id}`);
    assert.ok(report.length > live.length && report.endsWith('.'), `dica do relatório de ${id}`);
  }
});

test('unknown detectors fall back to a generic cue', () => {
  assert.equal(formCue('naoExiste').live, 'Amplitude menor.');
  assert.equal(hasFormCue('naoExiste'), false);
});

test('execution text speaks in reps or in time and clamps the score', () => {
  assert.equal(executionText('reps', 0.75), '75% das repetições com amplitude completa');
  assert.equal(executionText('tempo', 0.6), '60% do tempo na posição-alvo');
  assert.equal(executionText('reps', 1.4), '100% das repetições com amplitude completa');
  assert.equal(GOOD_SCORE, 0.75);
});
