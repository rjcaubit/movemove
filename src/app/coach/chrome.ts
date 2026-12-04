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
    camera: 'M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z M12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
    cameraOff: 'M3 3l18 18 M9.5 6l1-2h3L15 6h3a2 2 0 0 1 2 2v8 M6 6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h11 M9.6 9.6a3.5 3.5 0 0 0 4.8 4.8',
    swap: 'M4 7h13l-3-3 M20 17H7l3 3 M4 7l3 3 M20 17l-3-3',
    close: 'M6 6l12 12M18 6L6 18',
    play: 'M8 5.5v13l10-6.5z',
    pause: 'M8 5v14M16 5v14',
    check: 'm5 12.5 4.5 4.5L19 7.5',
    skip: 'M6 5v14l9-7z M18 5v14',
    voice: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M6 11a6 6 0 0 0 12 0 M12 17v4',
    layout: 'M4 5h16v14H4z M4 12h16 M12 12v7',
    expand: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5',
    compress: 'M9 4v5H4 M15 4v5h5 M9 20v-5H4 M15 20v-5h5',
    auto: 'M13 2 4 14h7l-1 8 9-12h-7z',
    lab: 'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3 M8 15h8',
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
    const session = /^\/coach\/(treino|livre|lab)(\/|$)/.test(path);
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
