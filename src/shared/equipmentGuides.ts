import { bench, change, front, highBar, hinge, plank, reps, squat, stand, supine } from './guideRig.ts';
import type { Frame } from './guideRig.ts';
import type { SkeletonAnimator } from './figurePoses.ts';

const loadedStand = change(stand, { weights: 'both' });
const loadedFront = change(front, { weights: 'both' });
const loadedHinge = change(hinge, { weights: 'both' });
const shrug = change(loadedStand, {
  chest: [0, -43], leftArm: [[5, -7], [5, 26]], rightArm: [[-6, -9], [-7, 24]],
});
const nearBody = change(loadedStand, {
  leftArm: [[-18, -3], [1, -29]], rightArm: [[-23, -7], [-7, -31]],
});
const swingBottom = change(hinge, {
  weights: 'left', leftArm: [[8, 48], [-14, 73]], rightArm: [[12, 50], [-14, 73]],
  hips: [-40, 49], chest: [21, 17], head: [45, 9],
});
const swingTop = change(stand, {
  weights: 'left', leftArm: [[35, -32], [70, -33]], rightArm: [[29, -28], [70, -33]],
});
const floorPress = change(supine, {
  weights: 'both', leftArm: [[-42, 123], [-42, 86]], rightArm: [[-86, 118], [-86, 80]],
});
const floorPressTop = change(floorPress, {
  leftArm: [[-65, 80], [-61, 44]], rightArm: [[-77, 78], [-76, 42]],
});
const floorPressMid = change(floorPressTop, {
  leftArm: [[-52, 94], [-50, 58]], rightArm: [[-82, 92], [-82, 56]],
});
const floorPressLow = change(floorPressTop, {
  leftArm: [[-43, 109], [-43, 73]], rightArm: [[-86, 106], [-86, 70]],
});
const benchTop = bench(-91, 12, 101);
const benchPress = change(supine, {
  weights: 'both', equipment: benchTop,
  head: [-100, 93], chest: [-74, 94], hips: [-5, 96],
  leftLeg: [[39, 83], [45, 127]], rightLeg: [[31, 76], [34, 127]],
  leftArm: [[-69, 58], [-65, 22]], rightArm: [[-81, 57], [-77, 21]],
});
const diamondTop = change(benchPress, {
  leftArm: [[-67, 57], [-63, 21]], rightArm: [[-76, 57], [-75, 21]],
});
const diamondLow = change(diamondTop, {
  leftArm: [[-50, 94], [-63, 58]], rightArm: [[-64, 91], [-75, 57]],
});
const tateLow = change(benchPress, {
  leftArm: [[-34, 72], [-63, 53]], rightArm: [[-100, 72], [-79, 50]],
});
const skullTop = change(floorPressTop, {
  leftArm: [[-82, 81], [-91, 46]], rightArm: [[-95, 82], [-106, 48]],
});
const skullLow = change(skullTop, {
  leftArm: [[-82, 81], [-113, 93]], rightArm: [[-95, 82], [-126, 97]],
});
const pulloverTop = change(benchPress, {
  weights: 'left', leftArm: [[-69, 59], [-70, 25]], rightArm: [[-79, 59], [-70, 25]],
});
const pulloverLow = change(pulloverTop, {
  leftArm: [[-108, 76], [-141, 84]], rightArm: [[-112, 79], [-141, 84]],
});
const pecRaiseLeft = change(loadedFront, {
  leftArm: [[-2, -30], [31, -36]], rightArm: [[25, 1], [23, 35]],
});
const pecRaiseRight = change(loadedFront, {
  rightArm: [[2, -30], [-31, -36]],
});
const flyOpen = change(loadedFront, {
  leftArm: [[-58, -30], [-83, -18]], rightArm: [[58, -30], [83, -18]],
});
const flyLeftOver = change(flyOpen, {
  leftArm: [[-7, -33], [23, -30]], rightArm: [[7, -22], [-23, -22]],
});
const flyRightOver = change(flyOpen, {
  leftArm: [[-7, -22], [23, -22]], rightArm: [[7, -33], [-23, -30]],
});
const pendlayStart = change(loadedHinge, {
  head: [55, 29], chest: [30, 50], hips: [-36, 49],
  leftLeg: [[-8, 83], [1, 127]], rightLeg: [[-17, 84], [-6, 127]],
  leftArm: [[29, 85], [28, 122]], rightArm: [[21, 84], [21, 122]],
});
const pendlayPull = change(pendlayStart, {
  leftArm: [[-8, 33], [10, 62]], rightArm: [[-14, 32], [4, 59]],
});
const rowTop = change(loadedHinge, {
  leftArm: [[-7, 11], [8, 41]], rightArm: [[-15, 9], [1, 40]],
});
const reverseRowStart = change(loadedHinge, { grip: 1 });
const reverseRowTop = change(reverseRowStart, {
  leftArm: [[-8, 21], [-6, 52]], rightArm: [[-17, 22], [-15, 50]],
});
const supportedBank = bench(39, 87, 86);
const supportedStart = change(loadedHinge, {
  weights: 'left', equipment: supportedBank, chest: [31, 29], head: [53, 14],
  leftArm: [[18, 60], [16, 94]], rightArm: [[43, 58], [56, 86]],
  leftLeg: [[-9, 79], [8, 127]], rightLeg: [[-30, 84], [-47, 127]],
});
const supportedTop = change(supportedStart, {
  leftArm: [[-14, 20], [0, 50]],
});
const shoulderWeights = change(loadedFront, {
  leftArm: [[-48, -17], [-28, -46]], rightArm: [[48, -17], [28, -46]],
});
const pushDip = change(shoulderWeights, {
  hips: [0, 48], chest: [0, -21], head: [0, -47],
  leftArm: [[-48, -4], [-28, -33]], rightArm: [[48, -4], [28, -33]],
  leftLeg: [[-25, 86], [-18, 127]], rightLeg: [[25, 86], [18, 127]],
});
const overhead = change(shoulderWeights, {
  leftArm: [[-38, -65], [-28, -101]], rightArm: [[38, -65], [28, -101]],
});
const arnoldStart = change(shoulderWeights, {
  leftArm: [[-14, -3], [-10, -38]], rightArm: [[14, -3], [10, -38]], grip: 1,
});
const weightedSquat = change(squat, {
  weights: 'both', leftArm: [[12, 51], [19, 83]], rightArm: [[6, 50], [13, 82]],
});
const raisedWeights = change(loadedStand, {
  leftArm: [[35, -34], [70, -34]], rightArm: [[30, -31], [64, -31]],
});
const goodMorningUp = change(loadedStand, {
  leftArm: [[24, -10], [13, -42]], rightArm: [[15, -14], [1, -43]],
});
const goodMorningDown = change(loadedHinge, {
  leftArm: [[42, 45], [43, 13]], rightArm: [[35, 41], [31, 9]],
});
const uprightRow = change(loadedFront, {
  leftArm: [[-55, -18], [-18, -2]], rightArm: [[55, -18], [18, -2]],
});
const curlUp = change(loadedFront, {
  leftArm: [[-27, 0], [-24, -33]], rightArm: [[27, 0], [24, -33]], grip: 1,
});
const curlDown = change(loadedFront, { grip: 0 });
const zottmanTop = change(curlUp, { grip: 0 });
const renegade = change(plank, {
  weights: 'both', leftArm: [[67, 97], [67, 121]], rightArm: [[73, 95], [76, 121]],
  leftLeg: [[-43, 109], [-86, 127]], rightLeg: [[-46, 107], [-94, 127]],
});
const renegadeLeft = change(renegade, { leftArm: [[30, 60], [28, 90]] });
const renegadeRight = change(renegade, { rightArm: [[26, 57], [26, 86]] });
const oneLegHinge = change(loadedHinge, {
  hips: [-8, 39], head: [82, 20], chest: [57, 32],
  leftArm: [[57, 66], [53, 99]], rightArm: [[51, 65], [47, 98]],
  leftLeg: [[-5, 82], [1, 127]], rightLeg: [[-52, 43], [-97, 46]],
});
const heelSupport = bench(39, 96, 83);
const hamBridgeUp = change(supine, {
  equipment: heelSupport, leftLeg: [[29, 61], [66, 83]], rightLeg: [[24, 61], [57, 83]],
});
const hamBridgeTop = change(hamBridgeUp, {
  hips: [-7, 83], leftLeg: [[29, 57], [66, 83]], rightLeg: [[24, 56], [57, 83]],
});
const singleHeel = change(hamBridgeUp, { rightLeg: [[-5, 70], [-3, 27]] });
const singleHeelLift = change(hamBridgeTop, { rightLeg: [[-5, 39], [-3, -5]] });
const loadedHam = change(hamBridgeUp, {
  weights: 'hips', leftArm: [[-44, 111], [-7, 109]], rightArm: [[-42, 106], [-5, 109]],
});
const loadedHamLift = change(hamBridgeTop, {
  weights: 'hips', leftArm: [[-45, 100], [-7, 76]], rightArm: [[-43, 96], [-5, 76]],
});
const barHang = change(front, {
  hips: [0, 42], chest: [0, -24], head: [0, -51],
  leftArm: [[-25, -58], [-27, -93]], rightArm: [[25, -58], [27, -93]],
  leftLeg: [[-11, 85], [-18, 117]], rightLeg: [[15, 83], [18, 113]], equipment: highBar,
});
const barMid = change(barHang, {
  hips: [0, 17], chest: [0, -50], head: [0, -76],
  leftArm: [[-46, -68], [-27, -93]], rightArm: [[46, -68], [27, -93]],
  leftLeg: [[-11, 60], [-18, 92]], rightLeg: [[15, 58], [18, 88]],
});
const chinUp = change(barMid, {
  hips: [0, -7], chest: [0, -78], head: [0, -107],
  leftArm: [[-34, -43], [-27, -93]], rightArm: [[34, -43], [27, -93]],
  leftLeg: [[-11, 39], [-18, 72]], rightLeg: [[15, 38], [18, 68]],
});
const legRaiseHangSide: Frame = {
  head: [3, -56], chest: [5, -31], hips: [0, 37], front: false,
  leftArm: [[1, -64], [-4, -93]], rightArm: [[-6, -64], [-10, -93]],
  leftLeg: [[2, 77], [6, 115]], rightLeg: [[-5, 77], [-6, 113]], equipment: highBar,
};
const straightHangLegs = change(legRaiseHangSide, {
  leftLeg: [[43, 39], [85, 35]], rightLeg: [[39, 33], [80, 29]],
});
const negativePlatform = bench(23, 76, 72);
const negativeTop = change(chinUp, {
  leftLeg: [[21, 29], [39, 71]], rightLeg: [[28, 28], [51, 71]],
  equipment: [...highBar, ...negativePlatform],
});
const negativeMid = change(barMid, { equipment: negativeTop.equipment });
const negativeHang = change(barHang, { equipment: negativeTop.equipment });
const dipBars = [
  [[-44, 15], [62, 15]], [[-20, 15], [-20, 127]], [[53, 15], [53, 127]],
  [[-54, 10], [48, 10]],
] as const;
const dipsTop = change(stand, {
  head: [2, -80], chest: [2, -55], hips: [0, 12],
  leftArm: [[5, -20], [8, 15]], rightArm: [[-5, -25], [-5, 10]],
  leftLeg: [[1, 55], [-23, 92]], rightLeg: [[-6, 53], [-28, 88]], equipment: dipBars,
});
const dipsLow = change(dipsTop, {
  head: [25, -41], chest: [15, -18], hips: [-7, 45],
  leftArm: [[-24, 2], [8, 15]], rightArm: [[-30, -1], [-5, 10]],
  leftLeg: [[-3, 86], [-25, 113]], rightLeg: [[-10, 82], [-31, 110]],
});

export const equipmentGuideAnimations = {
  'barra-supinada-negativa': reps(4800, negativeTop, negativeTop, negativeMid, negativeHang, negativeHang),
  'terra-encolhimento': reps(3600, loadedStand, loadedHinge, loadedStand, shrug),
  'rosca-arrastada': reps(2800, loadedStand, nearBody),
  'balanco-halter': reps(2250, swingBottom, swingBottom, swingTop, swingBottom),
  'supino-chao-explosivo': reps(2250, floorPress, floorPressTop, floorPressMid, floorPressLow, floorPress),
  'pullover-halter': reps(3300, pulloverTop, pulloverLow),
  'mergulho-paralelas': reps(2800, dipsTop, dipsLow),
  'elevacao-peitoral': reps(3300, loadedFront, pecRaiseLeft, loadedFront, pecRaiseRight),
  'remada-pendlay': reps(2700, pendlayStart, pendlayPull, pendlayStart),
  'push-press': reps(2400, shoulderWeights, pushDip, overhead, shoulderWeights),
  'isometria-posterior-unilateral': reps(3400, singleHeel, singleHeelLift, singleHeelLift),
  'triceps-testa': reps(2700, skullTop, skullLow),
  'agachamento-elevacao-frontal': reps(3100, loadedStand, weightedSquat, raisedWeights, loadedStand),
  'remada-apoiada': reps(3000, supportedStart, supportedTop),
  'rosca-com-rotacao': reps(2800, curlDown, curlUp),
  'isometria-posterior-carga': reps(3400, loadedHam, loadedHamLift, loadedHamLift),
  'desenvolvimento-arnold': reps(3000, arnoldStart, shoulderWeights, overhead, shoulderWeights),
  'remada-curvada': reps(2750, loadedHinge, rowTop),
  'barra-supinada': reps(3200, barHang, barMid, chinUp, barMid),
  'supino-diamante': reps(3100, diamondTop, diamondLow),
  'bom-dia-halteres': reps(3200, goodMorningUp, goodMorningDown),
  'elevacao-pernas-barra': reps(3400, legRaiseHangSide, straightHangLegs, straightHangLegs),
  'cruzamento-peitoral': reps(3300, flyOpen, flyLeftOver, flyOpen, flyRightOver),
  'remada-renegada': reps(3800, renegade, renegadeLeft, renegade, renegadeRight),
  'remada-pegada-inversa': reps(2750, reverseRowStart, reverseRowTop),
  'supino-tate': reps(3000, benchPress, tateLow),
  'remada-alta': reps(2700, loadedFront, uprightRow),
  'terra-unilateral': reps(3200, loadedStand, oneLegHinge),
  'rosca-zottman': reps(3600, curlDown, curlUp, zottmanTop, loadedFront),
} satisfies Record<string, SkeletonAnimator>;
