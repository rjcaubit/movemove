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
    /** `score` (issue #26): acerto medido pela câmera — repetições completas sobre contadas, ou tempo em posição sobre tempo avaliado (0–1). */
    blocks?: { exerciseId:string; reps:number; seconds:number; completed:boolean; amplitude?:number; score?:number; confidence?:number; coverage?:number; source?:'manual'|'camera'|'mixed' }[];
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
/**
 * Prescrição por nível (issue #21). Regras de programa derivadas de docs/coach/PESQUISA-SERIES.md
 * (Fitloop, Calisthenics Family, r/bwf RR, ACSM 2009, Schoenfeld 2017, Grgic 2017, Singer 2024).
 * NÃO é validação clínica: são faixas conservadoras para adultos sem restrição, com aviso no app.
 */
export type Pattern = 'empurrar' | 'puxar' | 'pernas' | 'quadril' | 'core' | 'condicionamento' | 'mobilidade';
export const PATTERN: Record<string, Pattern> = {
    'flexao': 'empurrar', 'flexao-inclinada': 'empurrar', 'flexao-parede': 'empurrar', 'triceps-cadeira': 'empurrar', 'elevacao-lateral': 'empurrar',
    'barra-sustentacao': 'puxar', 'barra-escapular': 'puxar', 'barra-fixa': 'puxar', 'remada-elastico': 'puxar',
    'meio-agachamento': 'pernas', 'agachamento': 'pernas', 'agachamento-sumo': 'pernas', 'afundo': 'pernas', 'afundo-lateral': 'pernas',
    'agachamento-salto': 'pernas', 'cadeira-isometrica': 'pernas', 'panturrilha': 'pernas', 'passada-bracos': 'pernas',
    'ponte': 'quadril', 'super-homem': 'quadril',
    'prancha': 'core', 'prancha-lateral': 'core', 'abdominal': 'core', 'elevacao-pernas': 'core', 'dead-bug': 'core', 'torcao-joelho': 'core',
    'joelho-alto': 'condicionamento', 'cotovelo-joelho': 'condicionamento', 'chute-cruzado': 'condicionamento', 'saltito-lateral': 'condicionamento',
    'polichinelo': 'condicionamento', 'burpee': 'condicionamento', 'patinador': 'condicionamento', 'chute-gluteo': 'condicionamento',
    'escalador': 'condicionamento', 'marcha-controlada': 'condicionamento',
    'rotacao-tronco': 'mobilidade', 'alongamento-lateral': 'mobilidade', 'mobilidade-ombros': 'mobilidade', 'mobilidade-punhos': 'mobilidade', 'mobilidade-tornozelo': 'mobilidade',
};
export const patternOf = (e: Exercise): Pattern => PATTERN[e.id] ?? (e.objetivo.includes('alongar') ? 'mobilidade' : e.grupo.includes('bracos') ? 'empurrar' : e.grupo.includes('pernas') ? 'pernas' : e.grupo.includes('core') ? 'core' : 'condicionamento');
export interface Prescription {
    /** Séries por bloco principal no início do ciclo. */
    series: number;
    /** A partir desta semana do ciclo (0 = primeira), passa a este número de séries. */
    seriesFrom?: { week: number; series: number };
    /** Descanso entre séries e entre exercícios, em segundos. */
    rest: number;
    /** Faixa de repetições [piso, topo] por padrão; a rampa semanal vai do piso ao topo em 4 semanas. */
    reps: Record<Pattern, [number, number]>;
    /** Faixa em segundos para isométricos. */
    hold: [number, number];
}
export const PRESCRIPTION: Record<CoachLevel, Prescription> = {
    beginner:     { series: 2, seriesFrom: { week: 2, series: 3 }, rest: 45, hold: [15, 20], reps: { empurrar: [6, 10], puxar: [5, 8], pernas: [8, 12], quadril: [10, 15], core: [8, 12], condicionamento: [10, 15], mobilidade: [6, 10] } },
    basic:        { series: 3, rest: 60, hold: [20, 30], reps: { empurrar: [6, 10], puxar: [5, 8], pernas: [10, 15], quadril: [12, 15], core: [10, 15], condicionamento: [12, 20], mobilidade: [8, 10] } },
    intermediate: { series: 3, rest: 60, hold: [30, 45], reps: { empurrar: [8, 12], puxar: [6, 10], pernas: [12, 20], quadril: [15, 20], core: [12, 20], condicionamento: [15, 20], mobilidade: [8, 12] } },
    advanced:     { series: 4, rest: 90, hold: [45, 60], reps: { empurrar: [8, 12], puxar: [6, 10], pernas: [12, 20], quadril: [15, 20], core: [15, 20], condicionamento: [15, 25], mobilidade: [8, 12] } },
};
/** Ordem de padrões em cada sessão por objetivo; padrões sem exercício disponível (ex.: puxar sem barra) são pulados. */
const SESSION: Record<CoachGoal, Pattern[]> = {
    strength: ['pernas', 'empurrar', 'core', 'quadril', 'puxar', 'condicionamento', 'pernas', 'empurrar'],
    skills:   ['empurrar', 'pernas', 'core', 'puxar', 'quadril', 'condicionamento', 'empurrar', 'core'],
    core:     ['core', 'pernas', 'empurrar', 'quadril', 'core', 'condicionamento', 'puxar', 'core'],
    fitness:  ['pernas', 'empurrar', 'condicionamento', 'core', 'quadril', 'condicionamento', 'puxar', 'pernas'],
    weight:   ['pernas', 'condicionamento', 'empurrar', 'core', 'condicionamento', 'quadril', 'puxar', 'pernas'],
    mobility: ['mobilidade', 'pernas', 'core', 'quadril', 'mobilidade', 'empurrar', 'mobilidade', 'core'],
};
/**
 * Ordem de preferência dentro de cada padrão: `easy` para quem começa (variação mais acessível primeiro),
 * `hard` para intermediário/avançado. O treino A usa a 1ª opção disponível e o B a 2ª.
 */
const PREFERENCE: Record<Pattern, { easy: string[]; hard: string[] }> = {
    empurrar: { easy: ['flexao-parede', 'flexao-inclinada', 'elevacao-lateral', 'triceps-cadeira', 'flexao'], hard: ['flexao', 'triceps-cadeira', 'flexao-inclinada', 'flexao-parede', 'elevacao-lateral'] },
    puxar: { easy: ['barra-sustentacao', 'barra-escapular', 'remada-elastico', 'barra-fixa'], hard: ['barra-fixa', 'remada-elastico', 'barra-escapular', 'barra-sustentacao'] },
    pernas: { easy: ['meio-agachamento', 'agachamento', 'agachamento-sumo', 'panturrilha', 'afundo', 'passada-bracos', 'afundo-lateral', 'cadeira-isometrica', 'agachamento-salto'], hard: ['afundo', 'agachamento-sumo', 'agachamento-salto', 'afundo-lateral', 'agachamento', 'passada-bracos', 'cadeira-isometrica', 'panturrilha', 'meio-agachamento'] },
    quadril: { easy: ['ponte', 'super-homem'], hard: ['ponte', 'super-homem'] },
    core: { easy: ['dead-bug', 'abdominal', 'prancha', 'torcao-joelho', 'elevacao-pernas', 'prancha-lateral'], hard: ['prancha', 'elevacao-pernas', 'prancha-lateral', 'abdominal', 'dead-bug', 'torcao-joelho'] },
    condicionamento: { easy: ['marcha-controlada', 'joelho-alto', 'cotovelo-joelho', 'chute-cruzado', 'chute-gluteo', 'saltito-lateral', 'patinador', 'polichinelo', 'escalador', 'burpee'], hard: ['burpee', 'polichinelo', 'escalador', 'patinador', 'saltito-lateral', 'joelho-alto', 'chute-gluteo', 'cotovelo-joelho', 'chute-cruzado', 'marcha-controlada'] },
    mobilidade: { easy: ['rotacao-tronco', 'alongamento-lateral', 'mobilidade-ombros', 'mobilidade-tornozelo', 'mobilidade-punhos'], hard: ['rotacao-tronco', 'alongamento-lateral', 'mobilidade-ombros', 'mobilidade-tornozelo', 'mobilidade-punhos'] },
};
const preferenceRank = (e: Exercise, level: CoachLevel): number => {
    const list = PREFERENCE[patternOf(e)][level === 'beginner' || level === 'basic' ? 'easy' : 'hard'];
    const index = list.indexOf(e.id);
    return index === -1 ? list.length : index;
};
/** Exercícios principais por sessão conforme os minutos (3 a 6 nas referências; menos em sessões curtas). */
export const mainBlocksFor = (minutes: number): number => minutes <= 10 ? 2 : minutes <= 15 ? 3 : minutes <= 20 ? 4 : minutes <= 30 ? 5 : minutes <= 40 ? 6 : 7;
/** Semana do ciclo (0–3) usada na rampa: a 5ª semana parcial mantém o topo. */
export const cycleWeek = (dayIndex: number): number => Math.min(3, Math.floor(dayIndex / 7));
const ramp = ([floor, top]: [number, number], week: number): number => floor + Math.round((top - floor) * week / 3);
export function seriesAt(level: CoachLevel, week: number): number { const rx = PRESCRIPTION[level]; return rx.seriesFrom && week >= rx.seriesFrom.week ? rx.seriesFrom.series : rx.series; }
/**
 * Teto de segundos de um bloco por `reps` (issue #32): o ritmo do catálogo é o de jogo; a repetição controlada
 * leva ~1,6× isso, mais 5 s para se posicionar. No treino o bloco por reps conta para cima e termina pela meta;
 * este valor serve ao orçamento de tempo e ao aviso de "passou do tempo de referência". Múltiplos de 5.
 */
const TEMPO: Record<CoachLevel, number> = { beginner: 1.6, basic: 1.5, intermediate: 1.4, advanced: 1.3 };
const secondsFor = (e: Exercise, reps: number, level: CoachLevel = 'beginner'): number => Math.min(180, Math.max(10, Math.ceil((reps * e.ritmoMs / 1000 * TEMPO[level] + 5) / 5) * 5));
/** Bloco principal prescrito: reps pela faixa do padrão (ou segundos, se isométrico) na semana do ciclo. */
export function prescribeSet(e: Exercise, level: CoachLevel, week = 0, series = 1): SetSpec {
    const rx = PRESCRIPTION[level];
    const extra = series > 1 ? { series } : {};
    if (e.tipo === 'tempo') return { exerciseId: e.id, seconds: Math.min(180, Math.max(5, ramp(rx.hold, week))), ...extra };
    const reps = Math.min(100, Math.max(1, ramp(rx.reps[patternOf(e)], week)));
    return { exerciseId: e.id, seconds: secondsFor(e, reps, level), reps, ...extra };
}
/** Aquecimento e volta à calma: um bloco cada, por tempo, com reps leves pelo ritmo. */
const easySet = (e: Exercise, seconds: number): SetSpec => ({ exerciseId: e.id, seconds, ...(e.tipo === 'reps' ? { reps: Math.max(1, Math.floor(seconds * 1000 / e.ritmoMs * 0.7)) } : {}) });
const warmFor = (pool: Exercise[]) => pool.find(e => e.id === 'rotacao-tronco') ?? pool.find(e => e.objetivo.includes('aquecer'));
const coolFor = (pool: Exercise[]) => pool.find(e => e.id === 'alongamento-lateral') ?? pool.find(e => e.objetivo.includes('alongar'));
/** Frase de esforço mostrada nos blocos principais por repetições (RIR 1–2 nas referências). */
export const EFFORT_CUE = 'Pare 1 ou 2 repetições antes do limite.';
export const isLowImpact = (id: string) => !HIGH_IMPACT.has(id) && !getExercise(id)?.salto;
export function localDate(s: string): Date { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }
export function validDate(s: unknown): s is string { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && dayKey(localDate(s).getTime()) === s; }
/**
 * Treinar fora do dia (issue #37). 'today': o treino de hoje; 'late': um treino planejado que passou sem
 * resultado (pode ser feito hoje); 'early': o próximo treino planejado, quando não há nenhum pendente até hoje
 * (pode ser adiantado). O resultado fica sempre no dia planejado. null: não dá para treinar este dia agora.
 */
export type TrainWindow = 'today' | 'late' | 'early';
export function trainWindow(plan: Plan, day: Day, today: string): TrainWindow | null {
    if (day.status !== 'planned' || !day.routine) return null;
    if (day.date === today) return 'today';
    if (day.date < today) return 'late';
    if (plan.days.some(d => d.status === 'planned' && d.routine && d.date <= today)) return null;
    const next = plan.days.find(d => d.status === 'planned' && d.routine && d.date > today);
    return next?.id === day.id ? 'early' : null;
}
export function offsetDate(s: string, offset: number): string { const d = localDate(s); d.setDate(d.getDate() + offset); return dayKey(d.getTime()); }
export function validProfile(x: unknown, allowRetired = false): x is Profile {
    const p = x as Profile;
    return !!p && Object.hasOwn(GOALS, p.goal) && Object.hasOwn(LEVELS, p.level) && Array.isArray(p.weekdays) && p.weekdays.length > 0 && p.weekdays.length <= 7 && new Set(p.weekdays).size === p.weekdays.length && p.weekdays.every(n => Number.isInteger(n) && n >= 0 && n <= 6) && Number.isInteger(p.minutes) && p.minutes >= 5 && p.minutes <= 60 && Array.isArray(p.equipment) && p.equipment.every(e => Object.hasOwn(EQUIP_LABEL,e)) && typeof p.lowImpact === 'boolean' && Array.isArray(p.excluded) && p.excluded.every(id => typeof id === 'string' && id.length <= 100 && (allowRetired || !!getExercise(id))) && validDate(p.start) && (p.secondaryGoals===undefined||Array.isArray(p.secondaryGoals)&&p.secondaryGoals.every(g=>Object.hasOwn(GOALS,g))) && (p.split===undefined||['auto','full','upper-lower'].includes(p.split)) && (p.movementLevels===undefined||p.movementLevels!==null&&typeof p.movementLevels==='object'&&Object.entries(p.movementLevels).every(([id,level])=>id.length <= 100 && (allowRetired || !!getExercise(id)) && Object.hasOwn(LEVELS,level)));
}
export function eligible(p: Profile, includeManual=true): Exercise[] { return CATALOG.filter(e => (e.equipamento === 'nenhum' || p.equipment.includes(e.equipamento)) && (!p.lowImpact || isLowImpact(e.id)) && !p.excluded.includes(e.id) && !e.practiceOnly && (includeManual||!e.manualOnly) && (e.minLevel===undefined||Object.keys(LEVELS).indexOf(p.level)>=e.minLevel) && (!(['beginner','basic'].includes(p.movementLevels?.[e.id]??p.level)) || !ADVANCED.has(e.id))); }
/** Duração total em segundos: cada bloco soma suas séries e as pausas entre elas; entre blocos entra o descanso da rotina. */
export function duration(r: Routine): number { return r.sets.reduce((n, s) => n + blockDuration(s, r.rest), 0) + Math.max(0, r.sets.length - 1) * r.rest; }
export function blockDuration(s: SetSpec, rest: number): number { const n = setSeries(s); return s.seconds * n + (n - 1) * rest; }
/** Séries por bloco principal no início do ciclo (compatibilidade; a rampa semanal está em `seriesAt`). */
export function seriesFor(level: CoachLevel): number { return PRESCRIPTION[level].series; }
function orderedPool(pool: Exercise[], p: Profile): Exercise[] {
    const target = p.goal === 'mobility' ? 'alongar' : p.goal === 'fitness' || p.goal === 'weight' ? 'cardio' : 'forca';
    const score = (e: Exercise) => Number(e.objetivo.includes(target)) * 4 + Number((p.secondaryGoals??[]).some(g=>e.objetivo.includes(g==='mobility'?'alongar':g==='fitness'||g==='weight'?'cardio':'forca'))) * 2;
    return [...pool].sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
}
/**
 * Escolhe os exercícios principais da sessão seguindo a ordem de padrões do objetivo. Dentro de cada
 * padrão, o treino A usa a primeira opção e o B a segunda (quando existe), sem repetir exercício na sessão.
 */
function pickMain(choices: Exercise[], p: Profile, routineIndex: number, count: number): Exercise[] {
    const sequence = SESSION[p.goal];
    const picked: Exercise[] = [];
    const used = new Set<string>();
    for (let k = 0; k < sequence.length * 2 && picked.length < count; k++) {
        const candidates = choices.filter(e => patternOf(e) === sequence[k % sequence.length] && !used.has(e.id))
            .sort((a, b) => preferenceRank(a, p.level) - preferenceRank(b, p.level));
        if (!candidates.length) continue;
        // O treino B só troca de exercício quando a 2ª opção ainda é uma variação principal (não um acessório do fim da lista).
        const alternative = candidates[1];
        const e = routineIndex === 1 && alternative && preferenceRank(alternative, p.level) < 4 ? alternative : candidates[0];
        picked.push(e); used.add(e.id);
    }
    for (const e of choices) { if (picked.length >= count) break; if (!used.has(e.id)) { picked.push(e); used.add(e.id); } }
    return picked;
}
/**
 * Encaixa a sessão no tempo. Ordem de corte (referências: cortar a última série antes do descanso):
 * menos exercícios até 3 → menos séries → menos exercícios → descanso menor → sem volta à calma → sem aquecimento.
 */
function fitBudget(main: Exercise[], p: Profile, week: number, warm: Exercise | undefined, cool: Exercise | undefined): { sets: SetSpec[]; rest: number } {
    const rx = PRESCRIPTION[p.level];
    const budget = p.minutes * 60;
    const fullSeries = seriesAt(p.level, week);
    const warmSeconds = p.minutes < 20 ? 30 : 45;
    const build = (n: number, series: number, rest: number, withWarm: boolean, withCool: boolean) => {
        const sets: SetSpec[] = [];
        if (withWarm && warm) sets.push(easySet(warm, warmSeconds));
        for (const e of main.slice(0, n)) sets.push(prescribeSet(e, p.level, week, series));
        if (withCool && cool) sets.push(easySet(cool, 30));
        return { sets, rest };
    };
    const fits = (r: { sets: SetSpec[]; rest: number }) => r.sets.length > 0 && duration({ id: 'x', title: 'x', ...r }) <= budget;
    const floor = Math.min(3, main.length);
    const attempts: Array<[number, number, number, boolean, boolean]> = [];
    for (const rest of [rx.rest, 45, 30]) for (const [withWarm, withCool] of [[true, true], [true, false], [false, false]] as const) {
        for (let n = main.length; n >= floor; n--) attempts.push([n, fullSeries, rest, withWarm, withCool]);
        for (let series = fullSeries - 1; series >= 1; series--) for (let n = floor; n >= 1; n--) attempts.push([n, series, rest, withWarm, withCool]);
        for (let n = floor - 1; n >= 1; n--) attempts.push([n, fullSeries, rest, withWarm, withCool]);
    }
    for (const [n, series, rest, withWarm, withCool] of attempts) { const r = build(n, series, rest, withWarm, withCool); if (fits(r)) return r; }
    const single = main[0] ?? warm ?? cool;
    return { sets: single ? [{ ...prescribeSet(single, p.level, 0, 1), seconds: Math.min(budget, prescribeSet(single, p.level, 0, 1).seconds) }] : [], rest: 30 };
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
    const sorted = orderedPool(pool, p);
    const warm = warmFor(pool);
    const cool = coolFor(pool);
    const main = sorted.filter(e => e.id !== warm?.id && e.id !== cool?.id);
    for (let i = 0; i < 30; i++) {
        const date = offsetDate(p.start, i);
        const id = `day-${i + 1}`;
        if (!p.weekdays.includes(localDate(date).getDay())) {
            days.push({ id, date, status: 'rest' });
            previousRoutine = undefined;
            continue;
        }
        const routineIndex = trainingIndex % 2;
        const focus = p.split === 'upper-lower' ? (routineIndex === 0 ? 'bracos' : 'pernas') : null;
        const focused = focus ? main.filter(e => isFocused(e, focus)) : [];
        const r: Routine = { id: `routine-${routineIndex}`, title: p.goal === 'mobility' ? 'Mobilidade' : `Treino ${routineIndex === 0 ? 'A' : 'B'}`, rest: PRESCRIPTION[p.level].rest, sets: [] };
        if (focus && focused.length) r.focus = focus;
        // Dias seguidos só com foco alternado (superior/inferior); do contrário, entra descanso.
        if (!recoveryAllows(previousRoutine, r)) {
            days.push({ id, date, status: 'rest' });
            previousRoutine = undefined;
            continue;
        }
        const choices = focused.length ? focused : main.length ? main : sorted;
        const week = cycleWeek(i);
        const picked = pickMain(choices, p, routineIndex, mainBlocksFor(p.minutes));
        const fitted = fitBudget(picked, p, week, warm, cool);
        r.sets = fitted.sets;
        r.rest = fitted.rest;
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
    const warm = warmFor(pool);
    const cool = coolFor(pool);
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
function validResult(x: unknown): x is Result { const r = x as Result; return !!r && ['manual', 'camera','mixed'].includes(r.source) && [r.completed, r.total, r.reps, r.seconds, r.at].every(n => Number.isFinite(n) && n >= 0) && r.completed <= r.total && (r.pain === undefined || typeof r.pain === 'boolean') && (r.effort === undefined || ['easy', 'normal', 'hard'].includes(r.effort)) && (r.blocks===undefined||Array.isArray(r.blocks)&&r.blocks.length<=60&&r.blocks.every(b=>!!b&&typeof b.exerciseId==='string'&&b.exerciseId.length<=100&&Number.isFinite(b.reps)&&b.reps>=0&&Number.isFinite(b.seconds)&&b.seconds>=0&&typeof b.completed==='boolean'&&[b.amplitude,b.score,b.confidence,b.coverage].every(v=>v===undefined||Number.isFinite(v)&&v>=0&&v<=1))); }
export function advice(result: Result): string { if (result.pain)
    return 'Interrompa o exercício doloroso e procure orientação profissional antes de retomar.'; if (result.completed < result.total || result.effort === 'hard')
    return 'Considere reduzir o volume ou aumentar a recuperação.'; if (result.effort === 'easy')
    return 'Treino confortável. Mantenha a rotina ate confirmar consistência em outras sessões.'; return 'Mantenha a rotina e observe a recuperação.'; }
