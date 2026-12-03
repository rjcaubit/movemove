import { CATALOG, getExercise, cameraReady, EQUIP_LABEL, type CoachEquipment as Equipment, type CoachExercise as Exercise } from './catalog.ts';
import { dayKey } from '../services/format.ts';
import type { Workout } from '../services/generateWorkout.ts';
export const GOALS = { weight: 'Perder peso', core: 'Reduzir gordura e fortalecer o core', strength: 'Força e massa muscular', fitness: 'Condicionamento', skills: 'Aprender calistenia', mobility: 'Mobilidade' } as const;
export const LEVELS = { beginner: 'Começando do zero', basic: 'Iniciante', intermediate: 'Intermediário', advanced: 'Avançado' } as const;
export type CoachGoal = keyof typeof GOALS;
export type CoachLevel = keyof typeof LEVELS;
export interface Profile {
    goal: CoachGoal;
    level: CoachLevel;
    weekdays: number[];
    minutes: number;
    equipment: Equipment[];
    lowImpact: boolean;
    excluded: string[];
    start: string;
    secondaryGoals?: CoachGoal[];
    movementLevels?: Record<string,CoachLevel>;
    split?: 'auto'|'full'|'upper-lower';
}
export interface SetSpec {
    exerciseId: string;
    seconds: number;
    reps?: number;
    /** Séries do bloco (1–6). Cada série repete `seconds`/`reps`, com o descanso da rotina entre elas. */
    series?: number;
}
export const MAX_SERIES = 6;
export const setSeries = (s: SetSpec): number => s.series ?? 1;
export interface Routine {
    id: string;
    title: string;
    rest: number;
    sets: SetSpec[];
    focus?: 'bracos' | 'pernas';
}
export interface Result {
    source: 'manual' | 'camera' | 'mixed';
    completed: number;
    total: number;
    reps: number;
    seconds: number;
    effort?: 'easy' | 'normal' | 'hard';
    pain?: boolean;
    at: number;
    blocks?: { exerciseId:string; reps:number; seconds:number; completed:boolean; amplitude?:number; confidence?:number; coverage?:number; source?:'manual'|'camera'|'mixed' }[];
}
export interface Day {
    id: string;
    date: string;
    routine?: Routine;
    status: 'planned' | 'rest' | 'completed' | 'partial';
    result?: Result;
    exerciseNames?: Record<string, string>;
}
export interface Plan {
    id: string;
    version: 1;
    profile: Profile;
    days: Day[];
}
export const DEFAULT_PROFILE: Profile = { goal: 'fitness', level: 'beginner', weekdays: [1, 3, 5], minutes: 20, equipment: ['nenhum'], lowImpact: true, excluded: [], start: dayKey(Date.now()) };
const HIGH_IMPACT = new Set(['saltito-lateral', 'polichinelo', 'burpee', 'agachamento-salto', 'patinador', 'chute-gluteo']);
const ADVANCED = new Set(['burpee', 'agachamento-salto', 'patinador', 'triceps-cadeira', 'elevacao-pernas', 'escalador', 'prancha-lateral', 'flexao']);
// Conservative starter rules, NOT clinically validated. No automatic increase.
const TIMING = { beginner: { work: 20, rest: 45 }, basic: { work: 25, rest: 40 }, intermediate: { work: 35, rest: 35 }, advanced: { work: 40, rest: 35 } };
export const isLowImpact = (id: string) => !HIGH_IMPACT.has(id) && !getExercise(id)?.salto;
export function localDate(s: string): Date { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }
export function validDate(s: unknown): s is string { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && dayKey(localDate(s).getTime()) === s; }
export function offsetDate(s: string, offset: number): string { const d = localDate(s); d.setDate(d.getDate() + offset); return dayKey(d.getTime()); }
export function validProfile(x: unknown, allowRetired = false): x is Profile {
    const p = x as Profile;
    return !!p && Object.hasOwn(GOALS, p.goal) && Object.hasOwn(LEVELS, p.level) && Array.isArray(p.weekdays) && p.weekdays.length > 0 && p.weekdays.length <= 7 && new Set(p.weekdays).size === p.weekdays.length && p.weekdays.every(n => Number.isInteger(n) && n >= 0 && n <= 6) && Number.isInteger(p.minutes) && p.minutes >= 5 && p.minutes <= 60 && Array.isArray(p.equipment) && p.equipment.every(e => Object.hasOwn(EQUIP_LABEL,e)) && typeof p.lowImpact === 'boolean' && Array.isArray(p.excluded) && p.excluded.every(id => typeof id === 'string' && id.length <= 100 && (allowRetired || !!getExercise(id))) && validDate(p.start) && (p.secondaryGoals===undefined||Array.isArray(p.secondaryGoals)&&p.secondaryGoals.every(g=>Object.hasOwn(GOALS,g))) && (p.split===undefined||['auto','full','upper-lower'].includes(p.split)) && (p.movementLevels===undefined||p.movementLevels!==null&&typeof p.movementLevels==='object'&&Object.entries(p.movementLevels).every(([id,level])=>id.length <= 100 && (allowRetired || !!getExercise(id)) && Object.hasOwn(LEVELS,level)));
}
export function eligible(p: Profile, includeManual=true): Exercise[] { return CATALOG.filter(e => (e.equipamento === 'nenhum' || p.equipment.includes(e.equipamento)) && (!p.lowImpact || isLowImpact(e.id)) && !p.excluded.includes(e.id) && !e.practiceOnly && (includeManual||!e.manualOnly) && (e.minLevel===undefined||Object.keys(LEVELS).indexOf(p.level)>=e.minLevel) && (!(['beginner','basic'].includes(p.movementLevels?.[e.id]??p.level)) || !ADVANCED.has(e.id))); }
/** Duração total em segundos: cada bloco soma suas séries e as pausas entre elas; entre blocos entra o descanso da rotina. */
export function duration(r: Routine): number { return r.sets.reduce((n, s) => n + blockDuration(s, r.rest), 0) + Math.max(0, r.sets.length - 1) * r.rest; }
export function blockDuration(s: SetSpec, rest: number): number { const n = setSeries(s); return s.seconds * n + (n - 1) * rest; }
/** Séries por bloco principal no plano gerado: quem está começando faz 2; intermediário e avançado, 3. */
export function seriesFor(level: CoachLevel): number { return level === 'beginner' || level === 'basic' ? 2 : 3; }
function orderedPool(pool: Exercise[], p: Profile, index: number): Exercise[] {
    const target = p.goal === 'mobility' ? 'alongar' : p.goal === 'fitness' || p.goal === 'weight' ? 'cardio' : 'forca';
    const group = p.goal === 'core' ? 'core' : index % 2 === 0 ? 'pernas' : 'bracos';
    const score = (e: Exercise) => Number(e.objetivo.includes(target)) * 4 + Number((p.secondaryGoals??[]).some(g=>e.objetivo.includes(g==='mobility'?'alongar':g==='fitness'||g==='weight'?'cardio':'forca'))) * 2 + Number(e.grupo.includes(group)) * 2 + Number(e.grupo.includes('corpo'));
    return [...pool].sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
}
export function generatePlan(p: Profile): Plan {
    if (!validProfile(p))
        throw new Error('Perfil inválido.');
    const pool = eligible(p,true);
    if (!pool.length)
        throw new Error('Nenhum exercício compatível com suas restrições.');
    const days: Day[] = [];
    let trainingIndex = 0;
    let previousRoutine: Routine | undefined;
    const timing = TIMING[p.level];
    for (let i = 0; i < 30; i++) {
        const date = offsetDate(p.start, i);
        const id = `day-${i + 1}`;
        if (!p.weekdays.includes(localDate(date).getDay())) {
            days.push({ id, date, status: 'rest' });
            previousRoutine = undefined;
            continue;
        }
        const sorted = orderedPool(pool, p, trainingIndex);
        const focus=p.split==='upper-lower'?(trainingIndex%2===0?'bracos':'pernas'):null;
        const sets: SetSpec[] = [];
        const r: Routine = { id: `routine-${trainingIndex % 2}`, title: p.goal === 'mobility' ? 'Mobilidade' : `Treino ${trainingIndex % 2 === 0 ? 'A' : 'B'}`, rest: timing.rest, sets };
        const warm = pool.find(e => e.id === 'rotacao-tronco') ?? pool.find(e => e.objetivo.includes('aquecer'));
        const cool = pool.find(e => e.id === 'alongamento-lateral') ?? pool.find(e => e.objetivo.includes('alongar'));
        const spec = (e: Exercise, seconds: number, series = 1): SetSpec => ({ exerciseId: e.id, seconds, ...(e.tipo === 'reps' ? { reps: Math.max(1, Math.floor(seconds * 1000 / e.ritmoMs * 0.7)) } : {}), ...(series > 1 ? { series } : {}) });
        const series = seriesFor(p.level);
        if (warm)
            sets.push(spec(warm, 30));
        const main = sorted.filter(e => e.id !== warm?.id && e.id !== cool?.id);
        const focused = focus ? main.filter(e => isFocused(e, focus)) : [];
        if (focus && focused.length) r.focus = focus;
        if (!recoveryAllows(previousRoutine, r)) {
            days.push({ id, date, status: 'rest' });
            previousRoutine = undefined;
            continue;
        }
        const choices = focused.length ? focused : main.length ? main : sorted;
        const cap = Math.min(12, Math.max(1, Math.floor((p.minutes * 60 - 60) / ((timing.work + timing.rest) * series))));
        // Alternate movement groups where possible, avoiding repeated consecutive sets.
        const used = new Set<string>();
        const preferredGroups = ['pernas', 'bracos', 'core', 'corpo'];
        for (let n = 0; n < cap; n++) {
            const group = preferredGroups[(n + trainingIndex) % 4];
            if (used.size === choices.length)
                used.clear();
            const e = choices.find(x => !used.has(x.id) && x.grupo.some(g => g === group)) ?? choices.find(x => !used.has(x.id)) ?? choices[0];
            const next = spec(e, timing.work, series);
            const reserve = cool ? 30 + r.rest : 0;
            if (duration(r) + blockDuration(next, r.rest) + (sets.length ? r.rest : 0) + reserve > p.minutes * 60)
                break;
            sets.push(next);
            used.add(e.id);
        }
        if (cool && duration(r) + 30 + (sets.length ? r.rest : 0) <= p.minutes * 60)
            sets.push(spec(cool, 30));
        if (!sets.length)
            sets.push(spec(sorted[0], timing.work));
        days.push({ id, date, routine: r, status: 'planned' });
        previousRoutine = r;
        trainingIndex++;
    }
    return { id: `coach-${p.start}-${p.goal}-${p.level}`, version: 1, profile: structuredClone(p), days };
}
export function toWorkout(r: Routine, p: Profile): Workout {
    if(!r.sets.every(s=>cameraReady(s.exerciseId)))throw new Error('Esta rotina contém exercícios sem detector. Use o modo manual.');
    return { id: `coach-${r.id}-${Date.now()}`, seed: Date.now(), createdAt: Date.now(), options: { grupo: 'corpo', objetivo: p.goal === 'mobility' ? 'alongar' : p.goal === 'weight' || p.goal === 'fitness' ? 'cardio' : 'forca', duracao: p.minutes <= 6 ? 5 : p.minutes <= 8 ? 7 : p.minutes <= 12 ? 10 : 15, nivel: p.level === 'advanced' ? 'intenso' : p.level === 'intermediate' ? 'medio' : 'leve', equipamento: p.equipment.includes('cadeira') ? 'cadeira' : p.equipment.includes('tapete') ? 'tapete' : 'nenhum' }, blocks: r.sets.flatMap(s => Array.from({ length: setSeries(s) }, () => ({ exerciseId: s.exerciseId, durationMs: s.seconds * 1000, targetReps: getExercise(s.exerciseId)?.tipo==='reps'?(s.reps??Math.max(1,Math.floor(s.seconds*1000/getExercise(s.exerciseId)!.ritmoMs*.7))):undefined }))), restMs: r.rest * 1000 };
}
function isFocused(exercise: Exercise, focus: NonNullable<Routine['focus']>): boolean {
    const other = focus === 'bracos' ? 'pernas' : 'bracos';
    return exercise.grupo.includes(focus) && !exercise.grupo.includes(other) && !exercise.grupo.includes('corpo');
}
function recoveryAllows(previous?: Routine, next?: Routine): boolean {
    return !previous || !next || !!(previous.focus && next.focus && previous.focus !== next.focus);
}
function hasValidFocus(routine: Routine, profile: Profile): boolean {
    if (!routine.focus) return true;
    if (profile.split !== 'upper-lower') return false;
    const pool = eligible(profile);
    const warm = pool.find(e => e.id === 'rotacao-tronco') ?? pool.find(e => e.objetivo.includes('aquecer'));
    const cool = pool.find(e => e.id === 'alongamento-lateral') ?? pool.find(e => e.objetivo.includes('alongar'));
    const work = routine.sets.filter(s => s.exerciseId !== warm?.id && s.exerciseId !== cool?.id);
    const focus = routine.focus;
    return work.length > 0 && work.every(s => isFocused(getExercise(s.exerciseId)!, focus));
}
export function reschedule(plan: Plan, id: string, date: string): boolean {
    const from = plan.days.find(d => d.id === id), to = plan.days.find(d => d.date === date);
    if (!from || !to || from.status !== 'planned' || to.status !== 'rest' || !from.routine || date < dayKey(Date.now()) || !plan.profile.weekdays.includes(localDate(date).getDay()))
        return false;
    if (plan.days.some(d => d !== from && d !== to && [offsetDate(date, -1), offsetDate(date, 1)].includes(d.date) && !recoveryAllows(d.routine, from.routine)))
        return false;
    to.routine = from.routine;
    to.status = 'planned';
    delete from.routine;
    from.status = 'rest';
    return true;
}
export function validRoutine(x: unknown, allowRetired = false): x is Routine { const r = x as Routine; return !!r && typeof r.id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(r.id) && typeof r.title === 'string' && r.title.length <= 100 && (r.focus === undefined || r.focus === 'bracos' || r.focus === 'pernas') && Number.isInteger(r.rest) && r.rest >= 10 && r.rest <= 180 && Array.isArray(r.sets) && r.sets.length > 0 && r.sets.length <= 60 && r.sets.every(s => !!s && typeof s.exerciseId === 'string' && s.exerciseId.length <= 100 && (allowRetired || !!getExercise(s.exerciseId)) && Number.isInteger(s.seconds) && s.seconds >= 5 && s.seconds <= 180 && (s.reps === undefined || (Number.isInteger(s.reps) && s.reps >= 1 && s.reps <= 100)) && (s.series === undefined || (Number.isInteger(s.series) && s.series >= 1 && s.series <= MAX_SERIES))); }
export function validPlan(x: unknown): x is Plan {
    const p = x as Plan;
    if (!p || p.version !== 1 || typeof p.id !== 'string' || !(/^[a-zA-Z0-9_-]{1,100}$/).test(p.id) || !validProfile(p.profile, true) || !Array.isArray(p.days) || p.days.length !== 30)
        return false;
    const allowed = new Set(eligible(p.profile,true).map(e => e.id));
    return p.days.every((d, i) => {
        const historical = d?.status === 'completed' || d?.status === 'partial';
        return !!d && [`day-${i + 1}`, `${p.id}-day-${i + 1}`].includes(d.id) && d.date === offsetDate(p.profile.start, i) && ['planned', 'rest', 'completed', 'partial'].includes(d.status) &&
        (d.status === 'rest' ? !d.routine && !d.result : validRoutine(d.routine, historical) && (historical || (duration(d.routine) <= p.profile.minutes * 60 && d.routine.sets.every(s => allowed.has(s.exerciseId)) && p.profile.weekdays.includes(localDate(d.date).getDay()) && hasValidFocus(d.routine, p.profile) && recoveryAllows(p.days[i - 1]?.routine, d.routine)))) &&
        (historical ? validResult(d.result) && d.result.total === d.routine!.sets.length : !d.result) &&
        (d.exerciseNames === undefined || (historical && !!d.exerciseNames && typeof d.exerciseNames === 'object' &&
            Object.entries(d.exerciseNames).every(([id, name]) => id.length <= 100 && typeof name === 'string' && name.length <= 200)));
    });
}
function validResult(x: unknown): x is Result { const r = x as Result; return !!r && ['manual', 'camera','mixed'].includes(r.source) && [r.completed, r.total, r.reps, r.seconds, r.at].every(n => Number.isFinite(n) && n >= 0) && r.completed <= r.total && (r.pain === undefined || typeof r.pain === 'boolean') && (r.effort === undefined || ['easy', 'normal', 'hard'].includes(r.effort)) && (r.blocks===undefined||Array.isArray(r.blocks)&&r.blocks.length<=60&&r.blocks.every(b=>!!b&&typeof b.exerciseId==='string'&&b.exerciseId.length<=100&&Number.isFinite(b.reps)&&b.reps>=0&&Number.isFinite(b.seconds)&&b.seconds>=0&&typeof b.completed==='boolean'&&[b.amplitude,b.confidence,b.coverage].every(v=>v===undefined||Number.isFinite(v)&&v>=0&&v<=1))); }
export function advice(result: Result): string { if (result.pain)
    return 'Interrompa o exercício doloroso e procure orientação profissional antes de retomar.'; if (result.completed < result.total || result.effort === 'hard')
    return 'Considere reduzir o volume ou aumentar a recuperação.'; if (result.effort === 'easy')
    return 'Treino confortável. Mantenha a rotina ate confirmar consistência em outras sessões.'; return 'Mantenha a rotina e observe a recuperação.'; }
