import { coachHeading, coachIcon } from './chrome.ts';
import { h } from '../ui/dom.ts';
import { navigate } from '../router.ts';
import { CATALOG, cameraReady, type CoachExercise } from './catalog.ts';
import { avatar } from './avatar.ts';
import type { LiveMetrics, LiveCameraHandle, LabOverlay } from './live-camera.ts';

/**
 * Laboratório de detectores: um movimento por vez (carrossel), câmera ligada o tempo todo com o
 * movimento esperado sobreposto, contagem, acerto ao vivo e acumulado, e um veredito por movimento
 * ("funcionou"/"falhou") que pode ser exportado para investigar os detectores que não leem bem (issue #22).
 */
const LAB_KEY = 'mm2.coach.lab';
interface LabRecord { verdict: 'ok' | 'fail'; note: string; at: number; reps: number; holdSeconds: number; confidence: number; coverage: number; amplitude?: number; score?: number; events: string[]; agent: string }
type LabStore = Record<string, LabRecord>;

function loadLab(): LabStore { try { const raw = JSON.parse(localStorage.getItem(LAB_KEY) ?? '{}'); return raw && typeof raw === 'object' ? raw as LabStore : {}; } catch { return {}; } }
function saveLab(store: LabStore): void { try { localStorage.setItem(LAB_KEY, JSON.stringify(store)); } catch { /* Sem armazenamento: o veredito vale só nesta tela. */ } }
const clock = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const pct = (v: number) => Math.round(v * 100) + '%';
const verdictText = (record: LabRecord | undefined) => record ? (record.verdict === 'ok' ? 'funcionou' : 'falhou') : '';

export function labScreen(root: HTMLElement): () => void {
    const p = h('div', { class: 'page coach-page coach-lab-page' }, coachHeading('Testar detectores', '/coach/exercicios'));
    root.append(p);
    const exercises = CATALOG.filter(e => cameraReady(e.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    let store = loadLab();
    let index = -1;
    let current: CoachExercise | null = null;
    let camera: LiveCameraHandle | null = null;
    // Sobreposição (issue #41): boneco de referência alinhado ao corpo, articulações do detector coloridas pelo acerto, quadro congelado.
    const labOverlay: LabOverlay = { ghost: true, focus: true, frozen: false };
    const overlayButton = (key: keyof LabOverlay, label: string) => {
        const b = h('button', { type: 'button', class: 'btn btn-secondary coach-btn coach-lab-toggle', 'aria-pressed': String(labOverlay[key]), on: { click: () => {
            labOverlay[key] = !labOverlay[key];
            b.setAttribute('aria-pressed', String(labOverlay[key]));
            camera?.setOverlay({ [key]: labOverlay[key] });
            logEvent(`${label.toLocaleLowerCase('pt-BR')}: ${labOverlay[key] ? 'ligado' : 'desligado'}`);
        } } }, label);
        return b;
    };
    const overlayBar = h('div', { class: 'coach-lab-overlay', role: 'group', 'aria-label': 'Sobreposição' },
        overlayButton('ghost', 'Boneco sobre o vídeo'), overlayButton('focus', 'Articulações lidas'), overlayButton('frozen', 'Congelar quadro'));
    let guide: { el: HTMLElement; destroy: () => void } | null = null;
    let pip: HTMLElement | null = null;
    let token = 0;
    let metrics: LiveMetrics = { reps: 0, holdSeconds: 0, confidence: 0, coverage: 0 };
    const events: string[] = [];

    // Carrossel: um cartão por movimento, setas e teclado; o cartão atual fica centralizado.
    const cards = exercises.map((e, i) => h('button', { type: 'button', role: 'option', class: 'coach-lab-card', 'aria-selected': 'false', on: { click: () => select(i) } },
        h('strong', null, e.nome),
        h('span', { class: 'coach-lab-card-meta' }, h('span', null, e.tipo === 'tempo' ? 'por tempo' : 'por repetições'), h('span', null, e.camera === 'lateral' ? 'de lado' : 'de frente')),
        h('span', { class: 'coach-lab-card-verdict' })));
    const track = h('div', { class: 'coach-lab-track', role: 'listbox', 'aria-label': 'Movimento para testar', tabindex: 0,
        on: { keydown: (event: Event) => { const key = (event as KeyboardEvent).key; if (key === 'ArrowRight') { event.preventDefault(); step(1); } else if (key === 'ArrowLeft') { event.preventDefault(); step(-1); } } } }, ...cards);
    const position = h('span', { class: 'coach-lab-position', 'aria-live': 'polite' }, `${exercises.length} movimentos com câmera`);
    const arrow = (dir: -1 | 1) => h('button', { type: 'button', class: 'coach-lab-arrow', 'aria-label': dir < 0 ? 'Movimento anterior' : 'Próximo movimento', on: { click: () => step(dir) } }, dir < 0 ? '‹' : '›');
    const detectorInfo = h('p', { class: 'coach-meta' });

    const host = h('div', { class: 'coach-lab-stage' }, h('p', { class: 'coach-lab-empty' }, 'Escolha um movimento para ligar a câmera.'));
    const big = h('div', { class: 'coach-lab-big' }, h('strong', null, '0'), h('span', null, 'repetições'));
    const liveValue = h('strong', null, '—');
    const liveFill = h('div', { class: 'coach-lab-meter-fill' });
    const liveBox = h('div', { class: 'coach-lab-live' },
        h('div', { class: 'coach-lab-live-text' }, liveValue, h('span', null, 'acerto agora')),
        h('div', { class: 'coach-lab-meter', role: 'meter', 'aria-label': 'Acerto agora', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 }, liveFill));
    const stats = h('div', { class: 'coach-lab-stats' });
    const log = h('ol', { class: 'coach-lab-log', 'aria-label': 'Eventos do detector' });
    const note = h('textarea', { class: 'coach-input coach-lab-note', rows: 2, placeholder: 'O que aconteceu? (ex.: contou só quando agachei muito fundo)' });
    const verdictStatus = h('p', { role: 'status', class: 'body' });
    const summary = h('div', { class: 'coach-lab-summary' });

    const stat = (label: string, value: string) => h('div', null, h('strong', null, value), h('span', null, label));
    function paintStats() {
        const holdBased = current?.tipo === 'tempo';
        big.replaceChildren(h('strong', null, String(holdBased ? metrics.holdSeconds : metrics.reps)), h('span', null, holdBased ? 'segundos sustentados' : 'repetições contadas'));
        const live = metrics.live ?? 0;
        liveValue.textContent = current ? pct(live) : '—';
        liveFill.style.width = pct(live);
        liveFill.classList.toggle('is-ok', live >= 0.75);
        liveBox.querySelector('[role=meter]')?.setAttribute('aria-valuenow', String(Math.round(live * 100)));
        stats.replaceChildren(
            stat(holdBased ? 'tempo em posição' : 'repetições completas', metrics.score === undefined ? '—' : pct(metrics.score)),
            stat('Amplitude', metrics.amplitude === undefined ? '—' : pct(metrics.amplitude)),
            stat('Confiança', pct(metrics.confidence)), stat('Cobertura', pct(metrics.coverage)));
    }
    function logEvent(text: string) {
        events.unshift(clock() + '  ' + text);
        if (events.length > 40) events.pop();
        log.replaceChildren(...events.slice(0, 12).map(line => h('li', null, line)));
    }
    function paintCards() {
        cards.forEach((card, i) => {
            const record = store[exercises[i].id];
            card.setAttribute('aria-selected', String(i === index));
            card.classList.toggle('is-current', i === index);
            const verdict = card.querySelector('.coach-lab-card-verdict')!;
            verdict.textContent = verdictText(record);
            verdict.className = 'coach-lab-card-verdict' + (record ? (record.verdict === 'ok' ? ' is-ok' : ' is-fail') : '');
        });
        position.textContent = index < 0 ? `${exercises.length} movimentos com câmera` : `${index + 1} de ${exercises.length}`;
    }
    function paintSummary() {
        const entries = Object.entries(store);
        summary.replaceChildren(h('h2', { class: 'h2' }, 'Registros'),
            entries.length ? h('div', { class: 'coach-lab-chips' }, ...entries.map(([id, record]) => h('span', { class: 'coach-tag ' + (record.verdict === 'ok' ? 'is-ok' : 'is-fail') },
                (exercises.find(e => e.id === id)?.nome ?? id) + ': ' + verdictText(record))))
                : h('p', { class: 'body' }, 'Nenhum movimento registrado ainda.'),
            h('div', { class: 'coach-lab-actions' },
                h('button', { type: 'button', class: 'btn btn-secondary coach-btn', disabled: !entries.length, on: { click: exportAll } }, 'Exportar JSON'),
                h('button', { type: 'button', class: 'btn btn-secondary coach-btn', disabled: !entries.length, on: { click: () => { if (confirm('Apagar todos os registros do laboratório?')) { store = {}; saveLab(store); paintSummary(); paintCards(); } } } }, 'Limpar registros')));
    }
    function exportAll() {
        const payload = { version: 2, exportedAt: new Date().toISOString(), records: store };
        const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
        const a = h('a', { href: url, download: 'movemove-detectores.json' }); a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    function record(verdict: LabRecord['verdict']) {
        if (!current) return;
        store[current.id] = { verdict, note: note.value.trim().slice(0, 500), at: Date.now(), reps: metrics.reps, holdSeconds: metrics.holdSeconds,
            confidence: metrics.confidence, coverage: metrics.coverage, ...(metrics.amplitude !== undefined ? { amplitude: metrics.amplitude } : {}),
            ...(metrics.score !== undefined ? { score: metrics.score } : {}), events: events.slice(0, 20), agent: navigator.userAgent };
        saveLab(store);
        verdictStatus.textContent = `${current.nome}: ${verdictText(store[current.id])} (registrado ${clock()}).`;
        paintSummary(); paintCards();
    }
    function step(dir: -1 | 1) {
        if (!exercises.length) return;
        select(index < 0 ? (dir > 0 ? 0 : exercises.length - 1) : (index + dir + exercises.length) % exercises.length);
    }
    function select(i: number) {
        index = i;
        paintCards();
        cards[i].scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        void open(exercises[i]);
    }
    function closeCamera() { token++; camera?.destroy(); camera = null; }
    function closeGuide() { guide?.destroy(); guide = null; pip = null; }
    function expected(exercise: CoachExercise): HTMLElement | null {
        closeGuide();
        if (!exercise.poseKeyframes) return null;
        guide = avatar(exercise, 150, true);
        pip = h('div', { class: 'coach-lab-pip', 'aria-label': 'Movimento esperado' }, guide.el, h('span', null, 'esperado'));
        return pip;
    }
    async function open(exercise: CoachExercise | null) {
        closeCamera();
        current = exercise;
        events.length = 0; log.replaceChildren();
        metrics = { reps: 0, holdSeconds: 0, confidence: 0, coverage: 0 };
        note.value = store[exercise?.id ?? '']?.note ?? '';
        verdictStatus.textContent = '';
        paintStats();
        if (!exercise) { closeGuide(); host.replaceChildren(h('p', { class: 'coach-lab-empty' }, 'Escolha um movimento para ligar a câmera.')); detectorInfo.replaceChildren(); return; }
        detectorInfo.replaceChildren(h('span', null, 'detector ' + exercise.detector), h('span', null, exercise.tipo === 'tempo' ? 'por tempo' : 'por repetições'),
            h('span', null, 'câmera ' + (exercise.camera === 'lateral' ? 'lateral' : 'frontal')));
        const mine = ++token;
        const overlay = expected(exercise);
        host.replaceChildren(h('p', { class: 'coach-lab-empty', role: 'status' }, 'Carregando detector local…'), ...(overlay ? [overlay] : []));
        try {
            const { liveCamera } = await import('./live-camera.ts');
            if (mine !== token) return;
            camera = liveCamera(exercise, () => true, m => { if (mine !== token) return; metrics = m; paintStats(); }, 'contain', event => {
                if (mine !== token) return;
                if (event.kind === 'rep') logEvent(`repetição ${event.count} (amplitude ${pct(event.amplitude)})`);
                else if (event.kind === 'hold') logEvent(`sustentação ${event.seconds} s`);
                else if (event.kind === 'ready') logEvent('câmera pronta');
                else if (event.kind === 'failed') logEvent('câmera não abriu');
                else if (event.kind === 'framed') logEvent('corpo enquadrado');
                else if (event.kind === 'unframed') logEvent('enquadramento perdido');
                else if (event.kind === 'status') logEvent(event.text);
                // 'issue' e 'shallow' são para a voz do personal; o status em texto já cobre o laboratório.
            });
            camera.setOverlay({ ...labOverlay, frozen: false });
            if (labOverlay.frozen) { labOverlay.frozen = false; overlayBar.querySelectorAll('button')[2]?.setAttribute('aria-pressed', 'false'); }
            host.replaceChildren(camera.el, ...(pip ? [pip] : []));
        } catch {
            if (mine === token) host.replaceChildren(h('p', { class: 'coach-lab-empty', role: 'status' }, 'Não foi possível iniciar a câmera.'), ...(pip ? [pip] : []));
        }
    }

    p.append(
        h('p', { class: 'body' }, 'Escolha um movimento, faça-o de frente para a câmera (ou de lado, quando indicado) e siga o boneco laranja desenhado sobre o seu corpo. As articulações que o detector lê ficam verdes dentro da faixa e laranja fora; congele o quadro para comparar com calma. Registre o resultado para cada movimento.'),
        h('div', { class: 'coach-lab-carousel' }, arrow(-1), track, arrow(1)),
        h('div', { class: 'coach-lab-head' }, position, detectorInfo),
        h('div', { class: 'coach-lab-grid' },
            host,
            h('div', { class: 'coach-lab-panel' }, overlayBar, big, liveBox, stats,
                h('button', { type: 'button', class: 'btn btn-secondary coach-btn', on: { click: () => { if (current) void open(current); } } }, coachIcon('skip', 18), ' Zerar contagem'),
                log)),
        h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Veredito deste movimento'), note,
            h('div', { class: 'coach-grid' },
                h('button', { type: 'button', class: 'btn btn-primary coach-btn', on: { click: () => record('ok') } }, 'Funcionou'),
                h('button', { type: 'button', class: 'btn btn-secondary coach-btn', on: { click: () => record('fail') } }, 'Falhou')),
            verdictStatus),
        summary,
        h('a', { class: 'coach-text-link', href: '#/coach/exercicios', on: { click: (event: Event) => { event.preventDefault(); navigate('/coach/exercicios'); } } }, 'Voltar aos exercícios'));
    paintStats(); paintCards(); paintSummary();
    return () => { closeCamera(); closeGuide(); };
}
