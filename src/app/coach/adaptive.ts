import { duration, type Plan, type Day, type Routine } from './model.ts';

export const ADAPTATION_RULES_VERSION = 2;

export interface Adaptation {
    dayId: string;
    routine: Routine;
    reason: string;
    rulesVersion?: number;
}

/** Experimental draft. Every accepted adjustment is still subject to plan validation. */
export function proposeAdaptation(plan: Plan, source: Day): Adaptation[] {
    const result = source.result;
    if (!result || result.pain || plan.days.some(day => day.result?.pain)) return [];

    const history = plan.days.filter(day => day.date <= source.date && day.result);
    const reduce = result.effort === 'hard' || result.completed < result.total;
    const affected = new Set(result.blocks?.filter(block => !block.completed || result.effort === 'hard').map(block => block.exerciseId)
        ?? source.routine?.sets.map(set => set.exerciseId));
    const comfortable = (exerciseId: string, reps: number): boolean => {
        const sessions = history.filter(day => day.result?.blocks?.some(block => block.exerciseId === exerciseId)).slice(-2);
        return sessions.length === 2 && sessions.every(({ result: previous }) =>
            previous?.effort === 'easy' && previous.completed === previous.total &&
            !!previous.blocks?.some(block => block.exerciseId === exerciseId && block.completed && block.reps >= reps));
    };

    const proposals: Adaptation[] = [];
    for (const day of plan.days) {
        if (day.date <= source.date || day.status !== 'planned' || !day.routine) continue;
        const routine = structuredClone(day.routine);
        if (reduce) {
            for (const set of routine.sets) {
                if (!affected.has(set.exerciseId)) continue;
                if (set.reps !== undefined) set.reps = Math.max(1, Math.floor(set.reps * .85));
                else set.seconds = Math.max(5, Math.floor(set.seconds * .85));
            }
        } else {
            const set = routine.sets.find(set => set.reps && set.reps < 100 && comfortable(set.exerciseId, set.reps));
            if (set?.reps !== undefined) set.reps++;
        }

        if (duration(routine) > plan.profile.minutes * 60 || JSON.stringify(routine) === JSON.stringify(day.routine)) continue;
        proposals.push({
            dayId: day.id,
            routine,
            rulesVersion: ADAPTATION_RULES_VERSION,
            reason: reduce ? 'Reduzir a meta dos movimentos associados à dificuldade' : 'Ajustar a meta de um movimento com duas sessões confortáveis registradas',
        });
        if (proposals.length === 2) break;
    }
    return proposals;
}
