import test from 'node:test'; import assert from 'node:assert/strict';
import { KP } from '../../src/pose/types.ts';
import { jointAngle, angleBadges } from '../../src/app/coach/joint-angles.ts';

const frameWith = (pts) => { const keypoints = []; for (const [i, p] of Object.entries(pts)) keypoints[i] = { visibility: 1, ...p }; return { keypoints, confidence: 1, timestamp: 0 }; };

test('ângulo na articulação (issue #42): perna esticada 180°, joelho dobrado 90°, corrigido pela proporção do quadro', () => {
  const straight = frameWith({ [KP.LEFT_HIP]: { x: .5, y: .5 }, [KP.LEFT_KNEE]: { x: .5, y: .7 }, [KP.LEFT_ANKLE]: { x: .5, y: .9 } });
  assert.equal(jointAngle(straight, KP.LEFT_KNEE, 4 / 3), 180);
  // Em coordenadas normalizadas um deslocamento de .15 em x num quadro 4:3 vale .2 em unidades de altura.
  const bent = frameWith({ [KP.LEFT_HIP]: { x: .5, y: .5 }, [KP.LEFT_KNEE]: { x: .5, y: .7 }, [KP.LEFT_ANKLE]: { x: .65, y: .7 } });
  assert.equal(jointAngle(bent, KP.LEFT_KNEE, 4 / 3), 90);
  assert.equal(jointAngle(bent, KP.LEFT_ELBOW, 4 / 3), null, 'sem as vizinhas visíveis não há ângulo');
  assert.equal(jointAngle(frameWith({ [KP.LEFT_HIP]: { x: .5, y: .5, visibility: .2 }, [KP.LEFT_KNEE]: { x: .5, y: .7 }, [KP.LEFT_ANKLE]: { x: .5, y: .9 } }), KP.LEFT_KNEE, 1), null);
});

test('etiquetas: só articulações da cadeia, as mais visíveis, no máximo duas', () => {
  const f = frameWith({
    [KP.LEFT_HIP]: { x: .45, y: .5 }, [KP.LEFT_KNEE]: { x: .45, y: .7, visibility: .9 }, [KP.LEFT_ANKLE]: { x: .45, y: .9 },
    [KP.RIGHT_HIP]: { x: .55, y: .5 }, [KP.RIGHT_KNEE]: { x: .55, y: .7, visibility: .6 }, [KP.RIGHT_ANKLE]: { x: .7, y: .7 },
    [KP.LEFT_SHOULDER]: { x: .45, y: .3 }, [KP.LEFT_ELBOW]: { x: .45, y: .4, visibility: .95 }, [KP.LEFT_WRIST]: { x: .45, y: .5 },
  });
  const badges = angleBadges(f, [KP.LEFT_KNEE, KP.RIGHT_KNEE, KP.LEFT_ELBOW, KP.NOSE], 4 / 3);
  assert.deepEqual(badges.map(b => b.joint), [KP.LEFT_ELBOW, KP.LEFT_KNEE]);
  assert.deepEqual(badges.map(b => b.text), ['180°', '180°']);
});
