import { coachHeading, coachIcon } from './chrome.ts';
import { h } from '../ui/dom.ts';
import { navigate } from '../router.ts';
import { CATALOG, cameraReady, type CoachExercise } from './catalog.ts';
import type { LiveMetrics } from './live-camera.ts';

/**
 * Laboratório de detectores: um movimento por vez, câmera ligada o tempo todo,
 * contagem e sinais ao vivo, e um veredito por movimento ("funcionou"/"falhou")
 * que pode ser exportado para investigar os detectores que não leem bem.
 */
const LAB_KEY = 'mm2.coach.lab';
interface LabRecord { verdict: 'ok' | 'fail'; note: string; at: number; reps: number; holdSeconds: number; confidence: number; coverage: number; amplitude?: number; events: string[]; agent: string }
type LabStore = Record<string, LabRecord>;

function loadLab(): LabStore { try { const raw = JSON.parse(localStorage.getItem(LAB_KEY) ?? '{}'); return raw && typeof raw === 'object' ? raw as LabStore : {}; } catch { return {}; } }
function saveLab(store: LabStore): void { try { localStorage.setItem(LAB_KEY, JSON.stringify(store)); } catch { /* Sem armazenamento: o veredito vale só nesta tela. */ } }
const clock = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const pct = (v: number) => Math.round(v * 100) + '%';

export function labScreen(root: HTMLElement): () => void {
    const p = h('div', { class: 'page coach-page coach-lab-page' }, coachHeading('Testar detectores', '/coach/exercicios'));
    root.append(p);
    const exercises = CATALOG.filter(e => cameraReady(e.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    let store = loadLab();
    let current: CoachExercise | null = null;
    let camera: { el: HTMLElement; destroy: () => void } | null = null;
    let token = 0;
    let metrics: LiveMetrics = { reps: 0, holdSeconds: 0, confidence: 0, coverage: 0 };
    const events: string[] = [];

    const picker = h('select', { class: 'coach-input', 'aria-label': 'Movimento para testar', on: { change: () => open(exercises.find(e => e.id === picker.value) ?? null) } },
        h('option', { value: '' }, 'Escolha um movimento'),
        ...exercises.map(e => h('option', { value: e.id }, e.nome + (store[e.id] ? (store[e.id].verdict === 'ok' ? ' — funcionou' : ' — falhou') : ''))));
    const detectorInfo = h('p', { class: 'coach-meta' });
    const host = h('div', { class: 'coach-lab-stage' }, h('p', { class: 'coach-lab-empty' }, 'Escolha um movimento para ligar a câmera.'));
    const big = h('div', { class: 'coach-lab-big' }, h('strong', null, '0'), h('span', null, 'repetições'));
    const stats = h('div', { class: 'coach-lab-stats' });
    const log = h('ol', { class: 'coach-lab-log', 'aria-label': 'Eventos do detector' });
    const note = h('textarea', { class: 'coach-input coach-lab-note', rows: 2, placeholder: 'O que aconteceu? (ex.: contou só quando agachei muito fundo)' });
    const verdictStatus = h('p', { role: 'status', class: 'body' });
    const summary = h('div', { class: 'coach-lab-summary' });

    function paintStats() {
        const holdBased = current?.tipo === 'tempo';
        big.replaceChildren(h('strong', null, String(holdBased ? metrics.holdSeconds : metrics.reps)), h('span', null, holdBased ? 'segundos sustentados' : 'repetições contadas'));
        stats.replaceChildren(
            stat('Confiança', pct(metrics.confidence)), stat('Cobertura', pct(metrics.coverage)),
            stat('Amplitude', metrics.amplitude === undefined ? '—' : pct(metrics.amplitude)));
    }
    const stat = (label: string, value: string) => h('div', null, h('strong', null, value), h('span', null, label));
    function logEvent(text: string) {
        events.unshift(clock() + '  ' + text);
        if (events.length > 40) events.pop();
        log.replaceChildren(...events.slice(0, 12).map(line => h('li', null, line)));
    }
    function paintSummary() {
        const entries = Object.entries(store);
        summary.replaceChildren(h('h2', { class: 'h2' }, 'Registros'),
            entries.length ? h('div', { class: 'coach-lab-chips' }, ...entries.map(([id, record]) => h('span', { class: 'coach-tag ' + (record.verdict === 'ok' ? 'is-ok' : 'is-fail') },
                (exercises.find(e => e.id === id)?.nome ?? id) + ': ' + (record.verdict === 'ok' ? 'funcionou' : 'falhou'))))
                : h('p', { class: 'body' }, 'Nenhum movimento registrado ainda.'),
            h('div', { class: 'coach-lab-actions' },
                h('button', { type: 'button', class: 'btn btn-secondary coach-btn', disabled: !entries.length, on: { click: exportAll } }, 'Exportar JSON'),
                h('button', { type: 'button', class: 'btn btn-secondary coach-btn', disabled: !entries.length, on: { click: () => { if (confirm('Apagar todos os registros do laboratório?')) { store = {}; saveLab(store); paintSummary(); refreshPicker(); } } } }, 'Limpar registros')));
    }
    function refreshPicker() {
        for (const option of picker.options) { const e = exercises.find(x => x.id === option.value); if (e) option.textContent = e.nome + (store[e.id] ? (store[e.id].verdict === 'ok' ? ' — funcionou' : ' — falhou') : ''); }
    }
    function exportAll() {
        const payload = { version: 1, exportedAt: new Date().toISOString(), records: store };
        const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
        const a = h('a', { href: url, download: 'movemove-detectores.json' }); a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    function record(verdict: LabRecord['verdict']) {
        if (!current) return;
        store[current.id] = { verdict, note: note.value.trim().slice(0, 500), at: Date.now(), reps: metrics.reps, holdSeconds: metrics.holdSeconds,
            confidence: metrics.confidence, coverage: metrics.coverage, ...(metrics.amplitude !== undefined ? { amplitude: metrics.amplitude } : {}),
            events: events.slice(0, 20), agent: navigator.userAgent };
        saveLab(store);
        verdictStatus.textContent = `${current.nome}: ${verdict === 'ok' ? 'funcionou' : 'falhou'} (registrado ${clock()}).`;
        paintSummary(); refreshPicker();
    }
    function closeCamera() { token++; camera?.destroy(); camera = null; }
    async function open(exercise: CoachExercise | null) {
        closeCamera();
        current = exercise;
        events.length = 0; log.replaceChildren();
        metrics = { reps: 0, holdSeconds: 0, confidence: 0, coverage: 0 };
        note.value = store[exercise?.id ?? '']?.note ?? '';
        verdictStatus.textContent = '';
        paintStats();
        if (!exercise) { host.replaceChildren(h('p', { class: 'coach-lab-empty' }, 'Escolha um movimento para ligar a câmera.')); detectorInfo.replaceChildren(); return; }
        detectorInfo.replaceChildren(h('span', null, 'detector ' + exercise.detector), h('span', null, exercise.tipo === 'tempo' ? 'por tempo' : 'por repetições'),
            h('span', null, 'câmera ' + (exercise.camera === 'lateral' ? 'lateral' : 'frontal')));
        const mine = ++token;
        host.replaceChildren(h('p', { class: 'coach-lab-empty', role: 'status' }, 'Carregando detector local…'));
        try {
            const { liveCamera } = await import('./live-camera.ts');
            if (mine !== token) return;
            camera = liveCamera(exercise, () => true, m => { if (mine !== token) return; metrics = m; paintStats(); }, 'auto', event => {
                if (mine !== token) return;
                if (event.kind === 'rep') logEvent(`repetição ${event.count} (amplitude ${pct(event.amplitude)})`);
                else if (event.kind === 'hold') logEvent(`sustentação ${event.seconds} s`);
                else if (event.kind === 'ready') logEvent('câmera pronta');
                else logEvent(event.text);
            });
            host.replaceChildren(camera.el);
        } catch {
            if (mine === token) host.replaceChildren(h('p', { class: 'coach-lab-empty', role: 'status' }, 'Não foi possível iniciar a câmera.'));
        }
    }

    p.append(
        h('p', { class: 'body' }, 'Faça o movimento de frente para a câmera (ou de lado, quando indicado) e veja se a contagem acompanha. Registre o resultado para cada um.'),
        h('div', { class: 'coach-lab-pick' }, picker, detectorInfo),
        h('div', { class: 'coach-lab-grid' },
            host,
            h('div', { class: 'coach-lab-panel' }, big, stats,
                h('button', { type: 'button', class: 'btn btn-secondary coach-btn', on: { click: () => { if (current) void open(current); } } }, coachIcon('skip', 18), ' Zerar contagem'),
                log)),
        h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Veredito deste movimento'), note,
            h('div', { class: 'coach-grid' },
                h('button', { type: 'button', class: 'btn btn-primary coach-btn', on: { click: () => record('ok') } }, 'Funcionou'),
                h('button', { type: 'button', class: 'btn btn-secondary coach-btn', on: { click: () => record('fail') } }, 'Falhou')),
            verdictStatus),
        summary,
        h('a', { class: 'coach-text-link', href: '#/coach/exercicios', on: { click: (event: Event) => { event.preventDefault(); navigate('/coach/exercicios'); } } }, 'Voltar aos exercícios'));
    paintStats(); paintSummary();
    return () => closeCamera();
}
