import { h, s, icon } from '../ui/dom.ts';

const paths = {
    home: 'm3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 21v-7h6v7',
    plan: 'M6 3v4m12-4v4M3 9h18 M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M7 13h2m3 0h2m3 0h1M7 17h2m3 0h2',
    routines: 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-7 2v4',
    library: 'M4 9v6m4-9v12m8-12v12m4-9v6M8 12h8',
    progress: 'M4 20h16M7 16v-4m5 4V8m5 8V4',
    settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    search: 'M16 16l5 5 M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
    clock: 'M12 7v5l4 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
    mark: 'm3 14 5-7 4 6 5-8 4 5',
    filter: 'M4 7h16M7 12h10m-7 5h4',
} as const;

export type CoachIcon = keyof typeof paths;

export function coachIcon(name: CoachIcon, size = 20): SVGSVGElement {
    return s('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, s('path', { d: paths[name] }));
}

const sections = [
    { label: 'Hoje', path: '/coach', glyph: 'home', match: /^\/coach\/?$/ },
    { label: 'Meu plano', path: '/coach/plano', glyph: 'plan', match: /^\/coach\/(plano|perfil|dia)(\/|$)/ },
    { label: 'Rotinas', path: '/coach/rotinas', glyph: 'routines', match: /^\/coach\/rotinas?(\/|$)/ },
    { label: 'Exercícios', path: '/coach/exercicios', glyph: 'library', match: /^\/coach\/exercicios?(\/|$)/ },
    { label: 'Evolução', path: '/coach/evolucao', glyph: 'progress', match: /^\/coach\/evolucao\/?$/ },
] as const;

function brand(): HTMLElement {
    return h('a', { class: 'coach-brand', href: '#/coach', 'aria-label': 'MoveMove Coach, início' },
        h('span', { class: 'coach-brand-mark' }, coachIcon('mark')), h('span', null, 'MoveMove', h('small', null, 'Coach')));
}

export function coachShell(path: string, main: HTMLElement): HTMLElement {
    const session = /^\/coach\/(treino|livre)(\/|$)/.test(path);
    main.classList.add('coach-main');
    if (session) return h('div', { class: 'coach-shell coach-shell-session' }, main);
    const nav = h('nav', { class: 'coach-navigation', 'aria-label': 'Navegação do Coach' },
        ...sections.map(section => {
            const active = section.match.test(path);
            return h('a', { href: '#' + section.path, class: 'coach-nav-link', 'aria-current': active ? 'page' : undefined },
                coachIcon(section.glyph), h('span', null, section.label));
        }));
    const settings = h('a', { class: 'coach-nav-link', href: '#/coach/dados', 'aria-current': path === '/coach/dados' ? 'page' : undefined },
        coachIcon('settings'), h('span', null, 'Configurações'));
    const mobileTop = h('header', { class: 'coach-mobile-top' }, brand(),
        h('a', { class: 'coach-utility', href: '#/coach/dados', 'aria-label': 'Configurações' }, coachIcon('settings')));
    return h('div', { class: 'coach-shell' },
        h('aside', { class: 'coach-rail' }, brand(), h('div', { class: 'coach-rail-links' }, settings)),
        mobileTop, nav, main);
}

export function coachHeading(title: string, back?: string): HTMLElement {
    return h('header', { class: 'coach-heading' },
        back ? h('a', { class: 'coach-back', href: '#' + back, 'aria-label': 'Voltar' }, icon.back()) : null,
        h('h1', { class: 'coach-page-title' }, title));
}
