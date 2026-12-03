import type { Pt, Skeleton, SkeletonAnimator } from './figurePoses.ts';

type Point = readonly [x: number, y: number];
type Limb = readonly [joint: Point, end: Point];
type Frame = {
  head: Point;
  chest: Point;
  hips: Point;
  leftArm: Limb;
  rightArm: Limb;
  leftLeg: Limb;
  rightLeg: Limb;
  front?: boolean;
  equipment?: readonly (readonly Point[])[];
  weights?: 'both' | 'left' | 'right' | 'hips';
  grip?: 0 | 1;
};

const ground = 127;
const pt = ([x, y]: Point): Pt => ({ x, y });
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const mixLimb = (a: Limb, b: Limb, t: number): Limb => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
export const change = (base: Frame, patch: Partial<Frame>): Frame => ({ ...base, ...patch });

export const stand: Frame = {
  head: [0, -60], chest: [0, -34], hips: [0, 34],
  leftArm: [[5, 1], [5, 34]], rightArm: [[-6, -1], [-7, 32]],
  leftLeg: [[1, 80], [1, ground]], rightLeg: [[-6, 80], [-6, ground]],
};
export const front: Frame = change(stand, {
  front: true,
  leftArm: [[-24, 1], [-22, 34]], rightArm: [[24, 1], [22, 34]],
  leftLeg: [[-18, 80], [-18, ground]], rightLeg: [[18, 80], [18, ground]],
});
export const squat: Frame = change(stand, {
  head: [15, -7], chest: [6, 17], hips: [-28, 76],
  leftArm: [[29, 13], [58, 10]], rightArm: [[23, 17], [49, 12]],
  leftLeg: [[16, 83], [1, ground]], rightLeg: [[8, 83], [-6, ground]],
});
export const hinge: Frame = change(stand, {
  head: [55, 8], chest: [31, 19], hips: [-35, 43],
  leftArm: [[27, 53], [28, 86]], rightArm: [[22, 52], [21, 84]],
  leftLeg: [[-13, 81], [1, ground]], rightLeg: [[-20, 81], [-6, ground]],
});
export const split: Frame = change(stand, {
  hips: [-3, 53], chest: [0, -15], head: [1, -42],
  leftArm: [[5, 21], [4, 50]], rightArm: [[-8, 20], [-9, 48]],
  leftLeg: [[25, 83], [43, ground]], rightLeg: [[-27, 92], [-56, ground]],
});
export const lunge: Frame = change(split, {
  hips: [-4, 80], chest: [0, 13], head: [0, -14],
  leftArm: [[7, 46], [6, 75]], rightArm: [[-6, 43], [-7, 73]],
  leftLeg: [[44, 81], [43, ground]], rightLeg: [[-23, 119], [-56, ground]],
});
export const plank: Frame = {
  head: [90, 51], chest: [67, 67], hips: [2, 91],
  leftArm: [[67, 98], [67, ground]], rightArm: [[73, 97], [75, ground]],
  leftLeg: [[-40, 109], [-84, ground]], rightLeg: [[-45, 107], [-93, ground]],
};
export const table: Frame = {
  head: [75, 74], chest: [52, 80], hips: [-17, 80],
  leftArm: [[52, 104], [52, ground]], rightArm: [[62, 103], [62, ground]],
  leftLeg: [[-18, ground], [-63, ground]], rightLeg: [[-26, 123], [-70, 123]],
};
export const supine: Frame = {
  head: [-99, 113], chest: [-72, 115], hips: [-6, 116],
  leftArm: [[-42, 123], [-11, 123]], rightArm: [[-48, 121], [-16, 121]],
  leftLeg: [[30, 83], [57, ground]], rightLeg: [[20, 85], [48, ground]],
};
export const prone: Frame = {
  head: [82, 113], chest: [56, 116], hips: [-11, 117],
  leftArm: [[89, 122], [119, 122]], rightArm: [[84, 119], [113, 119]],
  leftLeg: [[-55, 119], [-98, 122]], rightLeg: [[-58, 115], [-102, 118]],
};
export const seated: Frame = {
  head: [-20, 24], chest: [-13, 50], hips: [0, 115],
  leftArm: [[2, 78], [31, 91]], rightArm: [[-15, 83], [-39, 115]],
  leftLeg: [[39, 89], [64, ground]], rightLeg: [[29, 88], [55, ground]],
};
export const kneel: Frame = {
  head: [-22, -11], chest: [-20, 15], hips: [-20, 80],
  leftArm: [[-15, 47], [-14, 74]], rightArm: [[-24, 45], [-26, 73]],
  leftLeg: [[-20, ground], [-65, ground]], rightLeg: [[-27, 124], [-74, 124]],
};

export const bench = (left: number, right: number, y: number) => [
  [[left, y], [right, y]], [[left + 8, y], [left + 8, ground]], [[right - 8, y], [right - 8, ground]],
] satisfies Point[][];
export const highBar = [[[-60, -93], [60, -93]]] satisfies Point[][];

function line(frame: Frame, side: -1 | 1, arm: boolean): Pt[] {
  const origin = arm ? frame.chest : frame.hips;
  const [joint, end] = side === -1
    ? arm ? frame.leftArm : frame.leftLeg
    : arm ? frame.rightArm : frame.rightLeg;
  const spread = frame.front ? arm ? 23 : 15 : 0;
  const points = [pt([origin[0] + side * spread, origin[1]]), pt(joint), pt(end)];
  if (!arm) points.push(pt([end[0] + (frame.front ? side * 7 : 8), end[1]]));
  return points;
}

function dumbbell(center: Point, grip: number): Point[][] {
  const [x, y] = center;
  const axis: Point = [10 - grip * 8, grip * 8];
  const plate: Point = [grip * 4, 5 - grip * 3];
  const [dx, dy] = axis;
  const [px, py] = plate;
  return [
    [[x - dx, y - dy], [x + dx, y + dy]],
    [[x - dx - px, y - dy + py], [x - dx + px, y - dy - py]],
    [[x + dx - px, y + dy + py], [x + dx + px, y + dy - py]],
  ];
}

function render(frame: Frame, grip: number): Skeleton {
  const nearArm = line(frame, -1, true);
  const farArm = line(frame, 1, true);
  const nearLeg = line(frame, -1, false);
  const farLeg = line(frame, 1, false);
  const neck = pt(mix(frame.chest, frame.head, .48));
  const torso = frame.front
    ? [nearArm[0], farArm[0], farLeg[0], nearLeg[0], nearArm[0]]
    : [pt(frame.hips), pt(frame.chest), neck];
  const equipment = [...(frame.equipment ?? [])];
  if (frame.weights === 'both' || frame.weights === 'left') equipment.push(...dumbbell(frame.leftArm[1], grip));
  if (frame.weights === 'both' || frame.weights === 'right') equipment.push(...dumbbell(frame.rightArm[1], grip));
  if (frame.weights === 'hips') equipment.push(...dumbbell([frame.hips[0], frame.hips[1] - 7], grip));
  return {
    head: pt(frame.head),
    near: frame.front ? [torso, [pt(frame.chest), neck], nearArm, farArm, nearLeg, farLeg] : [torso, nearArm, nearLeg],
    far: frame.front ? [] : [farArm, farLeg],
    joints: [nearArm[1], nearArm[2], farArm[1], farArm[2], nearLeg[1], nearLeg[2], farLeg[1], farLeg[2]],
    props: equipment.map(points => points.map(pt)),
  };
}

function between(a: Frame, b: Frame, phase: number): Skeleton {
  const t = (1 - Math.cos(phase * Math.PI)) / 2;
  return render({
    ...a,
    head: mix(a.head, b.head, t), chest: mix(a.chest, b.chest, t), hips: mix(a.hips, b.hips, t),
    leftArm: mixLimb(a.leftArm, b.leftArm, t), rightArm: mixLimb(a.rightArm, b.rightArm, t),
    leftLeg: mixLimb(a.leftLeg, b.leftLeg, t), rightLeg: mixLimb(a.rightLeg, b.rightLeg, t),
  }, (a.grip ?? 0) + ((b.grip ?? 0) - (a.grip ?? 0)) * t);
}

export function reps(period: number, ...poses: Frame[]): SkeletonAnimator {
  return time => {
    const stage = ((time % period) + period) % period / period * poses.length;
    const start = Math.floor(stage);
    return between(poses[start], poses[(start + 1) % poses.length], stage - start);
  };
}

export function timed(...poses: Frame[]): SkeletonAnimator {
  return time => {
    const stage = Math.max(0, Math.min(poses.length - 1, time / 1000));
    const start = Math.min(poses.length - 2, Math.floor(stage));
    return between(poses[start], poses[start + 1], stage - start);
  };
}

export function mirror(frame: Frame): Frame {
  const flip = ([x, y]: Point): Point => [-x, y];
  const flipLimb = ([joint, end]: Limb): Limb => [flip(joint), flip(end)];
  return change(frame, {
    head: flip(frame.head), chest: flip(frame.chest), hips: flip(frame.hips),
    leftArm: flipLimb(frame.rightArm), rightArm: flipLimb(frame.leftArm),
    leftLeg: flipLimb(frame.rightLeg), rightLeg: flipLimb(frame.leftLeg),
  });
}

export function swapSides(frame: Frame): Frame {
  return change(frame, {
    leftArm: frame.rightArm, rightArm: frame.leftArm, leftLeg: frame.rightLeg, rightLeg: frame.leftLeg,
  });
}

export type { Frame };
