import { getExercise, type CoachExercise as Exercise } from './catalog.ts';
import { PRESCRIPTION, prescribeSet, type CoachLevel } from './model.ts';
export const FAMILIES:Record<string,string[]>={Agachar:['meio-agachamento','agachamento','agachamento-sumo','afundo','afundo-lateral','agachamento-salto'],Puxar:['barra-sustentacao','barra-escapular','barra-fixa'],Empurrar:['flexao-parede','flexao-inclinada','flexao','triceps-cadeira'],Core:['ponte','prancha','prancha-lateral','elevacao-pernas'],Condicionamento:['joelho-alto','polichinelo','escalador','burpee']};
export function relations(id:string){return Object.entries(FAMILIES).filter(([,ids])=>ids.includes(id)).map(([name,ids])=>({name,exercises:ids.map(getExercise).filter((x):x is Exercise=>!!x)}));}
export function breathing(e:Exercise){return e.tipo==='tempo'?'Respire continuamente, sem prender o ar.':'Respire continuamente; em movimentos de força, expire durante a fase de maior esforço.';}
/**
 * Modelos de rotina por nível (issue #38): força, core, cardio e mobilidade em cada um dos quatro níveis do plano,
 * só com exercícios que pedem no máximo tapete ou cadeira. A prescrição (séries, descanso, faixa de reps) é a mesma do plano (issue #21).
 */
export const PRESET_LEVELS: readonly CoachLevel[] = ['beginner', 'basic', 'intermediate', 'advanced'];
/** O que qualquer casa tem: nada, um tapete ou uma cadeira. */
const HOUSEHOLD = new Set(['nenhum', 'tapete', 'cadeira']);
const PRESET_GROUPS: Record<CoachLevel, ReadonlyArray<readonly [string, readonly string[]]>> = {
    beginner: [
        ['Força iniciante · corpo inteiro', ['agachamento', 'flexao-inclinada', 'ponte', 'panturrilha']],
        ['Core iniciante · estabilidade', ['dead-bug', 'prancha', 'abdominal', 'super-homem']],
        ['Cardio iniciante · baixo impacto', ['marcha-controlada', 'chute-gluteo', 'joelho-alto']],
        ['Mobilidade iniciante · tronco e ombros', ['rotacao-tronco', 'alongamento-lateral', 'mobilidade-ombros']],
    ],
    basic: [
        ['Força básica · corpo inteiro', ['agachamento', 'flexao', 'afundo', 'ponte']],
        ['Core básico · estabilidade', ['prancha', 'dead-bug', 'super-homem', 'elevacao-pernas']],
        ['Cardio básico · ritmo', ['joelho-alto', 'chute-gluteo', 'saltitos-panturrilha', 'patinador']],
        ['Mobilidade básica · quadril e coluna', ['rotacao-tronco', 'alcance-borboleta', 'postura-camelo', 'mobilidade-tornozelo']],
    ],
    intermediate: [
        ['Força intermediária · pernas e empurrar', ['agachamento-sumo', 'flexao', 'afundo-lateral', 'cadeira-isometrica']],
        ['Core intermediário · controle', ['prancha-alta', 'hollow-hold', 'elevacao-pernas', 'bird-dog-abdominal']],
        ['Cardio intermediário · circuito', ['polichinelo', 'escalador', 'patinador', 'joelho-alto']],
        ['Mobilidade intermediária · cadeia posterior', ['postura-cadeira', 'rotacao-inclinada', 'cachorro-olhando-para-baixo', 'alongamento-triplanar']],
    ],
    advanced: [
        ['Força avançada · potência', ['agachamento-salto', 'flexao-diamante', 'afundo-com-salto', 'agachamento-queda']],
        ['Core avançado · anti-rotação', ['prancha-lateral', 'prancha-rotacao', 'torcao-russa', 'abdominal-inverso']],
        ['Cardio avançado · alta intensidade', ['burpee', 'escalador', 'polichinelo', 'afundo-com-salto']],
        ['Mobilidade avançada · fluxo', ['postura-aguia', 'postura-pombo-real', 'alongamento-triplanar', 'postura-roda']],
    ],
};
export interface Preset { id: string; title: string; rest: number; sets: ReturnType<typeof prescribeSet>[]; level: CoachLevel }
export function presetsFor(level: CoachLevel): Preset[] {
    const rx = PRESCRIPTION[level];
    return PRESET_GROUPS[level].map(([title, ids], i) => ({
        id: `preset-${level}-${i}`, title, level, rest: rx.rest,
        sets: ids.map(getExercise).filter((e): e is Exercise => !!e && HOUSEHOLD.has(e.equipamento)).map(e => prescribeSet(e, level, 0, rx.series)),
    })).filter(p => p.sets.length >= 3);
}
/** Todos os modelos, do nível mais leve ao mais pesado. */
export function availablePresets(): Preset[] { return PRESET_LEVELS.flatMap(presetsFor); }

/** Links for studying related movements. Verification of readiness is a separate review step. */
export const progression: Readonly<Record<string, readonly string[]>> = {
    'agachamento': ['meio-agachamento'],
    'agachamento-sumo': ['agachamento'],
    'afundo': ['agachamento'],
    'afundo-lateral': ['afundo'],
    'agachamento-salto': ['agachamento'],
    'flexao-inclinada': ['flexao-parede'],
    'flexao': ['flexao-inclinada'],
    'barra-escapular': ['barra-sustentacao'],
    'barra-fixa': ['barra-sustentacao', 'barra-escapular'],
    'prancha': ['dead-bug'],
    'prancha-lateral': ['prancha'],
};

export function progressionLinks(id: string) {
    const lookup = (ids: readonly string[]) => ids.map(getExercise).filter((exercise): exercise is Exercise => !!exercise);
    return {
        preparation: lookup(progression[id] ?? []),
        next: lookup(Object.keys(progression).filter(next => progression[next].includes(id))),
    };
}
