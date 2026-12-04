import type { Plan, Day } from './model.ts';
import { localDate } from './model.ts';

/**
 * Dados da tela de Evolução (issue #39), sem DOM: mapa do ciclo, totais por semana, recordes com data,
 * sequência e séries de medidas. Tudo deriva do plano (e dos ciclos arquivados) guardados no navegador.
 */
export type CellState = 'done' | 'partial' | 'missed' | 'today' | 'planned' | 'rest' | 'future';
export interface CycleCell { id: string; date: string; state: CellState; reps: number; minutes: number }

const resultMinutes = (d: Day): number => d.result ? Math.round(d.result.seconds / 60) : 0;

/** Um quadradinho por dia do ciclo, na ordem do plano. */
export function cycleCells(plan: Plan, today: string): CycleCell[] {
    return plan.days.map(d => {
        let state: CellState;
        if (d.status === 'completed') state = 'done';
        else if (d.status === 'partial') state = 'partial';
        else if (d.status === 'rest' || !d.routine) state = d.date > today ? 'future' : 'rest';
        else if (d.date < today) state = 'missed';
        else if (d.date === today) state = 'today';
        else state = 'planned';
        return { id: d.id, date: d.date, state, reps: d.result?.reps ?? 0, minutes: resultMinutes(d) };
    });
}

export interface WeekTotal { week: number; label: string; planned: number; done: number; reps: number; minutes: number }
/** Totais por semana do ciclo (semana 1 = primeiros 7 dias do plano). */
export function weeklyTotals(plan: Plan): WeekTotal[] {
    const weeks: WeekTotal[] = [];
    plan.days.forEach((d, i) => {
        const w = Math.floor(i / 7);
        weeks[w] ??= { week: w + 1, label: `Sem. ${w + 1}`, planned: 0, done: 0, reps: 0, minutes: 0 };
        const t = weeks[w];
        if (d.routine) t.planned++;
        if (d.status === 'completed' || d.status === 'partial') t.done++;
        t.reps += d.result?.reps ?? 0;
        t.minutes += resultMinutes(d);
    });
    return weeks;
}

export interface RecordEntry { exerciseId: string; reps: number; seconds: number; date: string }
/** Melhor marca por exercício em todos os ciclos: reps (ou segundos, para isométricos), com a data em que aconteceu. */
export function records(cycles: Plan[]): RecordEntry[] {
    const best = new Map<string, RecordEntry>();
    for (const cycle of cycles) for (const day of cycle.days) for (const b of day.result?.blocks ?? []) {
        if (!b.completed && b.reps === 0 && b.seconds === 0) continue;
        const prev = best.get(b.exerciseId);
        const better = !prev || b.reps > prev.reps || (b.reps === prev.reps && b.seconds > prev.seconds);
        if (better) best.set(b.exerciseId, { exerciseId: b.exerciseId, reps: b.reps, seconds: b.seconds, date: day.date });
    }
    return [...best.values()].sort((a, b) => b.reps - a.reps || b.seconds - a.seconds || a.exerciseId.localeCompare(b.exerciseId));
}

/** Sessões planejadas seguidas cumpridas, contando para trás a partir de hoje (hoje pendente não quebra). */
export function streak(plan: Plan, today: string): number {
    let n = 0;
    for (const d of [...plan.days].reverse()) {
        if (!d.routine || d.date > today) continue;
        if (d.status === 'completed' || d.status === 'partial') n++;
        else if (d.date === today) continue;
        else break;
    }
    return n;
}

export const daysBetween = (from: string, to: string): number => Math.round((localDate(to).getTime() - localDate(from).getTime()) / 86400000);
/** "hoje", "ontem", "há 3 dias", "há 2 semanas". */
export function agoLabel(date: string, today: string): string {
    const n = daysBetween(date, today);
    if (n <= 0) return 'hoje';
    if (n === 1) return 'ontem';
    if (n < 14) return `há ${n} dias`;
    if (n < 60) return `há ${Math.round(n / 7)} semanas`;
    return `há ${Math.round(n / 30)} meses`;
}

export interface MetricPoint { date: string; value: number }
export function metricSeries(metrics: ReadonlyArray<{ date: string; weight?: number; waist?: number }> | undefined): { weight: MetricPoint[]; waist: MetricPoint[] } {
    const pick = (key: 'weight' | 'waist') => (metrics ?? []).filter(m => typeof m[key] === 'number' && m[key]! > 0).map(m => ({ date: m.date, value: m[key]! })).sort((a, b) => a.date.localeCompare(b.date));
    return { weight: pick('weight'), waist: pick('waist') };
}

/** Pontos de uma linha SVG (x por índice, y escalado ao intervalo), para séries curtas. */
export function linePoints(points: MetricPoint[], width: number, height: number, pad = 6): string {
    if (points.length < 2) return '';
    const values = points.map(p => p.value);
    const min = Math.min(...values), max = Math.max(...values);
    const span = max - min || 1;
    return points.map((p, i) => `${(pad + (i * (width - pad * 2)) / (points.length - 1)).toFixed(1)},${(height - pad - ((p.value - min) / span) * (height - pad * 2)).toFixed(1)}`).join(' ');
}
