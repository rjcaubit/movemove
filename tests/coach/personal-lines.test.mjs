import test from 'node:test'; import assert from 'node:assert/strict';
import { CATALOG } from '../../src/app/coach/catalog.ts';
import { DETECTORS, HOLD_DETECTORS } from '../../src/game/systems/exerciseRepDetectors.ts';
import { formCue } from '../../src/app/coach/form-cues.ts';
import { PERSONAL, PERSONAL_FRAMING, PERSONAL_POSTURE, allPersonalLines, exerciseLine, postureLine } from '../../src/app/coach/personal-lines.ts';

test('o pacote do personal cobre toda frase que o treino pode dizer (issue #33)', () => {
  const lines = new Set(allPersonalLines());
  for (const text of [...Object.values(PERSONAL), ...Object.values(PERSONAL_FRAMING), ...Object.values(PERSONAL_POSTURE)]) assert.ok(lines.has(text), text);
  for (const e of CATALOG) { assert.ok(lines.has(exerciseLine(e.nome)), e.nome); assert.ok(lines.has(postureLine(e.id)), e.id); }
  for (const id of [...Object.keys(DETECTORS), ...Object.keys(HOLD_DETECTORS)]) assert.ok(lines.has(formCue(id).live), id);
  assert.ok(lines.size < 300, 'pacote pequeno o bastante para gerar em menos de meia hora por voz');
  for (const text of lines) assert.ok(/[.!]$/.test(text) && text === text.trim(), `pontuação final em "${text}"`);
});
