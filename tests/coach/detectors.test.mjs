import test from 'node:test'; import assert from 'node:assert/strict';
import { CATALOG, CAMERA_SUPPORT, cameraReady, getExercise } from '../../src/app/coach/catalog.ts';
import { DETECTORS, HOLD_DETECTORS, PullupRep, ScapularPullRep, HipHingeRep, LegExtensionRep, HangHold, ArmsOutHold, PushupRep, CrunchHold, VSitHold, DownDogHold, WallSitHold } from '../../src/game/systems/exerciseRepDetectors.ts';

// Quadros sintéticos: coordenadas normalizadas (0..1, y cresce para baixo), só as articulações informadas são visíveis.
const KPN = { NOSE: 0, LS: 11, RS: 12, LE: 13, RE: 14, LW: 15, RW: 16, LH: 23, RH: 24, LK: 25, RK: 26, LA: 27, RA: 28 };
function frame(points, timestamp) {
    const keypoints = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
    for (const [name, [x, y]] of Object.entries(points)) keypoints[KPN[name]] = { x, y, visibility: 1 };
    return { keypoints, confidence: 1, timestamp };
}
/** Toca cada pose por `hold` quadros a 120 ms e devolve as repetições contadas. */
function reps(detector, poses, hold = 4) {
    let count = 0; let t = 0;
    for (const pose of poses) for (let i = 0; i < hold; i++) { t += 120; if (detector.process(frame(pose, t))) count++; }
    return count;
}
const holds = (detector, pose) => detector.process(frame(pose, 1000));

// Pendurado de frente: pulsos na barra (y 0.10), ombros 0.45, nariz 0.38, quadril 0.75.
const HANG = { NOSE: [0.5, 0.38], LS: [0.42, 0.45], RS: [0.58, 0.45], LE: [0.40, 0.28], RE: [0.60, 0.28], LW: [0.40, 0.10], RW: [0.60, 0.10], LH: [0.45, 0.75], RH: [0.55, 0.75] };
// Topo da barra fixa: corpo sobe ~0.26, nariz na linha dos pulsos.
const PULLUP_TOP = { ...HANG, NOSE: [0.5, 0.12], LS: [0.42, 0.19], RS: [0.58, 0.19], LE: [0.36, 0.14], RE: [0.64, 0.14], LH: [0.45, 0.49], RH: [0.55, 0.49] };
// Escápulas puxadas: só os ombros (e o corpo) subiram 0.03, braços esticados.
const SCAPULAR_UP = { ...HANG, NOSE: [0.5, 0.35], LS: [0.42, 0.42], RS: [0.58, 0.42], LH: [0.45, 0.72], RH: [0.55, 0.72] };
const STANDING_ARMS_DOWN = { ...HANG, LW: [0.40, 0.78], RW: [0.60, 0.78], LE: [0.41, 0.62], RE: [0.59, 0.62] };

test('pull-up counts a cycle hang → top → hang and ignores arms below the shoulders', () => {
    const d = new PullupRep();
    assert.equal(reps(d, [HANG, PULLUP_TOP, HANG, PULLUP_TOP, HANG]), 2);
    assert.ok(d.lastAmplitude >= 0.9);
    assert.equal(reps(new PullupRep(), [STANDING_ARMS_DOWN, PULLUP_TOP, STANDING_ARMS_DOWN]), 0);
});

test('scapular pull counts the small rise of the shoulders while hanging', () => {
    const d = new ScapularPullRep();
    assert.equal(reps(d, [HANG, HANG, SCAPULAR_UP, HANG, SCAPULAR_UP, HANG]), 2);
    assert.equal(reps(new ScapularPullRep(), [HANG, HANG, HANG]), 0);
});

test('hang hold is true only with both wrists overhead and arms extended', () => {
    assert.equal(holds(new HangHold(), HANG), true);
    assert.equal(holds(new HangHold(), STANDING_ARMS_DOWN), false);
});

// Perfil, em pé: ombro sobre o quadril; dobrado: ombro 0.22 à frente e 0.13 acima do quadril (~59°).
const UPRIGHT = { LS: [0.50, 0.30], LH: [0.50, 0.55], LK: [0.50, 0.75], LA: [0.50, 0.95] };
const HINGED = { ...UPRIGHT, LS: [0.72, 0.42] };
test('hip hinge counts bend → upright and ignores a horizontal body', () => {
    assert.equal(reps(new HipHingeRep(), [UPRIGHT, HINGED, UPRIGHT, HINGED, UPRIGHT]), 2);
    const lying = { LS: [0.2, 0.6], LH: [0.5, 0.6] };
    assert.equal(reps(new HipHingeRep(), [lying, { LS: [0.2, 0.5], LH: [0.5, 0.6] }, lying]), 0);
});

// Deitado de perfil: joelho a 90° (dead bug) e perna estendida (~157°).
const KNEE_BENT = { LH: [0.50, 0.60], LK: [0.60, 0.50], LA: [0.70, 0.60] };
const KNEE_EXTENDED = { LH: [0.50, 0.60], LK: [0.60, 0.58], LA: [0.72, 0.60] };
test('leg extension counts extend → bend using the most extended visible leg', () => {
    assert.equal(reps(new LegExtensionRep(), [KNEE_BENT, KNEE_EXTENDED, KNEE_BENT, KNEE_EXTENDED, KNEE_BENT]), 2);
    const both = { ...KNEE_BENT, RH: [0.50, 0.60], RK: [0.60, 0.58], RA: [0.72, 0.60] };
    assert.equal(reps(new LegExtensionRep(), [KNEE_BENT, both, KNEE_BENT]), 1);
});

test('arms-out hold needs a T pose: wrists at shoulder height, elbows straight', () => {
    const tPose = { LS: [0.42, 0.40], RS: [0.58, 0.40], LE: [0.28, 0.40], RE: [0.72, 0.40], LW: [0.14, 0.41], RW: [0.86, 0.41] };
    assert.equal(holds(new ArmsOutHold(), tPose), true);
    assert.equal(holds(new ArmsOutHold(), { ...tPose, LW: [0.14, 0.60], RW: [0.86, 0.60] }), false);
    assert.equal(holds(new ArmsOutHold(), { ...tPose, LW: [0.30, 0.30], RW: [0.70, 0.30] }), false);
});

test('curl variant of the elbow cycle needs a deeper angle than the push-up', () => {
    // Perfil, ombro na vertical do cotovelo. 180° = braço esticado; 125° = meia rosca (vale como flexão, não como rosca); 55° = rosca completa.
    const straight = { LS: [0.52, 0.30], LE: [0.52, 0.45], LW: [0.52, 0.60] };
    const half = { LS: [0.52, 0.30], LE: [0.52, 0.45], LW: [0.643, 0.536] };
    const full = { LS: [0.52, 0.30], LE: [0.52, 0.45], LW: [0.643, 0.364] };
    assert.equal(reps(new PushupRep(), [straight, half, straight]), 1);
    assert.equal(reps(new PushupRep(60), [straight, half, straight]), 0);
    assert.equal(reps(new PushupRep(60), [straight, full, straight]), 1);
});

// Deitado de perfil: tronco no chão (0°), escápulas elevadas (~18°) e sentado (~79°).
const LYING = { LS: [0.25, 0.60], LH: [0.50, 0.60] };
const SCAPULAE_UP = { LS: [0.26, 0.52], LH: [0.50, 0.60] };
const SITTING_UP = { LS: [0.45, 0.35], LH: [0.50, 0.60] };
test('crunch hold (cem do Pilates, hollow) needs the shoulders off the floor but not a sit-up', () => {
    assert.equal(holds(new CrunchHold(), LYING), false);
    assert.equal(holds(new CrunchHold(), SCAPULAE_UP), true);
    assert.equal(holds(new CrunchHold(), SITTING_UP), false);
});

// V sentado: tronco a ~51° e tornozelo acima do quadril (~34°); com os pés no chão não vale.
const V_SIT = { LS: [0.30, 0.40], LH: [0.50, 0.65], LK: [0.68, 0.50], LA: [0.80, 0.45] };
test('V-sit hold (boat pose, teaser) needs a leaned-back torso and raised legs', () => {
    assert.equal(holds(new VSitHold(), V_SIT), true);
    assert.equal(holds(new VSitHold(), { ...V_SIT, LK: [0.68, 0.72], LA: [0.75, 0.80] }), false);
    assert.equal(holds(new VSitHold(), { ...LYING, LK: [0.68, 0.50], LA: [0.80, 0.45] }), false);
});

// Cachorro olhando para baixo: quadril no topo, ângulo ombro–quadril–tornozelo ≈ 62°; prancha não vale.
const DOWN_DOG = { LS: [0.30, 0.55], LH: [0.50, 0.30], LA: [0.70, 0.75] };
test('downward dog hold needs the hip as the highest point of an inverted V', () => {
    assert.equal(holds(new DownDogHold(), DOWN_DOG), true);
    assert.equal(holds(new DownDogHold(), { LS: [0.30, 0.50], LH: [0.50, 0.52], LA: [0.75, 0.55] }), false);
});

// De frente: em pé a coxa projetada mede o mesmo que a canela; na cadeira do yoga ~0,64; na cadeira isométrica ~0,27.
const STANDING = { LH: [0.45, 0.50], RH: [0.55, 0.50], LK: [0.45, 0.72], RK: [0.55, 0.72], LA: [0.45, 0.94], RA: [0.55, 0.94] };
test('squat hold accepts a partial squat that the wall sit rejects', () => {
    const chair = { ...STANDING, LH: [0.45, 0.58], RH: [0.55, 0.58] };
    const deep = { ...STANDING, LH: [0.45, 0.66], RH: [0.55, 0.66] };
    assert.equal(holds(new WallSitHold(0.7), STANDING), false);
    assert.equal(holds(new WallSitHold(0.7), chair), true);
    assert.equal(holds(new WallSitHold(), chair), false);
    assert.equal(holds(new WallSitHold(), deep), true);
});

test('every camera-support entry points to a catalog exercise and to a detector of its kind', () => {
    for (const [id, support] of Object.entries(CAMERA_SUPPORT)) {
        const exercise = getExercise(id);
        assert.ok(exercise, id);
        const registry = exercise.tipo === 'reps' ? DETECTORS : HOLD_DETECTORS;
        assert.ok(Object.hasOwn(registry, support.detector), `${id} → ${support.detector}`);
        assert.equal(exercise.detector, support.detector, id);
        assert.equal(exercise.camera, support.camera, id);
        assert.equal(cameraReady(id), true, id);
    }
    assert.equal(cameraReady('mobilidade-tornozelo'), true);
    assert.equal(getExercise('mobilidade-tornozelo').detector, 'calfRaise');
    assert.equal(cameraReady('postura-arvore'), false);
    assert.equal(cameraReady('cem-pilates'), true);
    assert.equal(getExercise('cem-pilates').camera, 'lateral');
    assert.ok(CATALOG.filter(exercise => cameraReady(exercise.id)).length >= 100);
});
