import test from 'node:test'; import assert from 'node:assert/strict';
import { KP } from '../../src/pose/types.ts';
import { COOLDOWN_MS, DWELL_MS, HandDwell, PAUSE_TARGET } from '../../src/app/coach/hand-dwell.ts';

const ASPECT = 4 / 3;
/** Quadro com os ombros na altura normal e os pulsos onde se pedir (coordenadas da imagem, não da tela). */
function frame(t, { right, left } = {}) {
  const keypoints = [];
  keypoints[KP.LEFT_SHOULDER] = { x: .6, y: .4, visibility: 1 };
  keypoints[KP.RIGHT_SHOULDER] = { x: .4, y: .4, visibility: 1 };
  keypoints[KP.LEFT_WRIST] = left ?? { x: .62, y: .6, visibility: 1 };
  keypoints[KP.RIGHT_WRIST] = right ?? { x: .38, y: .6, visibility: 1 };
  return { keypoints, confidence: 1, timestamp: t };
}
const atTarget = { x: PAUSE_TARGET.u, y: PAUSE_TARGET.v, visibility: 1 };

test('a mão parada no alvo preenche o anel e dispara uma vez após o tempo de espera (issue #29)', () => {
  const dwell = new HandDwell();
  const t0 = 1000;
  assert.equal(dwell.update(frame(t0, { right: atTarget }), true, ASPECT, t0).progress, 0);
  const half = dwell.update(frame(t0 + DWELL_MS / 2, { right: atTarget }), true, ASPECT, t0 + DWELL_MS / 2);
  assert.ok(half.inside && Math.abs(half.progress - .5) < .01 && !half.fired);
  const done = dwell.update(frame(t0 + DWELL_MS, { right: atTarget }), true, ASPECT, t0 + DWELL_MS);
  assert.ok(done.fired && done.progress === 1);
  // Mão continua lá: nada mais dispara, mesmo muito depois.
  const later = dwell.update(frame(t0 + DWELL_MS * 4, { right: atTarget }), true, ASPECT, t0 + DWELL_MS * 4);
  assert.ok(!later.fired && later.progress === 0);
});

test('só rearma quando a mão sai do alvo e o tempo de espera passa', () => {
  const dwell = new HandDwell();
  let t = 0;
  for (; t <= DWELL_MS; t += 100) dwell.update(frame(t, { right: atTarget }), true, ASPECT, t);
  // Sai logo depois de disparar: ainda em espera, voltar não conta.
  t += 100; dwell.update(frame(t), true, ASPECT, t);
  t += 100; assert.equal(dwell.update(frame(t, { right: atTarget }), true, ASPECT, t).progress, 0);
  // Sai de novo, espera o cooldown, volta: conta de novo.
  t += 100; dwell.update(frame(t), true, ASPECT, t);
  t += COOLDOWN_MS; dwell.update(frame(t), true, ASPECT, t);
  const start = t + 100;
  dwell.update(frame(start, { right: atTarget }), true, ASPECT, start);
  assert.ok(dwell.update(frame(start + DWELL_MS, { right: atTarget }), true, ASPECT, start + DWELL_MS).fired);
});

test('com as duas mãos para cima (barra, polichinelo) o alvo não conta', () => {
  const dwell = new HandDwell();
  const bothUp = { right: atTarget, left: { x: .62, y: .1, visibility: 1 } };
  for (let t = 0; t <= DWELL_MS * 2; t += 100) assert.ok(!dwell.update(frame(t, bothUp), true, ASPECT, t).fired);
});

test('sem espelho o x inverte, e um pulso pouco visível não conta', () => {
  const dwell = new HandDwell();
  const flipped = { x: 1 - PAUSE_TARGET.u, y: PAUSE_TARGET.v, visibility: 1 };
  assert.ok(dwell.update(frame(0, { right: flipped }), false, ASPECT, 0).inside);
  assert.ok(!dwell.update(frame(0, { right: atTarget }), false, ASPECT, 0).inside);
  assert.ok(!new HandDwell().update(frame(0, { right: { ...atTarget, visibility: .2 } }), true, ASPECT, 0).inside);
});

test('os alvos de pausa e de próximo ficam em cantos opostos e não se sobrepõem (issue #31)', async () => {
  const { NEXT_TARGET } = await import('../../src/app/coach/hand-dwell.ts');
  assert.ok(NEXT_TARGET.u < .5 && PAUSE_TARGET.u > .5);
  assert.ok(Math.abs(NEXT_TARGET.u - PAUSE_TARGET.u) * ASPECT > NEXT_TARGET.r + PAUSE_TARGET.r);
  // Com a câmera espelhada o keypoint já está em coordenadas de tela: a mão no alvo da esquerda não conta para o da direita.
  const atNext = { left: { x: NEXT_TARGET.u, y: NEXT_TARGET.v, visibility: 1 } };
  assert.ok(new HandDwell().update(frame(0, atNext), true, ASPECT, 0, NEXT_TARGET).inside);
  assert.ok(!new HandDwell().update(frame(0, atNext), true, ASPECT, 0, PAUSE_TARGET).inside);
});

test('em retrato o anel encolhe e entra para dentro da borda; em paisagem não muda (issue #34)', async () => {
  const { NEXT_TARGET, placeTarget } = await import('../../src/app/coach/hand-dwell.ts');
  assert.deepEqual(placeTarget(NEXT_TARGET, 4 / 3), NEXT_TARGET);
  const portrait = placeTarget(NEXT_TARGET, 3 / 4);
  assert.ok(portrait.r < NEXT_TARGET.r, 'raio menor em retrato');
  const leftEdge = portrait.u - portrait.r / (3 / 4);
  assert.ok(leftEdge >= .03 - 1e-9, `anel dentro da imagem (borda em ${leftEdge.toFixed(3)})`);
  const right = placeTarget(PAUSE_TARGET, 3 / 4);
  assert.ok(right.u + right.r / (3 / 4) <= .97 + 1e-9);
  // A detecção usa o alvo ajustado: a mão no centro original (u .14) em retrato continua dentro.
  const dwell = new HandDwell();
  assert.ok(dwell.update(frame(0, { right: { x: NEXT_TARGET.u, y: NEXT_TARGET.v, visibility: 1 } }), true, 3 / 4, 0, NEXT_TARGET).inside);
});
