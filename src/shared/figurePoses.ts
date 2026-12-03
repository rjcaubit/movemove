/**
 * Poses paramétricas do boneco guia — sem dependência de renderer.
 *
 * - `ANIMATORS` (vista frontal, ângulos de junta) veio de `game/ui/demoFigure.ts`
 *   e cobre os exercícios cuja direção fica clara de frente.
 * - `GUIDE_ANIMATIONS` devolve um `Skeleton` (pontos) pronto pra qualquer
 *   renderer (SVG no app e Graphics no Phaser). Exercícios de perfil
 *   (agachamento, flexão, prancha…) são keyframes de pontos interpolados.
 *
 * Sistema de coordenadas: origem no centro do quadril em pé, y cresce pra baixo,
 * chão em y = GROUND. Vista de perfil olha pra +x.
 */
export interface FigurePose {
  ox: number;
  oy: number;
  tilt: number;
  laShoulder: number; laElbow: number;
  raShoulder: number; raElbow: number;
  llHip: number; llKnee: number;
  rlHip: number; rlKnee: number;
}

export const NEUTRAL_POSE: FigurePose = {
  ox: 0, oy: 0, tilt: 0,
  laShoulder: 0, laElbow: 0,
  raShoulder: 0, raElbow: 0,
  llHip: 0, llKnee: 0,
  rlHip: 0, rlKnee: 0,
};


const DEG = Math.PI / 180;

export type Animator = (t: number) => FigurePose;

const tri = (t: number, period: number): number => {
  const phase = (t % period) / period;
  return phase < 0.5 ? phase * 2 : 2 - phase * 2;
};

const swing = (t: number, period: number): number => Math.sin((t / period) * Math.PI * 2);

export const ANIMATORS: Record<string, Animator> = {
  lateralStretch: (t) => {
    const p = swing(t, 3200);
    const transition = (p + 1) / 2;
    return {
      ...NEUTRAL_POSE,
      // Keep the pelvis and legs still; lean the ribcage from the hip.
      // The arm on the side opposite the bend reaches overhead.
      laShoulder: (175 - transition * 165) * DEG,
      raShoulder: (10 + transition * 165) * DEG,
      tilt: -p * 28 * DEG,
    };
  },

  lateralHopTwist: (t) => {
    const hop = Math.max(0, Math.sin((t / 600) * Math.PI * 2));
    const shift = swing(t, 1200);
    return {
      ...NEUTRAL_POSE,
      laShoulder: 60 * DEG, laElbow: -60 * DEG,
      raShoulder: 60 * DEG, raElbow: -60 * DEG,
      llHip: 5 * DEG, rlHip: 5 * DEG,
      llKnee: -10 * DEG, rlKnee: -10 * DEG,
      ox: shift * 18,
      oy: -hop * 12,
      tilt: -shift * 12 * DEG,
    };
  },
};

// ---------------------------------------------------------------------------
// Skeleton (pontos) — formato comum pra renderização
// ---------------------------------------------------------------------------

export interface Pt { x: number; y: number }

export interface Skeleton {
  head: Pt;
  /** Traços do lado de perto (opacidade cheia). */
  near: Pt[][];
  /** Traços do lado de longe (perfil) — desenhados mais claros. */
  far: Pt[][];
  /** Articulações marcadas com ponto. */
  joints: Pt[];
  /** Equipamento que acompanha o movimento. */
  props?: Pt[][];
}

export const FIG = {
  SHOULDER_HALF: 26,
  HIP_HALF: 18,
  TORSO: 70,
  NECK: 14,
  HEAD_R: 14,
  ARM: 36,
  LEG: 46,
  FOOT: 12,
  GROUND: 127,
} as const;

/** Caixa que contém qualquer pose (pra viewBox fixo, sem "pulo" de escala). */
export const FIGURE_VIEWBOX = { x: -125, y: -118, w: 250, h: 255 } as const;

/** Converte pose frontal (ângulos) em pontos — mesma geometria do DemoFigure. */
export function frontSkeleton(p: FigurePose): Skeleton {
  const { SHOULDER_HALF, HIP_HALF, TORSO, NECK, HEAD_R, ARM, LEG } = FIG;
  const cx = p.ox;
  const hipY = p.oy + TORSO / 2;
  const shoY = p.oy - TORSO / 2;
  const cos = Math.cos(p.tilt);
  const sin = Math.sin(p.tilt);
  const rot = (lx: number, ly: number): Pt => {
    const dx = lx - cx;
    const dy = ly - hipY;
    return { x: cx + dx * cos - dy * sin, y: hipY + dx * sin + dy * cos };
  };
  const lS = rot(cx - SHOULDER_HALF, shoY);
  const rS = rot(cx + SHOULDER_HALF, shoY);
  const lH = { x: cx - HIP_HALF, y: hipY };
  const rH = { x: cx + HIP_HALF, y: hipY };
  const neck = rot(cx, shoY - NECK);
  const midS = { x: (lS.x + rS.x) / 2, y: (lS.y + rS.y) / 2 };
  const limb = (o: Pt, a1: number, a2: number, s1: number, s2: number, mirror: number): Pt[] => {
    const ang1 = a1 * mirror + p.tilt;
    const j1 = { x: o.x + Math.sin(ang1) * s1, y: o.y + Math.cos(ang1) * s1 };
    const ang2 = ang1 + a2 * mirror;
    const j2 = { x: j1.x + Math.sin(ang2) * s2, y: j1.y + Math.cos(ang2) * s2 };
    return [o, j1, j2];
  };
  const la = limb(lS, p.laShoulder, p.laElbow, ARM, ARM, -1);
  const ra = limb(rS, p.raShoulder, p.raElbow, ARM, ARM, 1);
  const ll = limb(lH, p.llHip, p.llKnee, LEG, LEG, -1);
  const rl = limb(rH, p.rlHip, p.rlKnee, LEG, LEG, 1);
  return {
    head: { x: neck.x, y: neck.y - HEAD_R },
    near: [[lS, rS, rH, lH, lS], [midS, neck], la, ra, ll, rl],
    far: [],
    joints: [la[1], la[2], ra[1], ra[2], ll[1], ll[2], rl[1], rl[2]],
  };
}

// ---------------------------------------------------------------------------
// Perfil — construção por pontos + IK de 2 segmentos
// ---------------------------------------------------------------------------

const polar = (o: Pt, ang: number, len: number): Pt =>
  ({ x: o.x + Math.sin(ang) * len, y: o.y + Math.cos(ang) * len });

/** IK 2 segmentos: devolve [junta, ponta]. `bend` escolhe o lado da junta. */
function ik(root: Pt, target: Pt, l1: number, l2: number, bend: 1 | -1): [Pt, Pt] {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const dist = Math.max(1e-3, Math.hypot(dx, dy));
  const d = Math.min(dist, l1 + l2 - 1e-3);
  const ux = dx / dist;
  const uy = dy / dist;
  const end = { x: root.x + ux * d, y: root.y + uy * d };
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const joint = { x: root.x + ux * a + bend * -uy * h, y: root.y + uy * a + bend * ux * h };
  return [joint, end];
}

interface SideSpec {
  hip: Pt;
  /** Inclinação do tronco em graus: 0 = vertical, + = pra frente (+x), 90 = deitado de bruços. */
  tilt: number;
  /** Direção cabeça: por padrão continua o tronco. Graus absolutos (0 = pra baixo). */
  headDir?: number;
  handNear: Pt; handFar?: Pt;
  /** +1 cotovelo pra trás/baixo, -1 pra frente/cima (depende da direção do braço). */
  elbowBend?: 1 | -1;
  footNear: Pt; footFar?: Pt;
  kneeBend?: 1 | -1;
  /** Calcanhar levantado (panturrilha): px acima do chão. */
  heelLift?: number;
}

function side(s: SideSpec): Skeleton {
  const { TORSO, NECK, HEAD_R, ARM, LEG, FOOT, GROUND } = FIG;
  const tr = (s.tilt * Math.PI) / 180;
  const up = { x: Math.sin(tr), y: -Math.cos(tr) };
  const shoulder = { x: s.hip.x + up.x * TORSO, y: s.hip.y + up.y * TORSO };
  let neck: Pt;
  let head: Pt;
  if (s.headDir !== undefined) {
    const hd = (s.headDir * Math.PI) / 180;
    neck = polar(shoulder, hd, NECK);
    head = polar(neck, hd, HEAD_R);
  } else {
    neck = { x: shoulder.x + up.x * NECK, y: shoulder.y + up.y * NECK };
    head = { x: neck.x + up.x * HEAD_R, y: neck.y + up.y * HEAD_R };
  }
  const eb = s.elbowBend ?? 1;
  const kb = s.kneeBend ?? -1;
  const armN = ik(shoulder, s.handNear, ARM, ARM, eb);
  const armF = ik(shoulder, s.handFar ?? s.handNear, ARM, ARM, eb);
  const lift = s.heelLift ?? 0;
  const leg = (foot: Pt): Pt[] => {
    const ankle = { x: foot.x, y: foot.y - lift };
    const [knee, a] = ik(s.hip, ankle, LEG, LEG, kb);
    const onFloor = foot.y >= GROUND - 1;
    const toe = onFloor
      ? { x: a.x + Math.sqrt(Math.max(0, FOOT * FOOT - lift * lift)), y: GROUND }
      : { x: a.x + FOOT * 0.9, y: a.y + FOOT * 0.3 };
    return [s.hip, knee, a, toe];
  };
  const legN = leg(s.footNear);
  const legF = leg(s.footFar ?? s.footNear);
  return {
    head,
    near: [[s.hip, shoulder, neck], [shoulder, armN[0], armN[1]], legN],
    far: [[shoulder, armF[0], armF[1]], legF],
    joints: [shoulder, armN[0], armN[1], s.hip, legN[1], legN[2]],
  };
}

// ---------------------------------------------------------------------------
// Interpolação de keyframes
// ---------------------------------------------------------------------------

const lerpPt = (a: Pt, b: Pt, k: number): Pt => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
const lerpLines = (a: Pt[][], b: Pt[][], k: number): Pt[][] =>
  a.map((line, i) => line.map((p, j) => lerpPt(p, b[i]?.[j] ?? p, k)));

export function lerpSkeleton(a: Skeleton, b: Skeleton, k: number): Skeleton {
  return {
    head: lerpPt(a.head, b.head, k),
    near: lerpLines(a.near, b.near, k),
    far: lerpLines(a.far, b.far, k),
    joints: a.joints.map((p, i) => lerpPt(p, b.joints[i] ?? p, k)),
    ...(a.props && { props: lerpLines(a.props, b.props ?? a.props, k) }),
  };
}

const ease = (k: number): number => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

/**
 * Loop por keyframes. `frames[i].hold` = fração do período parada no frame;
 * o resto é dividido igualmente entre as transições (fecha o ciclo no 1º).
 */
function keyLoop(frames: Skeleton[], periodMs: number, holdFrac = 0.15): (t: number) => Skeleton {
  const n = frames.length;
  return (t: number) => {
    const phase = ((t % periodMs) + periodMs) % periodMs / periodMs * n;
    const i = Math.floor(phase);
    const local = phase - i;
    const k = local < holdFrac ? 0 : (local - holdFrac) / (1 - holdFrac);
    return lerpSkeleton(frames[i], frames[(i + 1) % n], ease(k));
  };
}

// ---------------------------------------------------------------------------
// Keyframes de perfil
// ---------------------------------------------------------------------------

const G = FIG.GROUND;
const STAND_HIP = { x: 0, y: G - FIG.LEG * 2 };
const hangHands = (hip: Pt, tilt: number): Pt => {
  const tr = (tilt * Math.PI) / 180;
  return { x: hip.x + Math.sin(tr) * FIG.TORSO + 4, y: hip.y - Math.cos(tr) * FIG.TORSO + FIG.ARM * 2 - 2 };
};

const standSide = (armsForward = 0): Skeleton => {
  const shoulder = { x: 0, y: STAND_HIP.y - FIG.TORSO };
  const hand = polar(shoulder, (armsForward * Math.PI) / 180, FIG.ARM * 2 - 1);
  return side({ hip: STAND_HIP, tilt: 0, handNear: armsForward ? hand : hangHands(STAND_HIP, 0), footNear: { x: 0, y: G } });
};


function highKneeSide(near: boolean, lift = true): Skeleton {
  const planted = { x: -4, y: G };
  const raised = lift ? { x: 36, y: G - 48 } : { x: 4, y: G };
  return side({
    hip: STAND_HIP, tilt: 0,
    handNear: { x: -10, y: -54 }, handFar: { x: -14, y: -55 },
    elbowBend: -1,
    footNear: near ? raised : planted, footFar: near ? planted : raised,
  });
}

function marchSide(near: boolean): Skeleton {
  const raised = { x: 30, y: G - 33 };
  const planted = { x: -4, y: G };
  const forwardArm = { x: 27, y: 21 };
  const backArm = { x: -15, y: 30 };
  return side({
    hip: STAND_HIP, tilt: 1,
    handNear: near ? backArm : forwardArm, handFar: near ? forwardArm : backArm,
    footNear: near ? raised : planted, footFar: near ? planted : raised,
  });
}

export const controlledMarch = keyLoop([standSide(), marchSide(true), standSide(), marchSide(false)], 1900);

function crossKickSide(near: boolean, extended: boolean): Skeleton {
  const raised = extended ? { x: 87, y: STAND_HIP.y - 21 } : { x: 36, y: G - 48 };
  const planted = { x: -4, y: G };
  const reaching = extended ? { x: raised.x + 8, y: raised.y + 3 } : { x: 33, y: -14 };
  const otherHand = { x: -12, y: 20 };
  return side({
    hip: STAND_HIP, tilt: extended ? 30 : 4,
    handNear: near ? otherHand : reaching, handFar: near ? reaching : otherHand,
    footNear: near ? raised : planted, footFar: near ? planted : raised,
  });
}

function lungeWithArms(near: boolean): Skeleton {
  const hip = { x: 26, y: STAND_HIP.y + 31 };
  const lead = { x: 66, y: G };
  const trail = { x: -16, y: G };
  return side({
    hip, tilt: 4,
    handNear: { x: 33, y: hip.y - FIG.TORSO - 70 },
    handFar: { x: 29, y: hip.y - FIG.TORSO - 67 },
    footNear: near ? lead : trail, footFar: near ? trail : lead,
  });
}

const squatBottom = ((): Skeleton => {
  const hip = { x: -26, y: STAND_HIP.y + 44 };
  const tilt = 38;
  const tr = (tilt * Math.PI) / 180;
  const shoulder = { x: hip.x + Math.sin(tr) * FIG.TORSO, y: hip.y - Math.cos(tr) * FIG.TORSO };
  return side({ hip, tilt, handNear: { x: shoulder.x + 70, y: shoulder.y - 4 }, footNear: { x: 0, y: G } });
})();


const lungePose = (near: boolean, depth: number): Skeleton => {
  const hip = { x: 32, y: STAND_HIP.y + depth };
  const lead = { x: 66, y: G };
  const trail = { x: -8, y: G };
  return side({
    hip, tilt: 5, handNear: hangHands(hip, 5),
    footNear: near ? lead : trail, footFar: near ? trail : lead,
  });
};

const forwardLunge = keyLoop([
  standSide(), lungePose(true, 17), lungePose(true, 35), lungePose(true, 17),
  standSide(), lungePose(false, 17), lungePose(false, 35), lungePose(false, 17),
], 4200, .12);

const FLOOR_HAND = { x: 67, y: G };
const INCLINE_HAND = { x: 56, y: 75 };
const DIP_HAND = { x: -44, y: 77 };
const WALL_HAND = { x: 68, y: -14 };

const pressPose = (angle: number, hands: Pt, feetX: number): Skeleton => {
  const foot = { x: feetX, y: G };
  const b = angle * DEG;
  const hip = { x: foot.x + Math.cos(b) * (FIG.LEG * 2 - 1), y: G - 4 - Math.sin(b) * (FIG.LEG * 2 - 1) };
  return side({ hip, tilt: 90 - angle, handNear: hands, elbowBend: 1, footNear: foot, kneeBend: 1 });
};

function forearmHold(lateral = false): Skeleton {
  const angle = Math.asin((FIG.ARM - 4) / (FIG.LEG * 2 + FIG.TORSO)) / DEG;
  const pose = pressPose(angle, FLOOR_HAND, -92);
  const shoulder = pose.near[0][1];
  const elbow = { x: shoulder.x, y: G };
  const wrist = { x: elbow.x + FIG.ARM, y: G };
  const supportingArm = [shoulder, elbow, wrist];
  pose.near[1] = supportingArm;
  if (lateral) {
    pose.far[0] = [shoulder, { x: shoulder.x - 12, y: shoulder.y - 26 }, { x: shoulder.x - 24, y: shoulder.y - 54 }];
    pose.far[1] = pose.far[1].map(point => ({ x: point.x, y: point.y - 5 }));
  } else {
    pose.far[0] = supportingArm;
  }
  pose.joints[1] = elbow;
  pose.joints[2] = wrist;
  return pose;
}

function sitAgainstWall(): Skeleton {
  const hip = { x: -30, y: G - FIG.LEG };
  const pose = side({
    hip, tilt: 0, handNear: { x: 4, y: hip.y - 12 }, footNear: { x: 15, y: G },
  });
  const knee = { x: 15, y: hip.y };
  pose.joints[4] = knee;
  pose.near[2][1] = pose.far[1][1] = knee;
  return pose;
}

function wallPress(angle: number): Skeleton {
  const radians = angle * DEG;
  const foot = { x: -65, y: G };
  const hip = { x: foot.x + Math.sin(radians) * 92, y: G - Math.cos(radians) * 92 };
  return side({ hip, tilt: angle, handNear: WALL_HAND, elbowBend: 1, footNear: foot, kneeBend: 1 });
}

export const wallPushUp = keyLoop([wallPress(23), wallPress(39)], 2400, .18);


export function bandRow(time: number): Skeleton {
  const progress = (1 - Math.cos(time / 2800 * 2 * Math.PI)) / 2;
  return side({
    hip: STAND_HIP, tilt: 0, elbowBend: 1,
    handNear: { x: 64 - 54 * progress, y: -7 + 14 * progress },
    footNear: { x: 0, y: G }, footFar: { x: -7, y: G },
  });
}

export const GUIDE_PROPS: Readonly<Partial<Record<string, Pt[][]>>> = {
  wallSit: [[{ x: -33, y: -6 }, { x: -33, y: G }]],
  coachWallPush: [[{ x: WALL_HAND.x, y: -62 }, { x: WALL_HAND.x, y: G }]],
  dip: [
    [{ x: DIP_HAND.x - 42, y: DIP_HAND.y }, DIP_HAND, { x: DIP_HAND.x, y: G }],
    [{ x: DIP_HAND.x - 36, y: G }, { x: DIP_HAND.x - 36, y: 26 }],
  ],
  inclinePushup: [
    [INCLINE_HAND, { x: INCLINE_HAND.x + 42, y: INCLINE_HAND.y }, { x: INCLINE_HAND.x + 42, y: 26 }],
    [INCLINE_HAND, { x: INCLINE_HAND.x, y: G }],
    [{ x: INCLINE_HAND.x + 42, y: INCLINE_HAND.y }, { x: INCLINE_HAND.x + 42, y: G }],
  ],
  coachHang: [[{ x: -58, y: -99 }, { x: 58, y: -99 }]],
  coachScapula: [[{ x: -58, y: -99 }, { x: 58, y: -99 }]],
  coachPull: [[{ x: -58, y: -99 }, { x: 58, y: -99 }]],
  coachBand: [[{ x: 93, y: 7 }, { x: 93, y: G }]],
  'supino-halteres': [
    [{ x: -88, y: G - 26 }, { x: 10, y: G - 26 }],
    [{ x: -69, y: G - 26 }, { x: -69, y: G }],
    [{ x: -4, y: G - 26 }, { x: -4, y: G }],
  ],
};

const crunch = (elev: number): Skeleton => {
  const hip = { x: -12, y: G - 8 };
  const tilt = -(90 - elev); // deitado de costas, cabeça pra -x
  const tr = (tilt * Math.PI) / 180;
  const shoulder = { x: hip.x + Math.sin(tr) * FIG.TORSO, y: hip.y - Math.cos(tr) * FIG.TORSO };
  return side({
    hip, tilt,
    handNear: { x: shoulder.x + 26, y: shoulder.y - 26 + elev * 0.2 },
    elbowBend: -1,
    footNear: { x: 58, y: G },
    kneeBend: -1,
  });
};

const bridge = (lift: number): Skeleton => {
  const shoulderAnchor = { x: -72, y: G - 8 };
  const hip = { x: -8, y: G - 10 - lift * 44 };
  const dx = shoulderAnchor.x - hip.x;
  const dy = shoulderAnchor.y - hip.y;
  const tilt = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const tr = (tilt * Math.PI) / 180;
  const shoulder = { x: hip.x + Math.sin(tr) * FIG.TORSO, y: hip.y - Math.cos(tr) * FIG.TORSO };
  return side({
    hip, tilt, headDir: -94,
    handNear: { x: shoulder.x + 62, y: G - 3 },
    elbowBend: 1,
    footNear: { x: 60, y: G },
    kneeBend: -1,
  });
};

const calf = (lift: number): Skeleton => {
  const hip = { x: 0, y: STAND_HIP.y - lift };
  return side({ hip, tilt: 0, handNear: hangHands(hip, 0), footNear: { x: 0, y: G }, heelLift: lift });
};

const burpeeFrames: Skeleton[] = [
  standSide(),
  squatBottom,
  (() => { // agachado com mãos no chão
    const hip = { x: -20, y: STAND_HIP.y + 58 };
    return side({ hip, tilt: 62, handNear: FLOOR_HAND, footNear: { x: 0, y: G } });
  })(),
  pressPose(24, FLOOR_HAND, -92),
  (() => { // de volta ao agachado
    const hip = { x: -20, y: STAND_HIP.y + 58 };
    return side({ hip, tilt: 62, handNear: FLOOR_HAND, footNear: { x: 0, y: G } });
  })(),
  (() => { // salto com braços pra cima
    const hip = { x: 0, y: STAND_HIP.y - 16 };
    const shoulder = { x: 0, y: hip.y - FIG.TORSO };
    return side({ hip, tilt: 0, handNear: { x: 8, y: shoulder.y - FIG.ARM * 2 + 2 }, elbowBend: -1, footNear: { x: -4, y: G - 16 } });
  })(),
];

// Frontal: polichinelo em ângulos, igual aos animators legados.
const jumpingJack = (t: number): FigurePose => {
  const k = tri(t, 1000);
  return {
    ...NEUTRAL_POSE,
    laShoulder: (15 + 150 * k) * DEG, raShoulder: (15 + 150 * k) * DEG,
    laElbow: 0, raElbow: 0,
    llHip: 18 * DEG * k, rlHip: 18 * DEG * k,
    oy: -4 * k,
  };
};

// --- Catálogo 2.1 -----------------------------------------------------------

const easeTri = (t: number, period: number): number => ease(tri(t, period));

const skater = (t: number): FigurePose => {
  const p = swing(t, 1300);
  const m = Math.abs(p);
  const left = p > 0; // aterrissa na esquerda, direita cruza atrás
  const hop = Math.max(0, Math.cos((t / 1300) * Math.PI * 4)) * 6;
  return {
    ...NEUTRAL_POSE,
    laShoulder: (left ? 30 : -45 * m) * DEG, raShoulder: (!left ? 30 : -45 * m) * DEG,
    llHip: (left ? 6 : -22 * m) * DEG, llKnee: (left ? -40 * m : -55 * m) * DEG,
    rlHip: (!left ? 6 : -22 * m) * DEG, rlKnee: (!left ? -40 * m : -55 * m) * DEG,
    ox: (left ? -1 : 1) * 26 * m,
    oy: 8 * m - hop,
    tilt: (left ? 1 : -1) * 10 * m * DEG,
  };
};

const lateralRaise = (t: number): FigurePose => {
  const k = easeTri(t, 2200);
  return { ...NEUTRAL_POSE, laShoulder: (8 + 82 * k) * DEG, raShoulder: (8 + 82 * k) * DEG };
};

const jumpFrame = ((): Skeleton => {
  const hip = { x: 0, y: STAND_HIP.y - 18 };
  return side({ hip, tilt: 4, handNear: { x: -26, y: hip.y - 10 }, footNear: { x: 2, y: G - 18 } });
})();

const buttKick = (near: boolean): Skeleton => {
  const hip = STAND_HIP;
  const kicked = { x: hip.x - 34, y: hip.y + 24 };
  const planted = { x: 0, y: G };
  return side({
    hip, tilt: 6,
    handNear: near ? { x: 34, y: hip.y - 30 } : { x: -20, y: hip.y + 2 },
    handFar: near ? { x: -20, y: hip.y + 2 } : { x: 34, y: hip.y - 30 },
    elbowBend: -1,
    footNear: near ? kicked : planted,
    footFar: near ? planted : kicked,
  });
};

const climber = (knee: 'near' | 'far' | 'none'): Skeleton => {
  const feet = { x: -92, y: G };
  const b = (24 * Math.PI) / 180;
  const hip = { x: feet.x + Math.cos(b) * FIG.LEG * 2, y: feet.y - 4 - Math.sin(b) * FIG.LEG * 2 };
  const sh = { x: hip.x + Math.cos(b) * FIG.TORSO, y: hip.y - Math.sin(b) * FIG.TORSO };
  const tucked = { x: hip.x + 22, y: G - 8 };
  return side({
    hip: knee === 'none' ? hip : { x: hip.x, y: hip.y - 4 }, tilt: 90 - 24,
    handNear: { x: sh.x + 4, y: G }, elbowBend: 1,
    footNear: knee === 'near' ? tucked : feet,
    footFar: knee === 'far' ? tucked : feet,
    kneeBend: -1,
  });
};

const legRaise = (deg: number): Skeleton => {
  const hip = { x: -14, y: G - 8 };
  const a = (deg * Math.PI) / 180;
  const foot = { x: hip.x + Math.cos(a) * (FIG.LEG * 2 - 1), y: hip.y - Math.sin(a) * (FIG.LEG * 2 - 1) };
  const pose = side({ hip, tilt: -90, handNear: { x: hip.x - 8, y: G - 3 }, footNear: foot, kneeBend: -1, headDir: -90 });
  const shoulder = pose.near[0][1];
  const arm = [shoulder, { x: shoulder.x + 34, y: G - 3 }, { x: shoulder.x + 67, y: G - 3 }];
  pose.near[1] = pose.far[0] = arm;
  pose.joints[1] = arm[1];
  pose.joints[2] = arm[2];
  return pose;
};

const superman = (lift: number): Skeleton => {
  const hip = { x: -10, y: G - 10 };
  const chest = 2 + lift * 14;
  const tr = ((90 - chest) * Math.PI) / 180;
  const sh = { x: hip.x + Math.sin(tr) * FIG.TORSO, y: hip.y - Math.cos(tr) * FIG.TORSO };
  const legA = ((3 + lift * 12) * Math.PI) / 180;
  const foot = { x: hip.x - Math.cos(legA) * (FIG.LEG * 2 - 1), y: hip.y - Math.sin(legA) * (FIG.LEG * 2 - 1) };
  const armA = ((4 + lift * 16) * Math.PI) / 180;
  const hand = { x: sh.x + Math.cos(armA) * (FIG.ARM * 2 - 1), y: sh.y - Math.sin(armA) * (FIG.ARM * 2 - 1) };
  return side({ hip, tilt: 90 - chest, handNear: hand, footNear: foot, kneeBend: 1 });
};

/** Tríceps no banco: mãos na borda da cadeira (y ≈ assento), pés à frente. */
const dip = (depth: number): Skeleton => {
  const hip = { x: -30, y: 78 + depth * 34 };
  return side({
    hip, tilt: -4,
    handNear: DIP_HAND, elbowBend: 1,
    footNear: { x: 44, y: G }, kneeBend: -1,
  });
};


function standingRotation(time: number): Skeleton {
  const turn = swing(time, 2000);
  const pose = frontSkeleton({ ...NEUTRAL_POSE, laShoulder: 78 * DEG, raShoulder: 78 * DEG, laElbow: -88 * DEG, raElbow: -88 * DEG });
  const shoulderWidth = 1 - .4 * Math.abs(turn);
  const centerShift = 8 * turn;
  const width = (p: Pt): Pt => ({ x: centerShift + p.x * shoulderWidth, y: p.y });
  const torso = pose.near[0];
  pose.near[0] = [width(torso[0]), width(torso[1]), torso[2], torso[3], width(torso[4])];
  pose.near[1] = pose.near[1].map(width);
  pose.near[2] = pose.near[2].map(width);
  pose.near[3] = pose.near[3].map(width);
  pose.joints = pose.joints.map((point, index) => index < 4 ? width(point) : point);
  pose.head = width(pose.head);
  return pose;
}

function fixedFeet(pose: Skeleton, leftFoot: number, rightFoot: number, leftKnee: Pt, rightKnee: Pt): Skeleton {
  pose.near[4] = [pose.near[4][0], leftKnee, { x: leftFoot, y: G }, { x: leftFoot - 8, y: G }];
  pose.near[5] = [pose.near[5][0], rightKnee, { x: rightFoot, y: G }, { x: rightFoot + 8, y: G }];
  pose.joints.splice(4, 4, leftKnee, pose.near[4][2], rightKnee, pose.near[5][2]);
  return pose;
}

function lateralSquat(time: number): Skeleton {
  const shift = swing(time, 2400);
  const pose = frontSkeleton({
    ...NEUTRAL_POSE, ox: 17 * shift, oy: 18,
    laShoulder: 70 * DEG, raShoulder: 70 * DEG, laElbow: -65 * DEG, raElbow: -65 * DEG,
  });
  return fixedFeet(pose, -58, 58, { x: -48 + 4 * shift, y: G - 34 }, { x: 48 + 4 * shift, y: G - 34 });
}

function wideSquat(time: number): Skeleton {
  const depth = easeTri(time, 2200);
  const pose = frontSkeleton({
    ...NEUTRAL_POSE, oy: 5 + 27 * depth,
    laShoulder: 30 * DEG, raShoulder: 30 * DEG, laElbow: -105 * DEG, raElbow: -105 * DEG,
  });
  return fixedFeet(pose, -49, 49, { x: -40 - 7 * depth, y: G - 37 }, { x: 40 + 7 * depth, y: G - 37 });
}

function sideLunge(time: number): Skeleton {
  const direction = swing(time, 2800);
  const depth = Math.abs(direction);
  const shift = 34 * direction;
  const left = -22 - 53 * Math.max(0, -direction);
  const right = 22 + 53 * Math.max(0, direction);
  const pose = frontSkeleton({
    ...NEUTRAL_POSE, ox: shift, oy: 29 * depth, tilt: -direction * .13,
    laShoulder: 38 * DEG, raShoulder: 38 * DEG, laElbow: -95 * DEG, raElbow: -95 * DEG,
  });
  return fixedFeet(pose, left, right, { x: left + (shift / 2 + 5), y: G - 42 }, { x: right + (shift / 2 - 5), y: G - 42 });
}


function elbowKneeSameSide(time: number): Skeleton {
  const direction = swing(time, 2400);
  const progress = Math.abs(direction);
  const pose = frontSkeleton({
    ...NEUTRAL_POSE, tilt: direction * .16,
    laShoulder: 55 * DEG, raShoulder: 55 * DEG, laElbow: -106 * DEG, raElbow: -106 * DEG,
  });
  if (progress === 0) return pose;
  const left = direction < 0;
  const arm = pose.near[left ? 2 : 3];
  const leg = pose.near[left ? 4 : 5];
  const side = left ? -1 : 1;
  const knee = { x: leg[0].x + side * 42 * progress, y: leg[0].y + 46 - 63 * progress };
  leg[1] = knee;
  leg[2] = { x: leg[0].x + side * 10 * progress, y: G - 57 * progress };
  arm[1] = lerpPt(arm[1], knee, progress);
  arm[2] = { x: arm[1].x - side * 20, y: arm[1].y - 24 };
  pose.joints = pose.near.slice(2).flatMap(line => line.slice(1, 3));
  return pose;
}

function elbowKneeOpposite(time: number): Skeleton {
  const direction = swing(time, 2400);
  const progress = Math.abs(direction);
  const near = direction >= 0;
  const knee = { x: 42 * progress, y: STAND_HIP.y + 46 - 48 * progress };
  const foot = { x: 24 * progress, y: G - 62 * progress };
  const planted = { x: -4, y: G };
  const pose = side({
    hip: STAND_HIP, tilt: 9 * progress, handNear: { x: 8, y: -48 }, handFar: { x: -6, y: -50 },
    footNear: near ? foot : planted, footFar: near ? planted : foot, elbowBend: -1,
  });
  const arm = near ? pose.far[0] : pose.near[1];
  const leg = near ? pose.near[2] : pose.far[1];
  leg[1] = knee;
  arm[1] = lerpPt(arm[1], knee, progress);
  pose.joints = [pose.near[0][1], pose.near[1][1], pose.near[1][2], STAND_HIP, pose.near[2][1], pose.near[2][2]];
  return pose;
}

export type SkeletonAnimator = (t: number) => Skeleton;

const fromFront = (a: Animator): SkeletonAnimator => (t) => frontSkeleton(a(t));

function withDumbbells(pose: Skeleton): Skeleton {
  pose.props = [pose.near[1][2], pose.far[0][2]].flatMap(wrist => [
    [{ x: wrist.x - 11, y: wrist.y }, { x: wrist.x + 11, y: wrist.y }],
    [{ x: wrist.x - 9, y: wrist.y - 5 }, { x: wrist.x - 9, y: wrist.y + 5 }],
    [{ x: wrist.x + 9, y: wrist.y - 5 }, { x: wrist.x + 9, y: wrist.y + 5 }],
  ]);
  return pose;
}

function dumbbellBenchPose(pressed: boolean): Skeleton {
  const hip = { x: -5, y: G - 32 };
  const shoulder = { x: -75, y: hip.y };
  const wristY = pressed ? 24 : 68;
  const nearArm = [shoulder, pressed ? { x: -70, y: 60 } : { x: -42, y: 101 }, { x: pressed ? -66 : -42, y: wristY }];
  const farShoulder = { x: -79, y: hip.y - 6 };
  const farArm = [farShoulder, pressed ? { x: -81, y: 54 } : { x: -67, y: 82 }, { x: pressed ? -82 : -67, y: wristY - 10 }];
  const nearLeg = [hip, { x: 39, y: 82 }, { x: 45, y: G }, { x: 57, y: G }];
  const farLeg = [hip, { x: 31, y: 76 }, { x: 33, y: G }, { x: 44, y: G }];
  return withDumbbells({
    head: { x: -100, y: hip.y - 2 }, near: [[hip, shoulder, { x: -87, y: hip.y }], nearArm, nearLeg],
    far: [farArm, farLeg], joints: [shoulder, nearArm[1], nearArm[2], hip, nearLeg[1], nearLeg[2]],
  });
}

function romanianDeadlift(progress: number): Skeleton {
  const hip = { x: -5 - 32 * progress, y: STAND_HIP.y + 9 * progress };
  const tilt = 67 * progress;
  const shoulderX = hip.x + Math.sin(tilt * DEG) * FIG.TORSO;
  return withDumbbells(side({
    hip, tilt, handNear: { x: shoulderX + 6, y: 36 + progress * 49 },
    handFar: { x: shoulderX, y: 33 + progress * 48 }, footNear: { x: 0, y: G }, footFar: { x: -7, y: G },
  }));
}

function dumbbellFrontRaise(progress: number): Skeleton {
  const shoulder = { x: STAND_HIP.x, y: STAND_HIP.y - FIG.TORSO };
  const angle = 90 * progress * DEG;
  return withDumbbells(side({
    hip: STAND_HIP, tilt: 0, handNear: polar(shoulder, angle, 70),
    handFar: polar({ x: shoulder.x - 5, y: shoulder.y - 5 }, angle, 67),
    footNear: { x: 2, y: G }, footFar: { x: -6, y: G },
  }));
}

function coachSquat(depth: number, loaded: boolean): Skeleton {
  const hip = { x: -depth * .56, y: STAND_HIP.y + depth };
  const tilt = 2 + depth * .58;
  const shoulder = polar(hip, Math.PI - tilt * DEG, FIG.TORSO);
  const pose = side({
    hip, tilt,
    handNear: loaded ? { x: shoulder.x + 14, y: shoulder.y + 1 } : polar(shoulder, (12 + depth * 4) * DEG, 69),
    handFar: loaded ? { x: shoulder.x + 3, y: shoulder.y - 3 } : polar(shoulder, (7 + depth * 4) * DEG, 67),
    elbowBend: loaded ? 1 : -1, footNear: { x: 3, y: G }, footFar: { x: -6, y: G },
  });
  return loaded ? withDumbbells(pose) : pose;
}

function quadruped(): Skeleton {
  const pose = side({
    hip: { x: -30, y: G - 46 }, tilt: 90, headDir: 51,
    handNear: { x: 40, y: G }, handFar: { x: 48, y: G }, footNear: { x: -72, y: G - 3 },
  });
  const shoulder = pose.near[0][1];
  pose.near[1] = [shoulder, { x: 40, y: G - 23 }, { x: 40, y: G }];
  pose.far[0] = [shoulder, { x: 43, y: G - 24 }, { x: 48, y: G }];
  pose.near[2] = [pose.near[0][0], { x: -29, y: G }, { x: -70, y: G - 2 }, { x: -78, y: G }];
  pose.far[1] = [pose.near[0][0], { x: -36, y: G - 3 }, { x: -77, y: G - 5 }, { x: -85, y: G - 3 }];
  pose.joints[1] = pose.near[1][1];
  pose.joints[2] = pose.near[1][2];
  pose.joints[4] = pose.near[2][1];
  pose.joints[5] = pose.near[2][2];
  return pose;
}

function gluteKick(progress: number, near: boolean): Skeleton {
  const pose = quadruped();
  const hip = pose.near[0][0];
  const knee = polar(hip, (-5 - 85 * progress) * DEG, 46);
  const ankle = polar(knee, (-94 - 85 * progress) * DEG, 42);
  const toe = polar(ankle, (-70 - 65 * progress) * DEG, 9);
  if (near) {
    pose.near[2] = [hip, knee, ankle, toe];
    pose.joints[4] = knee;
    pose.joints[5] = ankle;
  } else {
    pose.far[1] = [hip, knee, ankle, toe];
  }
  return pose;
}

function highPlank(offset = 0): Skeleton {
  const hip = { x: offset - 3, y: G - 42 };
  const tilt = 64;
  const shoulder = polar(hip, (180 - tilt) * DEG, FIG.TORSO);
  const pose = side({
    hip, tilt, headDir: 65, handNear: { x: shoulder.x, y: G }, handFar: { x: shoulder.x + 8, y: G },
    footNear: { x: offset - 80, y: G }, footFar: { x: offset - 88, y: G }, kneeBend: 1,
  });
  pose.near[2][1] = lerpPt(hip, pose.near[2][2], .5);
  pose.far[1][1] = lerpPt(hip, pose.far[1][2], .5);
  pose.joints[4] = pose.near[2][1];
  return pose;
}

function plankSetup(nearExtended: boolean): Skeleton {
  const pose = highPlank();
  const hip = pose.near[0][0];
  pose.far[1] = [hip, { x: -7, y: G - 3 }, { x: -47, y: G - 5 }, { x: -54, y: G - 3 }];
  if (!nearExtended) {
    pose.near[2] = [hip, { x: -1, y: G }, { x: -41, y: G - 2 }, { x: -48, y: G }];
    pose.joints[4] = pose.near[2][1];
    pose.joints[5] = pose.near[2][2];
  }
  return pose;
}

function downwardDog(plank: Skeleton): Skeleton {
  return side({
    hip: { x: -10, y: G - 84 }, tilt: 127, headDir: 53, elbowBend: -1,
    handNear: plank.near[1][2], handFar: plank.far[0][2], footNear: plank.near[2][2], footFar: plank.far[1][2],
  });
}

function hollow(raised: boolean): Skeleton {
  const hip = { x: -11, y: G - 11 };
  const shoulder = { x: -78, y: raised ? G - 33 : G - 11 };
  const arm = [shoulder, { x: -43, y: G - (raised ? 42 : 18) }, { x: -8, y: G - (raised ? 48 : 19) }];
  const leg = raised
    ? [hip, { x: 32, y: G - 26 }, { x: 76, y: G - 40 }, { x: 85, y: G - 43 }]
    : [hip, { x: 19, y: G - 44 }, { x: 50, y: G - 1 }, { x: 61, y: G }];
  return {
    head: { x: -102, y: raised ? G - 49 : G - 14 },
    near: [[hip, shoulder, { x: -89, y: shoulder.y - 5 }], arm, leg],
    far: [arm.map(p => ({ x: p.x, y: p.y - 4 })), leg.map(p => ({ x: p.x, y: p.y - 4 }))],
    joints: [shoulder, arm[1], arm[2], hip, leg[1], leg[2]],
  };
}

function partialBridge(lift: number): Skeleton {
  const pose = bridge(lift);
  const shoulder = { x: -74, y: G - 10 };
  const arm = [shoulder, { x: -42, y: G - 2 }, { x: -9, y: G - 2 }];
  pose.head = { x: -100, y: G - FIG.HEAD_R };
  pose.near[0] = [pose.near[0][0], shoulder, { x: -87, y: G - 11 }];
  pose.near[1] = pose.far[0] = arm;
  pose.joints[0] = shoulder;
  pose.joints[1] = arm[1];
  pose.joints[2] = arm[2];
  return pose;
}

function holdDemo(start: Skeleton, finish: Skeleton, duration = 1250): SkeletonAnimator {
  return time => lerpSkeleton(start, finish, ease(Math.max(0, Math.min(1, time / duration))));
}

const plankFirstLeg = holdDemo(plankSetup(false), plankSetup(true), 625);
const plankSecondLeg = holdDemo(plankSetup(true), highPlank(), 625);
const dogStart = highPlank(39);

/** Animações da biblioteca indexadas pelo ID do exercício. */
export const LIBRARY_GUIDE_ANIMATIONS = {
  'supino-halteres': keyLoop([dumbbellBenchPose(true), dumbbellBenchPose(false)], 3000, .23),
  'terra-romeno': keyLoop([romanianDeadlift(0), romanianDeadlift(1)], 3400, .18),
  'elevacao-frontal': keyLoop([dumbbellFrontRaise(0), dumbbellFrontRaise(1)], 2800, .18),
  'agachamento-frontal-halteres': keyLoop([coachSquat(0, true), coachSquat(43, true)], 3200, .23),
  'agachamento-parcial': keyLoop([coachSquat(0, false), coachSquat(13, false)], 2200, .18),
  'prancha-alta': time => time < 625 ? plankFirstLeg(time) : plankSecondLeg(time - 625),
  'hollow-hold': holdDemo(hollow(false), hollow(true)),
  'ponte-gluteo-parcial': keyLoop([partialBridge(0), partialBridge(.3)], 2500, .23),
  'cachorro-olhando-para-baixo': holdDemo(dogStart, downwardDog(dogStart), 1600),
  'coice-gluteo': keyLoop([gluteKick(0, true), gluteKick(1, true), gluteKick(0, false), gluteKick(1, false)], 4200, .19),
} satisfies Readonly<Record<string, SkeletonAnimator>>;

/**
 * Uma animação por exercício do catálogo (chave = `poseKeyframes` do catálogo).
 * Período alinhado ao ritmo esperado de uma rep.
 */
export const GUIDE_ANIMATIONS: Record<string, SkeletonAnimator> = {
  trunkRotation: standingRotation,
  highKneeHandsHead: keyLoop([highKneeSide(true, false), highKneeSide(true), highKneeSide(false, false), highKneeSide(false)], 1600),
  elbowToKneeSide: elbowKneeSameSide,
  lateralStretch: fromFront(ANIMATORS.lateralStretch),
  lungeArmsUp: keyLoop([standSide(), lungeWithArms(true), standSide(), lungeWithArms(false)], 3200),
  squatLateralShift: lateralSquat,
  crossKick: keyLoop([standSide(), crossKickSide(true, false), crossKickSide(true, true), crossKickSide(true, false),
    standSide(), crossKickSide(false, false), crossKickSide(false, true), crossKickSide(false, false)], 2800, .12),
  twistKneePull: elbowKneeOpposite,
  lateralHopTwist: fromFront(ANIMATORS.lateralHopTwist),
  jumpingJack: fromFront(jumpingJack),
  squat: keyLoop([standSide(), squatBottom], 2000, 0.2),
  lunge: forwardLunge,
  pushup: keyLoop([pressPose(24, FLOOR_HAND, -92), pressPose(9, FLOOR_HAND, -92)], 2000, 0.2),
  plank: () => forearmHold(),
  crunch: keyLoop([crunch(4), crunch(38)], 2000, 0.2),
  gluteBridge: keyLoop([bridge(0), bridge(1)], 2400, 0.25),
  calfRaise: keyLoop([calf(0), calf(9)], 1500, 0.2),
  burpee: keyLoop(burpeeFrames, 4200, 0.12),
  sumoSquat: wideSquat,
  lateralLunge: sideLunge,
  skater: fromFront(skater),
  lateralRaise: fromFront(lateralRaise),
  jumpSquat: keyLoop([standSide(), squatBottom, jumpFrame], 1800, 0.12),
  buttKick: keyLoop([buttKick(true), buttKick(false)], 800, 0.1),
  mountainClimber: keyLoop([climber('near'), climber('none'), climber('far'), climber('none')], 1100, 0.05),
  legRaise: keyLoop([legRaise(3), legRaise(72)], 2400, 0.2),
  superman: keyLoop([superman(0), superman(1)], 2400, 0.3),
  dip: keyLoop([dip(0), dip(1)], 2000, 0.2),
  inclinePushup: keyLoop([pressPose(45, INCLINE_HAND, -65), pressPose(35, INCLINE_HAND, -65)], 2000, 0.2),
  wallSit: sitAgainstWall,
  sidePlank: () => forearmHold(true),
};

/** Pose "parada" representativa (card de descanso / miniaturas estáticas). */
export function guideStill(key: string, t = 450): Skeleton {
  const a = GUIDE_ANIMATIONS[key] ?? GUIDE_ANIMATIONS.squat;
  return a(t);
}
