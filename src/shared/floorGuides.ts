import { bench, change, front, hinge, kneel, mirror, plank, prone, reps, seated, stand, supine, swapSides, table, timed } from './guideRig.ts';
import type { SkeletonAnimator } from './figurePoses.ts';

const butterfly = change(seated, {
  front: true, head: [0, 18], chest: [0, 45], hips: [0, 104],
  leftLeg: [[-53, 107], [-2, 123]], rightLeg: [[53, 107], [2, 123]],
  leftArm: [[-30, 79], [-5, 119]], rightArm: [[30, 79], [5, 119]],
});
const butterflyReach = change(butterfly, {
  head: [0, 56], chest: [0, 76],
  leftArm: [[-20, 102], [-16, 127]], rightArm: [[20, 102], [16, 127]],
});
const camel = change(kneel, {
  head: [-63, 1], chest: [-37, 16], hips: [-13, 81],
  leftArm: [[-46, 50], [-65, 91]], rightArm: [[-51, 54], [-72, 94]],
});
const camelDeep = change(camel, {
  head: [-89, 22], chest: [-57, 24], hips: [-14, 81],
  leftArm: [[-62, 59], [-65, 114]], rightArm: [[-69, 60], [-73, 114]],
});
const deadBone = change(supine, {
  leftLeg: [[-6, 72], [38, 72]], rightLeg: [[-12, 66], [31, 66]],
  leftArm: [[-70, 80], [-70, 45]], rightArm: [[-78, 80], [-78, 45]],
});
const deadCrunch = change(deadBone, {
  head: [-83, 83], chest: [-59, 93],
  leftArm: [[-28, 79], [-4, 68]], rightArm: [[-75, 65], [-79, 37]],
  rightLeg: [[-26, 67], [16, 65]],
});
const reachUp = change(supine, {
  leftArm: [[-72, 82], [-72, 48]], rightArm: [[-79, 82], [-79, 48]],
});
const reachUpCrunch = change(reachUp, {
  chest: [-66, 96], head: [-89, 87],
  leftArm: [[-64, 63], [-64, 29]], rightArm: [[-72, 64], [-73, 30]],
});
const hundredBase = change(deadBone, {
  head: [-82, 85], chest: [-62, 97],
  leftArm: [[-27, 102], [9, 104]], rightArm: [[-28, 96], [8, 98]],
});
const hundredPulse = change(hundredBase, {
  leftArm: [[-27, 94], [9, 90]], rightArm: [[-28, 88], [8, 84]],
});
const proneI = change(prone, {
  leftArm: [[90, 109], [125, 106]], rightArm: [[85, 108], [120, 103]],
});
const proneILift = change(proneI, {
  leftArm: [[90, 98], [125, 87]], rightArm: [[85, 97], [120, 85]],
});
const sideSit = change(front, {
  hips: [0, 110], chest: [0, 45], head: [0, 20],
  leftLeg: [[-45, 107], [-12, 126]], rightLeg: [[42, 105], [6, 122]],
  leftArm: [[-44, 77], [-62, 124]], rightArm: [[25, 82], [22, 111]],
});
const sideSitReach = change(sideSit, {
  chest: [-28, 53], head: [-48, 32],
  leftArm: [[-56, 85], [-62, 124]], rightArm: [[-23, 24], [-55, 9]],
});
const spinalCenter = change(deadBone, {
  leftArm: [[-89, 121], [-123, 121]], rightArm: [[-58, 110], [-38, 110]],
});
const spinalSide = change(spinalCenter, {
  leftLeg: [[26, 106], [62, 124]], rightLeg: [[22, 100], [59, 119]],
});
const spinalFar = change(spinalCenter, {
  leftLeg: [[23, 92], [49, 91]], rightLeg: [[32, 99], [54, 102]],
});
const twistCrunchStart = change(supine, {
  leftArm: [[-76, 81], [-97, 104]], rightArm: [[-89, 86], [-103, 105]],
});
const twistCrunch = change(twistCrunchStart, {
  chest: [-58, 93], head: [-80, 78],
  leftArm: [[-33, 76], [-79, 68]], rightArm: [[-75, 66], [-85, 71]],
});
const zSit = change(sideSit, {
  leftLeg: [[-46, 114], [-10, 125]], rightLeg: [[47, 116], [59, 83]],
});
const zFold = change(zSit, {
  chest: [-33, 80], head: [-57, 75],
  leftArm: [[-60, 100], [-75, 127]], rightArm: [[-32, 106], [-41, 127]],
});
const zReach = change(zSit, {
  hips: [-18, 77], chest: [-40, 27], head: [-55, 7],
  leftArm: [[-62, 71], [-62, 124]], rightArm: [[-31, -2], [-52, -25]],
});
const birdExtended = change(table, {
  leftArm: [[88, 77], [124, 75]], rightLeg: [[-59, 81], [-106, 82]],
});
const birdCrunch = change(table, {
  chest: [49, 84], head: [70, 97],
  leftArm: [[16, 105], [29, 71]], rightLeg: [[21, 108], [-6, 75]],
});
const forearms = change(plank, {
  head: [83, 76], chest: [60, 83], hips: [-6, 104],
  leftArm: [[60, 127], [96, 127]], rightArm: [[65, 125], [102, 125]],
  leftLeg: [[-44, 115], [-84, 127]], rightLeg: [[-49, 114], [-93, 127]],
});
const halfPlank = change(plank, {
  head: [85, 68], chest: [63, 77], hips: [-2, 99],
  leftArm: [[61, 103], [67, 127]], rightArm: [[65, 125], [102, 125]],
});
const declineBench = bench(-118, -70, 91);
const decline = change(plank, {
  head: [96, 49], chest: [73, 64], hips: [7, 77], equipment: declineBench,
  leftArm: [[73, 95], [73, 127]], rightArm: [[79, 94], [81, 127]],
  leftLeg: [[-44, 84], [-96, 91]], rightLeg: [[-48, 84], [-104, 91]],
});
const declineLow = change(decline, {
  head: [101, 100], chest: [77, 109], hips: [9, 101],
  leftArm: [[42, 98], [73, 127]], rightArm: [[48, 98], [81, 127]],
  leftLeg: [[-44, 96], [-96, 91]], rightLeg: [[-48, 96], [-104, 91]],
});
const pushLow = change(plank, {
  head: [95, 102], chest: [71, 112], hips: [3, 119],
  leftArm: [[37, 108], [67, 127]], rightArm: [[45, 105], [75, 127]],
  leftLeg: [[-41, 122], [-84, 127]], rightLeg: [[-46, 119], [-93, 127]],
});
const diamondHands = change(plank, {
  leftArm: [[64, 97], [70, 127]], rightArm: [[74, 97], [70, 127]],
});
const diamondPress = change(pushLow, {
  leftArm: [[47, 105], [70, 127]], rightArm: [[58, 101], [70, 127]],
});
const lateralPushStart = change(plank, {
  leftArm: [[62, 97], [54, 127]], rightArm: [[77, 95], [87, 127]],
});
const lateralPushWide = change(lateralPushStart, { leftArm: [[71, 96], [100, 127]] });
const lateralPushLow = change(pushLow, {
  head: [110, 105], chest: [86, 112], hips: [12, 119],
  leftArm: [[63, 104], [100, 127]], rightArm: [[60, 102], [87, 127]],
});
const plancheLean = change(plank, {
  hips: [18, 91], chest: [84, 66], head: [109, 52],
  leftArm: [[77, 96], [67, 127]], rightArm: [[83, 95], [75, 127]],
});
const plancheLow = change(pushLow, {
  hips: [18, 110], chest: [86, 100], head: [111, 89],
  leftArm: [[54, 97], [67, 127]], rightArm: [[60, 93], [75, 127]],
});
const skullPushTop = change(plank, { leftArm: [[77, 96], [96, 127]], rightArm: [[86, 95], [104, 127]] });
const skullPushLow = change(pushLow, {
  head: [101, 100], chest: [77, 107],
  leftArm: [[59, 127], [96, 127]], rightArm: [[67, 125], [104, 127]],
});
const pike = change(plank, {
  hips: [-14, 25], chest: [37, 68], head: [57, 85],
  leftArm: [[49, 98], [63, 127]], rightArm: [[55, 98], [71, 127]],
  leftLeg: [[-36, 75], [-53, 127]], rightLeg: [[-45, 73], [-63, 127]],
});
const pikeLow = change(pike, {
  hips: [-12, 32], chest: [39, 76], head: [53, 101],
  leftArm: [[31, 109], [63, 127]], rightArm: [[41, 108], [71, 127]],
});
const jackOpen = change(plank, {
  leftLeg: [[-34, 111], [-70, 127]], rightLeg: [[-48, 103], [-110, 127]],
});
const jackAir = change(plank, { leftLeg: [[-40, 104], [-84, 118]], rightLeg: [[-45, 102], [-93, 116]] });
const spider = change(plank, { leftLeg: [[53, 95], [15, 122]] });
const spiderFar = change(plank, { rightLeg: [[59, 93], [19, 119]] });
const plankTurn = change(plank, {
  chest: [61, 62], head: [85, 42],
  leftArm: [[66, 95], [67, 127]], rightArm: [[63, 27], [65, -7]],
  rightLeg: [[-39, 107], [-84, 117]],
});
const plankTurnNear = change(plankTurn, {
  leftArm: [[65, 27], [65, -7]], rightArm: [[66, 95], [75, 127]],
  rightLeg: plank.rightLeg, leftLeg: [[-38, 104], [-87, 116]],
});
const bear = change(table, {
  leftLeg: [[-19, 110], [-60, 127]], rightLeg: [[-27, 106], [-69, 127]],
});
const bearKick = change(bear, { leftLeg: [[-63, 80], [-105, 82]] });
const bearKickFar = change(bear, { rightLeg: [[-62, 75], [-107, 77]] });
const bearTurn = change(bear, {
  chest: [48, 71], head: [67, 50],
  rightArm: [[45, 39], [42, 7]], rightLeg: [[-23, 103], [-63, 121]],
});
const bearTurnNear = change(bearTurn, {
  leftArm: [[45, 38], [41, 6]], rightArm: bear.rightArm,
  rightLeg: bear.rightLeg, leftLeg: [[-20, 102], [-56, 121]],
});
const sidePlank = change(forearms, {
  hips: [-11, 99], chest: [55, 77], head: [78, 66],
  leftArm: [[55, 127], [88, 127]], rightArm: [[28, 89], [0, 96]],
  leftLeg: [[-49, 112], [-90, 127]], rightLeg: [[-50, 109], [-88, 122]],
});
const sideDrop = change(sidePlank, {
  hips: [-13, 119], leftLeg: [[-50, 122], [-90, 127]], rightLeg: [[-50, 116], [-88, 122]],
  rightArm: [[25, 103], [-3, 115]],
});
const sideThread = change(sidePlank, { rightArm: [[26, 93], [1, 124]] });
const sideOpen = change(sidePlank, { rightArm: [[55, 38], [55, 4]] });
const floorFold = change(hinge, {
  hips: [-21, 38], chest: [14, 92], head: [34, 110],
  leftArm: [[44, 115], [57, 127]], rightArm: [[36, 114], [47, 127]],
  leftLeg: [[1, 82], [1, 127]], rightLeg: [[-7, 81], [-6, 127]],
});
const walkOutMid = change(pike, {
  hips: [-16, 42], leftArm: [[56, 93], [77, 127]], rightArm: [[58, 93], [86, 127]],
});
const windscreenCenter = change(supine, {
  leftArm: [[-103, 119], [-136, 119]], rightArm: [[-49, 113], [-18, 113]],
  leftLeg: [[-6, 72], [-5, 28]], rightLeg: [[-12, 72], [-11, 28]],
});
const windscreenNear = change(windscreenCenter, {
  leftLeg: [[35, 112], [76, 108]], rightLeg: [[29, 107], [71, 101]],
});
const windscreenFar = change(windscreenCenter, {
  leftLeg: [[-45, 103], [-84, 89]], rightLeg: [[-43, 106], [-81, 95]],
});
const tuck = change(seated, {
  hips: [0, 115], chest: [-37, 62], head: [-50, 40],
  leftLeg: [[22, 74], [52, 98]], rightLeg: [[16, 71], [45, 93]],
  leftArm: [[-9, 83], [25, 78]], rightArm: [[-14, 81], [19, 72]],
});
const extend = change(tuck, {
  chest: [-54, 78], head: [-75, 64],
  leftLeg: [[41, 96], [80, 78]], rightLeg: [[35, 92], [74, 75]],
  leftArm: [[-29, 91], [3, 94]], rightArm: [[-36, 89], [-3, 92]],
});
const boatBent = change(tuck, {
  head: [-37, 32], chest: [-24, 56],
  leftLeg: [[22, 75], [64, 76]], rightLeg: [[16, 72], [58, 72]],
});
const boat = change(boatBent, {
  leftLeg: [[23, 74], [49, 36]], rightLeg: [[17, 70], [43, 32]],
  leftArm: [[7, 60], [43, 61]], rightArm: [[2, 56], [37, 57]],
});
const teaserStart = change(supine, {
  leftLeg: [[34, 89], [74, 68]], rightLeg: [[29, 84], [68, 62]],
  leftArm: [[-43, 88], [-15, 67]], rightArm: [[-49, 82], [-21, 62]],
});
const teaser = change(boat, {
  head: [-30, 27], chest: [-18, 50],
  leftLeg: [[30, 81], [59, 48]], rightLeg: [[25, 76], [53, 43]],
  leftArm: [[7, 41], [39, 36]], rightArm: [[1, 42], [32, 34]],
});
const reverseCrunch = change(deadBone, {
  hips: [-19, 95], leftLeg: [[-40, 61], [-11, 28]], rightLeg: [[-46, 62], [-18, 29]],
  leftArm: supine.leftArm, rightArm: supine.rightArm,
});
const reverseCrunchStart = change(deadBone, { leftArm: supine.leftArm, rightArm: supine.rightArm });
const scissors = change(supine, {
  leftLeg: [[24, 82], [56, 51]], rightLeg: [[37, 109], [80, 101]],
});
const russianCenter = change(seated, {
  chest: [-32, 57], head: [-48, 36],
  leftArm: [[-9, 77], [17, 60]], rightArm: [[-11, 74], [17, 60]],
});
const russianNear = change(russianCenter, {
  chest: [-27, 62], head: [-33, 38],
  leftArm: [[-21, 94], [10, 97]], rightArm: [[0, 78], [10, 97]],
});
const russianFar = change(russianCenter, {
  chest: [-37, 57], head: [-48, 32],
  leftArm: [[-19, 23], [7, 42]], rightArm: [[-6, 41], [7, 42]],
});
const starStart = change(supine, {
  leftArm: [[-99, 103], [-131, 108]], rightArm: [[-99, 95], [-122, 92]],
  leftLeg: [[38, 120], [79, 126]], rightLeg: [[36, 112], [76, 117]],
});
const starUp = change(starStart, {
  head: [-68, 63], chest: [-52, 82],
  leftArm: [[-18, 70], [14, 57]], rightLeg: [[14, 79], [30, 38]],
});
const highKneelReach = change(kneel, {
  head: [8, -13], chest: [3, 14], hips: [-4, 77],
  leftLeg: [[37, 86], [37, 127]], rightLeg: [[-13, 127], [-58, 127]],
});
const triplanarTop = change(highKneelReach, {
  hips: [12, 78], chest: [14, 12], head: [19, -13],
  leftArm: [[29, -12], [59, -14]], rightArm: [[10, -23], [30, -58]],
});
const triplanarSide = change(triplanarTop, {
  chest: [24, 16], head: [47, -5], leftArm: [[48, 42], [78, 32]], rightArm: [[48, -12], [81, -25]],
});
const pigeon = change(seated, {
  hips: [0, 101], chest: [8, 39], head: [11, 13],
  leftLeg: [[37, 118], [4, 125]], rightLeg: [[-44, 114], [-89, 126]],
  leftArm: [[15, 78], [39, 124]], rightArm: [[-11, 75], [-30, 120]],
});
const pigeonBent = change(pigeon, {
  rightLeg: [[-44, 110], [-47, 65]],
  rightArm: [[-22, 51], [-47, 65]],
});
const mermaid = change(pigeonBent, {
  chest: [-2, 39], head: [-5, 11],
  rightLeg: [[-44, 110], [-49, 65]],
  rightArm: [[-49, 65], [-31, 37]], leftArm: [[21, 6], [-11, 1]],
});
const royalPigeon = change(pigeonBent, {
  chest: [-24, 42], head: [-44, 22],
  rightLeg: [[-46, 98], [-51, 56]],
  leftArm: [[-34, 12], [-51, 56]], rightArm: [[-52, 13], [-55, 53]],
});
const shoulderStart = change(supine, {
  leftLeg: [[22, 81], [52, 102]], rightLeg: [[16, 78], [46, 98]],
});
const shoulderMid = change(shoulderStart, {
  hips: [-49, 78], chest: [-75, 112], head: [-102, 113],
  leftLeg: [[-31, 41], [-4, 27]], rightLeg: [[-37, 40], [-10, 25]],
  leftArm: [[-43, 127], [-46, 91]], rightArm: [[-47, 123], [-50, 88]],
});
const shoulderStand = change(shoulderMid, {
  hips: [-70, 54],
  leftLeg: [[-68, 9], [-67, -37]], rightLeg: [[-74, 7], [-73, -39]],
  leftArm: [[-49, 127], [-62, 91]], rightArm: [[-57, 124], [-69, 88]],
});
const wheelSetup = change(supine, {
  leftArm: [[-59, 93], [-92, 127]], rightArm: [[-65, 89], [-101, 127]],
});
const wheel = change(wheelSetup, {
  hips: [-1, 56], chest: [-61, 57], head: [-78, 77],
  leftArm: [[-78, 90], [-92, 127]], rightArm: [[-85, 88], [-101, 127]],
  leftLeg: [[37, 81], [57, 127]], rightLeg: [[28, 82], [48, 127]],
});

export const floorGuideAnimations = {
  'alcance-borboleta': reps(3200, butterfly, butterflyReach, butterflyReach),
  'postura-camelo': timed(kneel, camel, camelDeep),
  'abdominal-dead-bug': reps(3500, deadBone, deadCrunch, deadBone, swapSides(deadCrunch)),
  'flexao-declinada': reps(2900, decline, declineLow),
  'cem-pilates': reps(510, hundredBase, hundredPulse),
  'elevacao-i': reps(2350, proneI, proneILift, proneILift),
  'polichinelo-prancha': reps(1250, plank, jackAir, jackOpen, jackAir),
  'flexao-pike-parcial': reps(2750, pike, pikeLow),
  'abdominal-alcance-vertical': reps(2600, reachUp, reachUpCrunch),
  'inclinacao-lateral-sentada': reps(4100, sideSit, sideSitReach, sideSit, mirror(sideSitReach)),
  'torcao-espinhal': timed(spinalCenter, spinalSide, spinalSide, spinalCenter, spinalFar),
  'abdominal-torcao': reps(3600, twistCrunchStart, twistCrunch, twistCrunchStart, swapSides(twistCrunch)),
  'postura-z': timed(sideSit, zSit, zSit, sideSit, mirror(zSit)),
  'bird-dog-abdominal': reps(4600, table, birdExtended, birdCrunch, birdExtended, table, swapSides(birdExtended), swapSides(birdCrunch), swapSides(birdExtended)),
  'flexao-diamante': reps(2800, diamondHands, diamondPress),
  'limpador-para-brisa': reps(4500, windscreenCenter, windscreenNear, windscreenCenter, windscreenFar),
  'alongamento-triplanar': reps(3900, highKneelReach, triplanarTop, triplanarSide, triplanarTop),
  'abdominal-encolhe-estende': reps(2900, tuck, extend),
  'flexao-lateral': reps(4300, lateralPushStart, lateralPushWide, lateralPushLow, lateralPushWide, lateralPushStart, swapSides(lateralPushWide), swapSides(lateralPushLow), swapSides(lateralPushWide)),
  'prancha-rotacao': reps(4200, plank, plankTurn, plank, plankTurnNear),
  'flexao-pseudo-planche': reps(3200, plank, plancheLean, plancheLow, plancheLean),
  'abdominal-inverso': reps(3000, reverseCrunchStart, reverseCrunch, reverseCrunch),
  'torcao-russa': reps(3500, russianCenter, russianNear, russianCenter, russianFar),
  'tesoura-vertical': reps(1700, scissors, swapSides(scissors)),
  'prancha-lateral-elevacao': reps(2800, sidePlank, sideDrop),
  'prancha-aranha': reps(3600, plank, spider, plank, spiderFar),
  'inclinacao-postura-z': timed(zSit, zFold, zFold, mirror(zSit), mirror(zFold)),
  'postura-barco': timed(seated, boatBent, boat),
  'chute-para-tras': reps(3550, bear, bearKick, bear, bearKickFar),
  'postura-sereia': timed(pigeon, pigeonBent, mermaid),
  'prancha-caminhada': reps(3600, forearms, halfPlank, plank, swapSides(halfPlank), forearms, swapSides(halfPlank), plank, halfPlank),
  'prancha-giro-quatro-apoios': reps(4200, bear, bearTurn, bear, bearTurnNear),
  'postura-pombo-real': timed(pigeon, pigeonBent, royalPigeon),
  'postura-vela': timed(shoulderStart, shoulderMid, shoulderStand),
  'prancha-lateral-alcance': reps(3400, sideOpen, sideThread, sidePlank),
  'flexao-triceps-testa': reps(3000, skullPushTop, skullPushLow),
  'abdominal-estrela': reps(3900, starStart, starUp, starStart, swapSides(starUp)),
  'teaser-pilates': timed(teaserStart, teaser),
  'caminhada-maos-prancha': reps(4600, stand, floorFold, pike, walkOutMid, plank, walkOutMid, pike, floorFold),
  'postura-roda': timed(supine, wheelSetup, wheel),
  'alcance-postura-z': reps(4300, zSit, zReach, zSit, mirror(zSit), mirror(zReach), mirror(zSit)),
} satisfies Record<string, SkeletonAnimator>;
