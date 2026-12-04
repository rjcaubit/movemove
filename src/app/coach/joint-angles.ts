import { KP, type PoseFrame } from '../../pose/types.ts';

/**
 * Ângulo nas articulações (issue #42): para as articulações que o detector lê, o ângulo interno
 * formado com as vizinhas da cadeia (quadril–joelho–tornozelo, ombro–cotovelo–pulso, ...), em graus,
 * para a etiqueta ao lado do esqueleto, como num espelho de academia. Sem DOM.
 */
export const ANGLE_CHAIN: Readonly<Record<number, readonly [number, number]>> = {
    [KP.LEFT_ELBOW]: [KP.LEFT_SHOULDER, KP.LEFT_WRIST], [KP.RIGHT_ELBOW]: [KP.RIGHT_SHOULDER, KP.RIGHT_WRIST],
    [KP.LEFT_KNEE]: [KP.LEFT_HIP, KP.LEFT_ANKLE], [KP.RIGHT_KNEE]: [KP.RIGHT_HIP, KP.RIGHT_ANKLE],
    [KP.LEFT_HIP]: [KP.LEFT_SHOULDER, KP.LEFT_KNEE], [KP.RIGHT_HIP]: [KP.RIGHT_SHOULDER, KP.RIGHT_KNEE],
    [KP.LEFT_SHOULDER]: [KP.LEFT_HIP, KP.LEFT_ELBOW], [KP.RIGHT_SHOULDER]: [KP.RIGHT_HIP, KP.RIGHT_ELBOW],
};
const MIN_VISIBILITY = .5;

/** Ângulo interno em graus na articulação `joint`, ou null se ela ou as vizinhas não estão visíveis. `aspect` = largura/altura do quadro. */
export function jointAngle(frame: PoseFrame, joint: number, aspect: number): number | null {
    const chain = ANGLE_CHAIN[joint];
    if (!chain) return null;
    const pt = (i: number) => { const k = frame.keypoints[i]; return k && (k.visibility ?? 1) >= MIN_VISIBILITY ? { x: k.x * aspect, y: k.y } : null; };
    const j = pt(joint), a = pt(chain[0]), b = pt(chain[1]);
    if (!j || !a || !b) return null;
    const ax = a.x - j.x, ay = a.y - j.y, bx = b.x - j.x, by = b.y - j.y;
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (la < 1e-6 || lb < 1e-6) return null;
    const cos = Math.min(1, Math.max(-1, (ax * bx + ay * by) / (la * lb)));
    return Math.round((Math.acos(cos) * 180) / Math.PI);
}

/** Etiquetas de ângulo para as articulações lidas: as mais visíveis primeiro, no máximo `max`. */
export function angleBadges(frame: PoseFrame, focusJoints: readonly number[], aspect: number, max = 2): Array<{ joint: number; text: string }> {
    return focusJoints
        .filter(j => ANGLE_CHAIN[j])
        .map(j => ({ joint: j, visibility: frame.keypoints[j]?.visibility ?? 1, angle: jointAngle(frame, j, aspect) }))
        .filter((x): x is { joint: number; visibility: number; angle: number } => x.angle !== null)
        .sort((a, b) => b.visibility - a.visibility)
        .slice(0, max)
        .map(x => ({ joint: x.joint, text: `${x.angle}°` }));
}
