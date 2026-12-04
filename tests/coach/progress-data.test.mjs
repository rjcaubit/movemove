import test from 'node:test'; import assert from 'node:assert/strict';
import { DEFAULT_PROFILE } from '../../src/app/coach/model.ts';
import { cycleCells, weeklyTotals, records, streak, agoLabel, metricSeries, linePoints } from '../../src/app/coach/progress-data.ts';

const routine = { id: 'r', title: 'Treino', rest: 45, sets: [{ exerciseId: 'agachamento', seconds: 30, reps: 8 }] };
const result = (reps, blocks = [{ exerciseId: 'agachamento', reps, seconds: 30, completed: true }]) => ({ source: 'manual', completed: 1, total: 1, reps, seconds: 60, at: 0, blocks });
const day = (id, date, status, extra = {}) => ({ id, date, status, ...(status !== 'rest' ? { routine } : {}), ...extra });
const today = '2026-12-10';
const plan = { id: 'p', version: 1, profile: { ...DEFAULT_PROFILE, start: '2026-12-01' }, days: [
  day('d1', '2026-12-01', 'completed', { result: result(10) }), day('d2', '2026-12-02', 'rest'), day('d3', '2026-12-03', 'planned'),
  day('d4', '2026-12-04', 'partial', { result: result(6) }), day('d5', '2026-12-05', 'rest'), day('d6', '2026-12-06', 'completed', { result: result(12) }),
  day('d7', '2026-12-07', 'rest'), day('d8', '2026-12-08', 'completed', { result: result(9) }), day('d9', '2026-12-09', 'rest'), day('d10', today, 'planned'),
  day('d11', '2026-12-11', 'rest'), day('d12', '2026-12-12', 'planned'),
] };

test('mapa do ciclo (issue #39): um estado por dia', () => {
  const states = cycleCells(plan, today).map(c => c.state);
  assert.deepEqual(states, ['done', 'rest', 'missed', 'partial', 'rest', 'done', 'rest', 'done', 'rest', 'today', 'future', 'planned']);
  assert.equal(cycleCells(plan, today)[0].reps, 10);
});

test('totais por semana, recordes com data e sequência', () => {
  const weeks = weeklyTotals(plan);
  assert.equal(weeks.length, 2);
  assert.deepEqual([weeks[0].planned, weeks[0].done, weeks[0].reps], [4, 3, 28]);
  assert.deepEqual([weeks[1].planned, weeks[1].done, weeks[1].reps], [3, 1, 9]);
  const best = records([plan]);
  assert.deepEqual(best, [{ exerciseId: 'agachamento', reps: 12, seconds: 30, date: '2026-12-06' }]);
  assert.equal(streak(plan, today), 3, 'd8, d6 e d4 seguidos; hoje pendente não quebra; d3 perdido quebra');
});

test('rótulos de tempo e séries de medidas', () => {
  assert.equal(agoLabel(today, today), 'hoje');
  assert.equal(agoLabel('2026-12-09', today), 'ontem');
  assert.equal(agoLabel('2026-12-06', today), 'há 4 dias');
  assert.equal(agoLabel('2026-11-20', today), 'há 3 semanas');
  const series = metricSeries([{ date: '2026-12-02', weight: 80 }, { date: '2026-12-01', weight: 81, waist: 90 }, { date: '2026-12-03', waist: 0 }]);
  assert.deepEqual(series.weight.map(p => p.value), [81, 80]);
  assert.deepEqual(series.waist.map(p => p.value), [90]);
  assert.equal(linePoints(series.waist, 320, 80), '', 'uma medida só não vira linha');
  assert.equal(linePoints(series.weight, 320, 80).split(' ').length, 2);
});
