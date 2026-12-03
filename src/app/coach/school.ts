import { getExercise, type CoachExercise as Exercise } from './catalog.ts';
import { PRESCRIPTION, prescribeSet } from './model.ts';
export const FAMILIES:Record<string,string[]>={Agachar:['meio-agachamento','agachamento','agachamento-sumo','afundo','afundo-lateral','agachamento-salto'],Puxar:['barra-sustentacao','barra-escapular','barra-fixa'],Empurrar:['flexao-parede','flexao-inclinada','flexao','triceps-cadeira'],Core:['ponte','prancha','prancha-lateral','elevacao-pernas'],Condicionamento:['joelho-alto','polichinelo','escalador','burpee']};
export function relations(id:string){return Object.entries(FAMILIES).filter(([,ids])=>ids.includes(id)).map(([name,ids])=>({name,exercises:ids.map(getExercise).filter((x):x is Exercise=>!!x)}));}
export function breathing(e:Exercise){return e.tipo==='tempo'?'Respire continuamente, sem prender o ar.':'Respire continuamente; em movimentos de força, expire durante a fase de maior esforço.';}
/** Beginner groups use local equivalents for FitCraft beginner categories; movement demos stay MoveMove-owned. */
export function availablePresets(){
    const groups=[
        ['Força iniciante · corpo inteiro',['agachamento','flexao-inclinada','ponte','panturrilha']],
        ['Core iniciante · estabilidade',['dead-bug','prancha','abdominal','super-homem']],
        ['Cardio iniciante · baixo impacto',['marcha-controlada','chute-gluteo','joelho-alto']],
        ['Mobilidade iniciante · tronco e ombros',['rotacao-tronco','alongamento-lateral','mobilidade-ombros']],
    ] as const;
    // Mesma prescrição de iniciante do plano (issue #21): 2 séries, descanso de 60 s, reps pela faixa do padrão.
    return groups.map(([title,ids],i)=>({id:`preset-beginner-${i}`,title,rest:PRESCRIPTION.beginner.rest,sets:ids.map(getExercise).filter((e):e is Exercise=>!!e).map(e=>prescribeSet(e,'beginner',0,2))}));
}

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
