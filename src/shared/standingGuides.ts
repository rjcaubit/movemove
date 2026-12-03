import { bench, change, front, hinge, lunge, mirror, reps, split, squat, stand, swapSides, timed } from './guideRig.ts';
import type { SkeletonAnimator } from './figurePoses.ts';

const armsUp = change(stand, {
  leftArm: [[13, -66], [20, -99]], rightArm: [[5, -66], [10, -99]],
});
const reachSquat = change(squat, {
  leftArm: [[39, 13], [70, 8]], rightArm: [[32, 16], [62, 12]],
});
const chair = change(squat, {
  hips: [-30, 67], chest: [-3, 5], head: [9, -21],
  leftArm: [[14, -24], [33, -55]], rightArm: [[8, -24], [26, -57]],
  leftLeg: [[16, 79], [1, 127]], rightLeg: [[9, 78], [-6, 127]],
});
const chestStretch = change(stand, {
  chest: [5, -37], head: [8, -63],
  leftArm: [[-11, -10], [-31, 19]], rightArm: [[-16, -9], [-31, 19]],
});
const calfLoad = change(stand, {
  hips: [-1, 39], chest: [0, -29], head: [0, -55],
  leftLeg: [[8, 83], [1, 127]], rightLeg: [[1, 83], [-6, 127]],
});
const calfAir = change(stand, {
  hips: [0, 20], chest: [0, -48], head: [0, -74],
  leftArm: [[7, -14], [8, 21]], rightArm: [[-4, -14], [-6, 20]],
  leftLeg: [[1, 66], [1, 113]], rightLeg: [[-6, 66], [-6, 113]],
});
const crossToe = change(front, {
  head: [33, 35], chest: [17, 49], hips: [-8, 40],
  leftArm: [[26, 78], [42, 119]], rightArm: [[52, 41], [73, 27]],
  leftLeg: [[-48, 79], [-48, 127]], rightLeg: [[36, 81], [42, 127]],
});
const toeStance = change(front, {
  leftLeg: [[-41, 81], [-48, 127]], rightLeg: [[37, 81], [42, 127]],
});
const reachThrough = change(toeStance, {
  hips: [-5, 51], chest: [22, 28], head: [44, 23],
  leftArm: [[28, 56], [56, 61]], rightArm: [[48, 56], [36, 84]],
});
const reachOpen = change(reachThrough, {
  chest: [23, 23], head: [32, -2],
  leftArm: [[-24, 51], [-38, 80]], rightArm: [[59, -5], [61, -38]],
});
const rollDown = change(hinge, {
  hips: [-16, 40], chest: [37, 70], head: [48, 94],
  leftArm: [[52, 92], [51, 122]], rightArm: [[44, 91], [41, 121]],
  leftLeg: [[7, 83], [1, 127]], rightLeg: [[0, 83], [-6, 127]],
});
const rollStart = change(stand, { head: [12, -52], chest: [5, -32] });
const runKnee = change(stand, {
  head: [4, -69], chest: [4, -43], hips: [0, 24],
  leftArm: [[-16, -15], [-36, -2]], rightArm: [[15, -16], [42, -35]],
  leftLeg: [[46, 26], [49, 65]], rightLeg: [[-13, 69], [-8, 121]],
});
const runSwitch = change(calfAir, {
  leftArm: [[12, -14], [24, -30]], rightArm: [[-16, -18], [-24, 7]],
});
const crunchKnee = change(stand, {
  head: [18, -48], chest: [10, -24], hips: [-5, 34],
  leftArm: [[29, -2], [12, -36]], rightArm: [[19, 2], [2, -34]],
  leftLeg: [[44, 37], [52, 78]], rightLeg: [[-6, 81], [-6, 127]],
});
const kneeReady = change(stand, {
  leftArm: [[23, -9], [4, -47]], rightArm: [[-19, -10], [-6, -48]],
});
const chopHigh = change(front, {
  leftArm: [[-24, -62], [-45, -84]], rightArm: [[-1, -47], [-45, -84]],
});
const chopLow = change(front, {
  hips: [-8, 35], chest: [6, -29], head: [12, -56],
  leftArm: [[-1, 8], [45, 30]], rightArm: [[35, 5], [45, 30]],
  rightLeg: [[45, 53], [54, 92]],
});
const sideStance = change(front, {
  hips: [0, 52], chest: [0, -13], head: [0, -40],
  leftLeg: [[-35, 86], [-43, 127]], rightLeg: [[35, 86], [43, 127]],
});
const sideStep = change(sideStance, {
  hips: [-28, 53], chest: [-27, -13], head: [-27, -40],
  leftLeg: [[-62, 84], [-73, 127]], rightLeg: [[-6, 86], [12, 123]],
  leftArm: [[-48, 14], [-26, -5]], rightArm: [[-6, 16], [9, 2]],
});
const sideClose = change(sideStep, { rightLeg: [[-10, 90], [-23, 127]] });
const crouchStep = change(sideStep, {
  head: [-22, -16], chest: [-25, 10], hips: [-28, 73],
  leftLeg: [[-58, 101], [-65, 127]], rightLeg: [[3, 91], [15, 121]],
  leftArm: [[-44, 39], [-24, 21]], rightArm: [[7, 38], [-10, 21]],
});
const crouchClose = change(crouchStep, {
  leftLeg: [[-58, 101], [-65, 127]], rightLeg: [[-9, 104], [-20, 127]],
});
const sideLunge = change(sideStance, {
  hips: [-46, 72], chest: [-38, 9], head: [-37, -18],
  leftLeg: [[-72, 87], [-72, 127]], rightLeg: [[6, 99], [56, 127]],
});
const lungeTouch = change(sideLunge, {
  chest: [-47, 46], head: [-49, 25], rightArm: [[-49, 80], [-70, 121]],
  leftArm: [[-79, 71], [-96, 89]],
});
const lungeReach = change(sideLunge, {
  leftArm: [[-43, 0], [-19, -7]], rightArm: [[-1, 0], [26, -8]],
});
const tree = change(front, {
  hips: [-18, 34], chest: [-18, -35], head: [-18, -61],
  leftLeg: [[-21, 80], [-21, 127]], rightLeg: [[38, 56], [-7, 50]],
  leftArm: [[-52, -11], [-17, -25]], rightArm: [[16, -11], [-17, -25]],
});
const eagle = change(front, {
  hips: [-9, 57], chest: [-7, -10], head: [-5, -36],
  leftLeg: [[-15, 91], [-13, 127]], rightLeg: [[-23, 83], [-9, 114]],
  leftArm: [[-2, 9], [10, -28]], rightArm: [[-14, 3], [8, -30]],
});
const reverseLunge = change(lunge, {
  head: [26, -18], chest: [23, 9], hips: [10, 73],
  leftLeg: [[44, 79], [34, 127]], rightLeg: [[-27, 110], [-60, 127]],
  leftArm: [[20, 44], [50, 28]], rightArm: [[-4, 32], [-28, 53]],
});
const reverseSet = change(stand, {
  hips: [34, 34], chest: [34, -34], head: [34, -60],
  leftLeg: [[34, 80], [34, 127]], rightLeg: [[27, 80], [27, 127]],
  leftArm: [[36, 0], [36, 34]], rightArm: [[27, 0], [27, 34]],
});
const kneeDrive = change(reverseSet, {
  rightLeg: [[76, 29], [86, 66]],
  leftArm: [[27, -6], [59, -24]], rightArm: [[15, -5], [-9, 8]],
});
const curtsy = change(front, {
  hips: [-24, 69], chest: [-18, 3], head: [-18, -23],
  leftLeg: [[-40, 87], [-34, 127]], rightLeg: [[-56, 105], [-69, 127]],
  leftArm: [[-46, 27], [-16, 20]], rightArm: [[9, 28], [-16, 20]],
});
const lungeFlight = change(split, {
  hips: [-2, 23], chest: [1, -45], head: [1, -71],
  leftLeg: [[18, 64], [25, 104]], rightLeg: [[-16, 64], [-27, 104]],
});
const dancer = change(stand, {
  hips: [-15, 34], chest: [38, -10], head: [62, -21],
  leftLeg: [[-15, 81], [-15, 127]], rightLeg: [[-57, 43], [-60, 1]],
  leftArm: [[68, -19], [99, -38]], rightArm: [[2, -10], [-60, 1]],
});
const warrior = change(stand, {
  head: [77, 23], chest: [54, 33], hips: [-13, 36],
  leftLeg: [[-14, 82], [-14, 127]], rightLeg: [[-59, 38], [-104, 40]],
  leftArm: [[88, 28], [123, 26]], rightArm: [[86, 36], [119, 34]],
});
const raisedLunge = change(lunge, {
  leftArm: [[8, -21], [13, -55]], rightArm: [[-1, -20], [4, -54]],
});
const dynamicReach = change(lunge, {
  head: [10, -13], chest: [6, 13],
  leftArm: [[39, -3], [67, -24]], rightArm: [[33, 2], [62, -18]],
});
const swingLunge = change(lunge, {
  leftArm: [[-28, 36], [-55, 52]], rightArm: [[28, -8], [53, -23]],
});
const kneeTwist = change(front, {
  hips: [-13, 35], chest: [6, -24], head: [20, -49],
  leftArm: [[-1, 1], [35, -4]], rightArm: [[43, -10], [26, -17]],
  leftLeg: [[-28, 84], [-33, 127]], rightLeg: [[44, 37], [40, 81]],
});
const wideSquat = change(sideStance, {
  hips: [0, 76], chest: [0, 12], head: [0, -15],
  leftLeg: [[-53, 87], [-48, 127]], rightLeg: [[53, 87], [48, 127]],
  leftArm: [[-38, 38], [-2, 21]], rightArm: [[38, 38], [-2, 21]],
});
const kickReach = change(stand, {
  head: [28, -49], chest: [13, -27], hips: [-10, 35],
  leftArm: [[37, -4], [65, 23]], rightArm: [[-13, 1], [-32, 20]],
  leftLeg: [[-10, 81], [-12, 127]], rightLeg: [[35, 35], [79, 25]],
});
const frontKick = change(kickReach, {
  head: [0, -60], chest: [-4, -32], leftArm: [[23, -9], [14, -24]], rightArm: [[-26, -10], [-25, -41]],
  rightLeg: [[36, 38], [77, 52]],
});
const narrowAir = change(front, {
  hips: [0, 20], chest: [0, -44], head: [0, -70],
  leftLeg: [[-14, 62], [-13, 105]], rightLeg: [[14, 62], [13, 105]],
});
const narrowStand = change(front, { leftLeg: [[-9, 80], [-9, 127]], rightLeg: [[9, 80], [9, 127]] });
const frontalJackPeak = change(narrowAir, {
  leftLeg: [[-30, 61], [-48, 115]], rightLeg: [[30, 61], [48, 115]],
  leftArm: [[-6, -42], [9, -42]], rightArm: [[39, -40], [54, -40]],
});
const frontalJackLand = change(frontalJackPeak, {
  hips: [0, 36], chest: [0, -28], head: [0, -54],
  leftArm: [[-6, -26], [9, -26]], rightArm: [[39, -24], [54, -24]],
  leftLeg: [[-30, 83], [-48, 127]], rightLeg: [[30, 83], [48, 127]],
});
const bulgarianBench = bench(-91, -48, 87);
const bulgarianUp = change(split, {
  hips: [6, 32], chest: [10, -33], head: [12, -59],
  leftLeg: [[32, 82], [39, 127]], rightLeg: [[-27, 58], [-64, 87]],
  leftArm: [[17, 0], [16, 35]], rightArm: [[2, 0], [2, 34]],
  weights: 'both', equipment: bulgarianBench,
});
const bulgarianDown = change(bulgarianUp, {
  hips: [1, 73], chest: [17, 9], head: [22, -15],
  leftLeg: [[43, 83], [39, 127]], rightLeg: [[-22, 109], [-64, 87]],
  leftArm: [[21, 44], [23, 76]], rightArm: [[12, 43], [13, 75]],
});
const frontStep = change(front, {
  hips: [-24, 36], chest: [-22, -30], head: [-22, -56],
  leftLeg: [[-51, 82], [-65, 127]], rightLeg: [[-7, 79], [2, 127]],
});
const frontClose = change(frontStep, { rightLeg: [[-18, 81], [-29, 127]] });
const clap = change(frontClose, { leftArm: [[-38, -7], [-21, -13]], rightArm: [[-5, -7], [-21, -13]] });
const stepCurl = change(frontStep, { leftArm: [[-51, 2], [-46, -30]], rightArm: [[5, 3], [1, -29]] });
const stepPunch = change(frontStep, {
  head: [-17, -58], chest: [-14, -32],
  leftArm: [[-41, -11], [-29, -34]], rightArm: [[26, -33], [57, -37]],
});
const stepPush = change(frontStep, { leftArm: [[-45, -20], [-40, -21]], rightArm: [[3, -20], [0, -21]] });

export const standingGuideAnimations = {
  'rotacao-inclinada': reps(4200, toeStance, reachThrough, reachOpen, reachThrough, toeStance, mirror(reachThrough), mirror(reachOpen), mirror(reachThrough)),
  'saltitos-panturrilha': reps(820, calfLoad, calfAir, stand),
  'postura-cadeira': timed(stand, armsUp, chair),
  'toque-cruzado-pe': reps(3000, toeStance, crossToe, toeStance, mirror(crossToe)),
  'enrolamento-coluna': reps(3400, stand, rollStart, rollDown, rollStart),
  'corrida-joelho-alto': reps(1000, runKnee, runSwitch, swapSides(runKnee), swapSides(runSwitch)),
  'joelho-alto-abdominal': reps(2600, kneeReady, crunchKnee, kneeReady, swapSides(crunchKnee)),
  'marcha-corte-diagonal': reps(3400, chopHigh, chopLow, mirror(chopHigh), mirror(chopLow)),
  'deslocamento-lateral-rapido': reps(2200, sideStance, sideStep, sideClose, sideStep, sideStance, mirror(sideStep), mirror(sideClose), mirror(sideStep)),
  'alongamento-manguito': timed(stand, chestStretch),
  'afundo-lateral-toque': reps(3400, sideStance, sideLunge, lungeTouch, sideStance, mirror(sideLunge), mirror(lungeTouch)),
  'agachamento-base-dividida': reps(3000, split, lunge),
  'passo-palmas': reps(2400, front, frontStep, clap, frontStep, front, mirror(frontStep), mirror(clap), mirror(frontStep)),
  'passo-rosca': reps(2400, front, stepCurl, frontClose, front, mirror(stepCurl), mirror(frontClose)),
  'passo-soco': reps(2000, front, stepPunch, frontClose, front, mirror(stepPunch), mirror(frontClose)),
  'passo-empurrao': reps(2200, front, stepPush, frontClose, front, mirror(stepPush), mirror(frontClose)),
  'postura-arvore': timed(front, tree, tree, front, mirror(tree)),
  'agachamento-queda': reps(1800, narrowStand, narrowAir, wideSquat, sideStance),
  'postura-aguia': timed(front, eagle, eagle, front, mirror(eagle)),
  'afundo-alcance': timed(stand, split, raisedLunge, raisedLunge, swapSides(raisedLunge)),
  'afundo-reverso': reps(3500, reverseSet, reverseLunge, reverseSet, swapSides(reverseLunge)),
  'agachamento-alcance': reps(2800, armsUp, stand, reachSquat, stand),
  'caminhada-agachada': reps(3300, wideSquat, crouchStep, crouchClose, crouchStep, wideSquat, mirror(crouchStep), mirror(crouchClose), mirror(crouchStep)),
  'polichinelo-frontal': reps(1100, narrowStand, narrowAir, frontalJackLand, frontalJackPeak),
  'agachamento-bulgaro': reps(3300, bulgarianUp, bulgarianDown),
  'afundo-cruzado': reps(3200, front, curtsy, front, mirror(curtsy)),
  'postura-dancarino': timed(stand, dancer, dancer, stand, swapSides(dancer)),
  'afundo-com-salto': reps(1600, lunge, lungeFlight, swapSides(lunge), swapSides(lungeFlight)),
  'alcance-afundo-dinamico': reps(3200, stand, dynamicReach, raisedLunge, stand, swapSides(dynamicReach), swapSides(raisedLunge)),
  'afundo-reverso-joelhada': reps(3800, reverseSet, reverseLunge, kneeDrive, reverseSet, swapSides(reverseLunge), swapSides(kneeDrive)),
  'agachamento-chute': reps(3400, squat, frontKick, stand, squat, swapSides(frontKick), stand),
  'agachamento-torcao': reps(3400, wideSquat, kneeTwist, sideStance, wideSquat, mirror(kneeTwist), sideStance),
  'passo-afundo': reps(3200, front, frontStep, lungeReach, frontStep, front, mirror(frontStep), mirror(lungeReach), mirror(frontStep)),
  'balanco-afundo': reps(3000, stand, swingLunge, stand, swapSides(swingLunge)),
  'chute-toque-ponta': reps(2800, stand, kickReach, stand, swapSides(kickReach)),
  'postura-guerreiro-3': timed(stand, warrior, warrior, stand, swapSides(warrior)),
} satisfies Record<string, SkeletonAnimator>;

