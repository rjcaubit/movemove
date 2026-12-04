import test from 'node:test'; import assert from 'node:assert/strict';
import { trainWindow, DEFAULT_PROFILE, PRESCRIPTION } from '../../src/app/coach/model.ts';
import { availablePresets, presetsFor, PRESET_LEVELS } from '../../src/app/coach/school.ts';
import { getExercise } from '../../src/app/coach/catalog.ts';

const routine = { id: 'r', title: 'Treino', rest: 45, sets: [{ exerciseId: 'agachamento', seconds: 30, reps: 8 }] };
const day = (id, date, status = 'planned', withRoutine = true) => ({ id, date, status, ...(withRoutine && status !== 'rest' ? { routine } : {}) });
const plan = (days) => ({ id: 'p', version: 1, profile: DEFAULT_PROFILE, days });

test('treinar fora do dia (issue #37): hoje, atrasado e adiantado', () => {
  const today = '2026-12-04';
  const p = plan([day('d1', '2026-12-02'), day('d2', '2026-12-03', 'rest'), day('d3', today), day('d4', '2026-12-05', 'rest'), day('d5', '2026-12-06'), day('d6', '2026-12-08')]);
  assert.equal(trainWindow(p, p.days[0], today), 'late', 'planejado que passou sem resultado fica atrasado');
  assert.equal(trainWindow(p, p.days[2], today), 'today');
  assert.equal(trainWindow(p, p.days[4], today), null, 'não adianta enquanto há treino pendente até hoje');
  assert.equal(trainWindow(p, p.days[1], today), null, 'descanso não treina');
  // Sem pendência até hoje: só o próximo planejado pode ser adiantado.
  const clear = plan([day('d1', '2026-12-02', 'completed'), day('d3', today, 'completed'), day('d5', '2026-12-06'), day('d6', '2026-12-08')]);
  assert.equal(trainWindow(clear, clear.days[2], today), 'early');
  assert.equal(trainWindow(clear, clear.days[3], today), null, 'só o próximo, não o seguinte');
  assert.equal(trainWindow(clear, clear.days[1], today), null, 'concluído não treina de novo');
});

test('modelos de rotina em quatro níveis, só com tapete ou cadeira (issue #38)', () => {
  assert.deepEqual(PRESET_LEVELS, ['beginner', 'basic', 'intermediate', 'advanced']);
  for (const level of PRESET_LEVELS) {
    const presets = presetsFor(level);
    assert.equal(presets.length, 4, `${level}: força, core, cardio e mobilidade`);
    for (const p of presets) {
      assert.ok(p.sets.length >= 3, `${p.title}: ao menos 3 blocos`);
      assert.equal(p.rest, PRESCRIPTION[level].rest);
      for (const s of p.sets) { const e = getExercise(s.exerciseId); assert.ok(e, s.exerciseId); assert.ok(['nenhum', 'tapete', 'cadeira'].includes(e.equipamento), `${p.title}: ${s.exerciseId} pede ${e.equipamento}`); assert.equal(s.series ?? 1, PRESCRIPTION[level].series); }
    }
  }
  assert.equal(availablePresets().length, 16);
  assert.equal(new Set(availablePresets().map(p => p.id)).size, 16, 'ids únicos');
});
