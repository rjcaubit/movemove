import { anatomicalAssets } from './avatar-assets.ts';
import { h } from '../ui/dom.ts';
import { createFigure } from '../ui/figure.ts';
import { COACH_ANIMATIONS, type CoachExercise as Exercise } from './catalog.ts';

function movementGuide(exercise: Exercise, size: number, compact: boolean) {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const figure = createFigure(exercise.poseKeyframes, {
        size, stroke: compact ? 4 : 6, color: '#176858',
        animate: compact && !reducedMotion,
        animations: COACH_ANIMATIONS,
    });
    figure.el.setAttribute('aria-label', 'Demonstração 2D de ' + exercise.nome);
    if (compact) return { el: h('div', { class: 'coach-guide-compact' }, figure.el), destroy: figure.destroy };

    const duration = 5000;
    let position = 0;
    let previous = 0;
    let frame = 0;

    const seek = h('input', { type: 'range', min: 0, max: duration, step: 20, value: 0, 'aria-label': 'Posição na demonstração',
        on: { input: () => { pause(); position = seek.valueAsNumber; figure.seek(position); } },
    });
    const speed = h('select', { 'aria-label': 'Velocidade da demonstração' },
        h('option', { value: 1 }, '1×'),
        h('option', { value: 0.5 }, '0,5×'),
        h('option', { value: 0.25 }, '0,25×'),
    );
    const playback = h('button', { type: 'button', class: 'btn btn-secondary coach-btn',
        on: { click: () => { if (frame) pause(); else play(); } },
    }, 'Reproduzir');
    const restart = h('button', { type: 'button', class: 'btn btn-secondary coach-btn',
        on: { click: () => { update(0); play(); } },
    }, 'Reiniciar');

    function update(time: number) {
        position = time;
        seek.value = String(time);
        figure.seek(time);
    }
    function pause() {
        cancelAnimationFrame(frame);
        frame = 0;
        playback.textContent = 'Reproduzir';
    }
    function tick(now: number) {
        if (previous && !document.hidden) update(Math.min(duration, position + Math.min(64, now - previous) * Number(speed.value)));
        previous = now;
        if (position < duration) frame = requestAnimationFrame(tick);
        else pause();
    }
    function play() {
        if (frame) return;
        if (position >= duration) update(0);
        previous = 0;
        playback.textContent = 'Pausar demonstração';
        frame = requestAnimationFrame(tick);
    }

    const el = h('div', { class: 'coach-avatar coach-guide' },
        h('div', { class: 'coach-guide-stage' }, figure.el),
        h('div', { class: 'coach-avatar-controls' }, playback, restart, speed),
        seek,
    );
    update(0);
    if (!reducedMotion) play();
    return { el, destroy: () => { pause(); figure.destroy(); } };
}

export function avatar(ex: Exercise, size = 280, compact = false): { el: HTMLElement; destroy: () => void } {
    const asset = anatomicalAssets[ex.id];
    if (!asset || compact) return movementGuide(ex, size, compact);
    const abort = new AbortController();
    const container = h('div', null, h('p', { role: 'status' }, 'Carregando demonstração…'));
    let current: { el: HTMLElement; destroy: () => void } | undefined;
    function fallback() {
        if (abort.signal.aborted) return;
        current?.destroy();
        current = movementGuide(ex, size, compact);
        container.replaceChildren(current.el);
    }
    void import('./anatomical-avatar.ts').then(async ({ createAnatomicalAvatar }) => {
        if (abort.signal.aborted) return;
        const loaded = await createAnatomicalAvatar(asset, ex.nome, size, abort.signal, fallback);
        if (abort.signal.aborted) { loaded.destroy(); return; }
        current = loaded;
        container.replaceChildren(loaded.el);
    }).catch(fallback);
    return { el: container, destroy: () => { abort.abort(); current?.destroy(); } };
}
