import { DETECTORS, HOLD_DETECTORS } from '../../game/systems/exerciseRepDetectors.ts';
import { CATALOG as LEGACY, EQUIP_LABEL as LEGACY_LABEL, type Exercise, type Equipment } from '../services/catalog.ts';
import { GUIDE_ANIMATIONS, LIBRARY_GUIDE_ANIMATIONS, controlledMarch, wallPushUp, bandRow, frontSkeleton, NEUTRAL_POSE, type Skeleton, type FigurePose, type SkeletonAnimator } from '../../shared/figurePoses.ts';
import { standingGuideAnimations } from '../../shared/standingGuides.ts';
import { equipmentGuideAnimations } from '../../shared/equipmentGuides.ts';
import { floorGuideAnimations } from '../../shared/floorGuides.ts';
import { intermediate, advanced, expert, type LibraryCategory, type LibraryLevel } from './library-exercises.ts';

export type CoachEquipment=Equipment|'parede'|'barra'|'elastico'|'paralelas'|'argolas'|'halteres'|'banco'|'halteres-banco';
export type CoachExercise=Omit<Exercise,'equipamento'>&{
    equipamento: CoachEquipment;
    manualOnly?: boolean;
    minLevel?: number;
    practiceOnly?: boolean;
    nivel?: LibraryLevel;
    categorias?: LibraryCategory[];
    salto?: boolean;
};
export const EQUIP_LABEL:Record<CoachEquipment,string>={...LEGACY_LABEL,parede:'Parede',barra:'Barra fixa',elastico:'Elástico',paralelas:'Paralelas',argolas:'Argolas',halteres:'Halteres',banco:'Banco', 'halteres-banco':'Halteres e banco'};
const referenceAnimations = {
    ...LIBRARY_GUIDE_ANIMATIONS,
    ...standingGuideAnimations,
    ...equipmentGuideAnimations,
    ...floorGuideAnimations,
};
export const COACH_ANIMATIONS: Record<string, SkeletonAnimator> = { ...GUIDE_ANIMATIONS, ...referenceAnimations };
const rad=(n:number)=>n*Math.PI/180;
function frontTrack(key:string,pose:(p:number,t:number)=>Partial<FigurePose>){COACH_ANIMATIONS[key]=(t)=>frontSkeleton({...NEUTRAL_POSE,...pose((1-Math.cos(t/2200*Math.PI*2))/2,t)});}
frontTrack('coachShoulderCircle',(p,t)=>({laShoulder:rad(85+80*Math.sin(t/350)),raShoulder:rad(85+80*Math.sin(t/350)),laElbow:rad(10*p),raElbow:rad(10*p)}));
COACH_ANIMATIONS.coachMarch = controlledMarch;
COACH_ANIMATIONS.coachWrist = time => {
    const pose = frontSkeleton({ ...NEUTRAL_POSE, laShoulder: rad(85), raShoulder: rad(85) });
    const angle = Math.sin(time / 650) * .8;
    for (const [index, direction] of [[2, -1], [3, 1]]) {
        const arm = pose.near[index];
        const wrist = arm[2];
        arm.push({ x: wrist.x + direction * 16 * Math.cos(angle), y: wrist.y + 16 * Math.sin(angle) });
    }
    return pose;
};
const pt=(x:number,y:number)=>({x,y});
const cycle = (time: number, duration: number) => (1 - Math.cos(time / duration * 2 * Math.PI)) / 2;

function hangPose(lift: number, bend: boolean): Skeleton {
    const pose = frontSkeleton({ ...NEUTRAL_POSE, oy: 6 - lift });
    for (const [index, direction] of [[2, -1], [3, 1]]) {
        const shoulder = pose.near[index][0];
        const grip = pt(34 * direction, -99);
        const elbow = bend ? pt((36 + lift * .23) * direction, -64 - lift * .25)
            : pt((grip.x + shoulder.x) / 2, (grip.y + shoulder.y) / 2);
        pose.near[index] = [shoulder, elbow, grip];
        pose.joints[(index - 2) * 2] = elbow;
        pose.joints[(index - 2) * 2 + 1] = grip;
    }
    return pose;
}
COACH_ANIMATIONS.coachHang = () => hangPose(0, false);
COACH_ANIMATIONS.coachScapula = t => hangPose(cycle(t, 2400) * 8, false);
COACH_ANIMATIONS.coachPull = t => hangPose(cycle(t, 3000) * 54, true);

function deadBugPose(p: number, nearLeg: boolean): Skeleton {
    const hip = pt(-8, 114);
    const shoulder = pt(-77, 114);
    const neck = pt(-91, 112);
    const quietArm = [shoulder, pt(-77, 79), pt(-77, 44)];
    const reachArm = [shoulder, pt(-77 - 29 * p, 79 + 25 * p), pt(-77 - 63 * p, 44 + 60 * p)];
    const quietLeg = [hip, pt(-8, 68), pt(38, 68)];
    const reachLeg = [hip, pt(-8 + 42 * p, 68 + 33 * p), pt(38 + 43 * p, 68 + 34 * p)];
    const nearArm = nearLeg ? quietArm : reachArm;
    const farArm = nearLeg ? reachArm : quietArm;
    const nearLegLine = nearLeg ? reachLeg : quietLeg;
    const farLegLine = nearLeg ? quietLeg : reachLeg;
    return {
        head: pt(-104, 109), near: [[hip, shoulder, neck], nearArm, nearLegLine],
        far: [farArm, farLegLine], joints: [nearArm[1], nearArm[2], nearLegLine[1], nearLegLine[2]],
    };
}
COACH_ANIMATIONS.coachDeadBug = t => {
    const phase = Math.sin(t / 4000 * Math.PI * 2);
    return deadBugPose(Math.abs(phase) ** 1.4, phase >= 0);
};
COACH_ANIMATIONS.coachWallPush = wallPushUp;
COACH_ANIMATIONS.coachAnkle = GUIDE_ANIMATIONS.calfRaise;
COACH_ANIMATIONS.coachBand = bandRow;

function extra(id:string,nome:string,grupo:Exercise['grupo'],objetivo:Exercise['objetivo'],equipamento:CoachEquipment,poseKeyframes:string,instrucao:string,tipo:Exercise['tipo']='reps',minLevel=0,practiceOnly=false):CoachExercise{return{id,nome,grupo,objetivo,equipamento,poseKeyframes,instrucao,tipo,minLevel,practiceOnly,manualOnly:true,detector:'',ritmoMs:2800,camera:'frente',dicas:{raso:'Reduza a amplitude se perder o controle; interrompa se sentir dor.',bom:'Mantenha o movimento controlado.'}};}
const EXTRA:CoachExercise[]=[
 extra('flexao-parede','Flexão na parede',['bracos','core'],['forca'],'parede','coachWallPush','Apoie as mãos em parede firme, mantenha o corpo alinhado e flexione os cotovelos lentamente.'),
 extra('marcha-controlada','Marcha controlada',['pernas','corpo'],['cardio','aquecer'],'nenhum','coachMarch','Alterne os pés no chão, elevando os joelhos até uma altura confortável.'),
 extra('mobilidade-ombros','Mobilidade de ombros',['bracos'],['alongar','aquecer'],'nenhum','coachShoulderCircle','Mova os braços em amplitude confortável, sem forçar os ombros.'),
 extra('mobilidade-punhos','Mobilidade de braços e punhos',['bracos'],['alongar','aquecer'],'nenhum','coachWrist','Mantenha os braços abertos e mova as mãos suavemente para cima e para baixo a partir dos punhos.','tempo',0,true),
 extra('dead-bug','Dead bug',['core'],['forca'],'tapete','coachDeadBug','Deite de costas, alterne braço e perna opostos lentamente, mantendo o tronco estável.'),
 extra('barra-sustentacao','Sustentação na barra',['bracos','core'],['forca'],'barra','coachHang','Use barra devidamente instalada, apoio seguro para subir e sair, e mantenha sustentação confortável.','tempo',2,true),
 extra('barra-escapular','Barra escapular',['bracos'],['forca'],'barra','coachScapula','Com os cotovelos estendidos, mova as escápulas de forma controlada, sem balanço.','reps',2,true),
 extra('barra-fixa','Barra fixa',['bracos','core'],['forca'],'barra','coachPull','Em barra estável, eleve o corpo sem impulso, controle a descida e não force a amplitude.','reps',3,true),
 extra('remada-elastico','Remada com elástico',['bracos','core'],['forca'],'elastico','coachBand','Use ancoragem adequada e puxe o elástico com controle, mantendo os ombros confortáveis.','reps',1,true),
 extra('mobilidade-tornozelo','Elevação controlada dos calcanhares',['pernas'],['alongar','aquecer'],'nenhum','coachAnkle','Eleve e baixe os calcanhares em amplitude confortável; use apoio estável se necessário.','reps',0,true)
];

/**
 * Exercícios que nascem manuais (extras e biblioteca) mas têm um detector cujo sinal é o
 * movimento principal: ganham câmera opcional. Só entram aqui quando o que o detector mede
 * é o que o exercício faz — o resto segue manual. Validação real: `#/coach/lab` (issue #20).
 * `camera` lateral = de perfil (no chão ou em pé); o enquadramento usa o checador de chão.
 */
interface CameraSupport { detector: string; camera: Exercise['camera'] }
const front = (detector: string): CameraSupport => ({ detector, camera: 'frente' });
const side = (detector: string): CameraSupport => ({ detector, camera: 'lateral' });
export const CAMERA_SUPPORT: Record<string, CameraSupport> = {
    // Extras do Coach
    'flexao-parede': side('wallPushup'), 'marcha-controlada': front('march'), 'mobilidade-ombros': front('shoulderCircle'),
    'mobilidade-punhos': front('armsOut'), 'dead-bug': side('legExtension'), 'barra-sustentacao': front('hang'),
    'barra-escapular': front('scapularPull'), 'barra-fixa': front('pullup'), 'remada-elastico': side('row'),
    'mobilidade-tornozelo': front('calfRaise'),
    // Biblioteca — agachamentos e afundos (queda do quadril, de frente)
    'agachamento-frontal-halteres': front('squat'), 'agachamento-elevacao-frontal': front('squat'), 'agachamento-alcance': front('squat'),
    'agachamento-chute': front('squat'), 'agachamento-torcao': front('squat'), 'agachamento-parcial': front('squatCycle'),
    'agachamento-queda': front('jumpSquat'), 'agachamento-base-dividida': front('lunge'), 'afundo-reverso': front('lunge'),
    'agachamento-bulgaro': front('lunge'), 'afundo-cruzado': front('lunge'), 'afundo-com-salto': front('lunge'),
    'alcance-afundo-dinamico': front('lunge'), 'afundo-reverso-joelhada': front('lunge'), 'balanco-afundo': front('lunge'),
    // Biblioteca — deslocamento lateral do quadril (de frente)
    'afundo-lateral-toque': front('lateralLunge'), 'passo-afundo': front('lateralLunge'), 'deslocamento-lateral-rapido': front('sideStep'),
    'passo-palmas': front('sideStep'), 'passo-rosca': front('sideStep'), 'passo-soco': front('sideStep'), 'passo-empurrao': front('sideStep'),
    // Biblioteca — joelhos, chutes e saltos (de frente)
    'corrida-joelho-alto': front('highKnee'), 'joelho-alto-abdominal': front('highKnee'), 'marcha-corte-diagonal': front('march'),
    'toque-cruzado-pe': front('crossKick'), 'chute-toque-ponta': front('crossKick'), 'saltitos-panturrilha': front('calfRaise'),
    'polichinelo-frontal': front('jumpingJack'),
    // Biblioteca — braços de frente (pulsos em relação aos ombros)
    'elevacao-frontal': front('lateralRaise'), 'remada-alta': front('lateralRaise'), 'push-press': front('armsUp'),
    'desenvolvimento-arnold': front('armsUp'),
    // Biblioteca — tronco de frente
    'inclinacao-lateral-sentada': front('lateralLean'), 'torcao-russa': front('trunkRotation'),
    // Biblioteca — barra (de frente)
    'barra-supinada-negativa': front('pullup'), 'barra-supinada': front('pullup'),
    // Biblioteca — cotovelo de perfil (flexões, supinos, mergulho, remadas, roscas)
    'flexao-declinada': side('pushup'), 'flexao-diamante': side('pushup'), 'flexao-lateral': side('pushup'),
    'flexao-pseudo-planche': side('pushup'), 'flexao-triceps-testa': side('pushup'), 'supino-halteres': side('pushup'),
    'supino-chao-explosivo': side('pushup'), 'supino-diamante': side('pushup'), 'supino-tate': side('pushup'),
    'mergulho-paralelas': side('dip'), 'remada-pendlay': side('row'), 'remada-curvada': side('row'), 'remada-pegada-inversa': side('row'),
    'rosca-arrastada': side('curl'), 'rosca-com-rotacao': side('curl'), 'rosca-zottman': side('curl'), 'triceps-testa': side('curl'),
    // Biblioteca — dobradiça de quadril de perfil
    'terra-encolhimento': side('hipHinge'), 'terra-romeno': side('hipHinge'), 'terra-unilateral': side('hipHinge'),
    'bom-dia-halteres': side('hipHinge'), 'balanco-halter': side('hipHinge'),
    // Biblioteca — chão de perfil
    'prancha-alta': side('plank'), 'abdominal-alcance-vertical': side('crunch'), 'abdominal-torcao': side('crunch'),
    'isometria-posterior-unilateral': side('gluteBridge'), 'isometria-posterior-carga': side('gluteBridge'),
    'abdominal-encolhe-estende': side('legExtension'), 'prancha-aranha': side('mountainClimber'),
    // Biblioteca — isométricos (tempo): deitado, sentado em V, invertido e agachamento parcial
    'cem-pilates': side('crunchHold'), 'hollow-hold': side('crunchHold'), 'postura-barco': side('vSit'),
    'teaser-pilates': side('vSit'), 'cachorro-olhando-para-baixo': side('downDog'), 'postura-cadeira': front('squatHold'),
};
function withCamera(exercise: CoachExercise): CoachExercise {
    const support = CAMERA_SUPPORT[exercise.id];
    return support ? { ...exercise, manualOnly: false, detector: support.detector, camera: support.camera } : exercise;
}
const existingClassifications: Record<string, [LibraryLevel, LibraryCategory]> = {
    'chute-gluteo': ['intermediario', 'cardio'],
    'dead-bug': ['intermediario', 'core'],
    'joelho-alto': ['intermediario', 'cardio'],
    'elevacao-pernas': ['intermediario', 'core'],
    'rotacao-tronco': ['intermediario', 'cardio'],
    'agachamento-sumo': ['intermediario', 'forca'],
    'super-homem': ['intermediario', 'core'],
    'burpee': ['avancado', 'cardio'],
    'polichinelo': ['avancado', 'cardio'],
    'afundo-lateral': ['avancado', 'forca'],
    'prancha-lateral': ['avancado', 'core'],
    'agachamento-salto': ['especialista', 'cardio'],
    'escalador': ['especialista', 'cardio'],
    'barra-sustentacao': ['intermediario', 'forca'],
    'barra-escapular': ['intermediario', 'forca'],
    'barra-fixa': ['avancado', 'forca'],
};

const goalByCategory = { forca: 'forca', cardio: 'cardio', core: 'forca', mobilidade: 'alongar', yoga: 'alongar' } as const;
const librarySections = { intermediario: intermediate, avancado: advanced, especialista: expert } as const;
const libraryExercises = (Object.keys(librarySections) as (keyof typeof librarySections)[]).flatMap(nivel =>
    librarySections[nivel].map(([id, nome, categoria, grupo, equipamento, instrucao, tipo = 'reps', salto]) => ({
        ...withCamera(extra(id, nome, [grupo], [goalByCategory[categoria]], equipamento, id, instrucao, tipo, 0, true)),
        nivel,
        categorias: categoria === 'core' && salto ? ['cardio', categoria] : [categoria],
        salto,
    } satisfies CoachExercise)));

export const CATALOG: CoachExercise[] = [...LEGACY, ...EXTRA.map(withCamera)].map(exercise => {
    const classification = existingClassifications[exercise.id];
    if (!classification) return exercise;
    const [nivel, categoria] = classification;
    return { ...exercise, nivel, categorias: [categoria] };
});
CATALOG.push(...libraryExercises);
const byId = new Map(CATALOG.map(exercise => [exercise.id, exercise]));
const referenceIds = new Set(libraryExercises.map(exercise => exercise.id));
export const getExercise = (id: string): CoachExercise | undefined => byId.get(id);
export const isReferenceExercise = (id: string): boolean => referenceIds.has(id);
/** Technical availability only. Coach camera detection is experimental. */
export function cameraReady(id: string): boolean {
    const exercise = getExercise(id);
    if (!exercise || exercise.manualOnly) return false;
    const registry = exercise.tipo === 'reps' ? DETECTORS : HOLD_DETECTORS;
    return Object.hasOwn(registry, exercise.detector);
}
