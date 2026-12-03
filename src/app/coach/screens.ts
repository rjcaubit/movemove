import { coachHeading, coachIcon } from './chrome.ts';
import { createFigure } from '../ui/figure.ts';
import { offlineSettings } from './offline-settings.ts';
import { h, clear } from '../ui/dom.ts';
import { navigate } from '../router.ts';
import { GROUP_LABEL } from '../services/catalog.ts';
import { CATALOG, COACH_ANIMATIONS, getExercise, isReferenceExercise, EQUIP_LABEL, cameraReady, type CoachEquipment as Equipment } from './catalog.ts';
import { LIBRARY_LEVELS, LIBRARY_CATEGORIES, type LibraryCategory } from './library-exercises.ts';
import type { LiveMetrics } from './live-camera.ts';
import { avatar } from './avatar.ts';
import { relations, breathing, availablePresets, progressionLinks } from './school.ts';
import { dayKey, fmtClock } from '../services/format.ts';
import { addHistory, listHistory, clearCoachHistory } from '../services/history.ts';
import { GOALS, LEVELS, DEFAULT_PROFILE, generatePlan, duration, localDate, reschedule, advice, isLowImpact, validRoutine, validPlan, eligible, type Profile, type Routine, type Day, type Result } from './model.ts';
import { loadCoach, saveCoach, finishCoach, exportCoach, importCoach, activatePlan, applyProposals } from './store.ts';
const button = (label: string, fn: () => void, primary = false) => h('button', { class: `btn ${primary ? 'btn-primary' : 'btn-secondary'} coach-btn`, on: { click: fn } }, label);
const text = (s: string) => h('p', { class: 'body' }, s);
const label = (s: string, el: HTMLElement) => h('label', { class: 'coach-field' }, h('span', { class: 'label' }, s), el);
const option = (value: string, name: string) => h('option', { value }, name);
const select = (items: Record<string, string>, value: string, change: (v: string) => void) => { const el = h('select', { class: 'coach-input', on: { change: () => change(el.value) } }, ...Object.entries(items).map(([k, v]) => option(k, v))); el.value = value; return el; };
const check = (name: string, on: boolean, change: (v: boolean) => void) => { const el = h('input', { type: 'checkbox', checked: on, on: { change: () => change(el.checked) } }); return h('label', { class: 'coach-check' }, el, name); };
const number = (v: number, min: number, max: number, change: (v: number) => void) => { const el = h('input', { class: 'coach-input', type: 'number', min, max, value: v, on: { change: () => change(el.valueAsNumber) } }); return el; };
const searchable = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR');
const dateLabel = (d: string) => localDate(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', weekday: 'short' });
function page(root: HTMLElement, title: string, back?: string): HTMLElement { const p = h('div', { class: 'page coach-page' }, coachHeading(title, back)); root.append(p); return p; }
function download(name: string, value: string, type = 'application/json'): void { const url = URL.createObjectURL(new Blob([value], { type })); const a = h('a', { href: url, download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
export function coachHome(root: HTMLElement): void {
    const { plan, paused, proposals } = loadCoach();
    const p = page(root, 'Hoje');
    p.classList.add('coach-dashboard');
    const today = dayKey(Date.now());
    const current = plan?.days.find(day => day.date === today);
    const next = plan?.days.find(day => day.date > today && day.status === 'planned');
    const done = plan?.days.filter(day => day.status === 'completed').length ?? 0;
    const total = plan?.days.filter(day => day.routine).length ?? 0;
    const date = localDate(today).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    p.firstElementChild?.append(h('time', { dateTime: today, class: 'coach-heading-date' }, date));
    const goToday = current?.status === 'planned' && !paused ? () => navigate('/coach/dia/' + current.id) : null;
    const hero = h('section', { class: 'coach-hero' },
        h('div', { class: 'coach-hero-content' },
            h('h2', null, plan ? GOALS[plan.profile.goal] : 'Treine no seu ritmo.'),
            text(plan ? 'Seu ciclo de 30 dias' : 'Monte um plano de 30 dias para o seu objetivo, nível e tempo disponível.'),
            h('div', { class: 'coach-hero-actions' },
                plan ? button(goToday ? 'Abrir treino de hoje' : 'Meu calendário', goToday ?? (() => navigate('/coach/plano')), true)
                    : button('Criar meu plano', () => navigate('/coach/perfil'), true),
                h('a', { class: 'coach-hero-link', href: '#/coach/rotinas' }, 'Ver rotinas'))));

    const todayTitle = paused ? 'Plano pausado'
        : current?.status === 'rest' ? 'Dia de recuperação'
        : current?.status === 'completed' ? 'Treino concluído'
        : current?.status === 'partial' ? 'Treino registrado'
        : current?.routine?.title ?? 'Nenhum treino agendado';
    const session = h('section', { class: 'card coach-dashboard-panel' },
        h('div', { class: 'coach-panel-heading' }, h('span', { class: 'coach-tile-icon is-mint' }, coachIcon('plan')), h('h2', null, 'Sua próxima sessão')),
        h('strong', { class: 'coach-panel-value' }, todayTitle),
        current?.routine && current.status === 'planned'
            ? h('span', { class: 'coach-session-meta' }, coachIcon('clock', 16), Math.ceil(duration(current.routine) / 60) + ' min · ' + current.routine.sets.length + ' blocos')
            : text(next?.routine ? dateLabel(next.date) + ' · ' + next.routine.title : 'Seu calendário aparece aqui depois que você ativar um plano.'),
        next ? h('a', { class: 'coach-text-link', href: '#/coach/dia/' + next.id }, 'Ver próxima sessão')
            : h('a', { class: 'coach-text-link', href: '#/coach/rotinas' }, 'Explorar rotinas'));
    const progress = h('section', { class: 'card coach-dashboard-panel' },
        h('div', { class: 'coach-panel-heading' }, h('span', { class: 'coach-tile-icon is-peach' }, coachIcon('progress')), h('h2', null, 'Seu progresso')),
        plan ? h('div', { class: 'coach-progress-value' }, h('strong', null, done), h('span', null, ' / ' + total + ' sessões concluídas'))
            : h('strong', { class: 'coach-panel-value' }, 'Nenhuma sessão registrada'),
        plan ? h('progress', { max: total || 1, value: done, 'aria-label': 'Sessões concluídas no ciclo' })
            : text('O progresso aparece conforme você registra seus treinos.'),
        h('a', { class: 'coach-text-link', href: '#/coach/evolucao' }, 'Ver evolução'));
    const shortcuts = [
        { label: 'Exercícios', caption: CATALOG.length + ' movimentos para consultar e praticar', path: '/coach/exercicios', glyph: 'library', color: 'is-mint' },
        { label: 'Rotinas', caption: 'Escolha um modelo ou monte seu treino', path: '/coach/rotinas', glyph: 'routines', color: 'is-lilac' },
        { label: 'Meu plano', caption: 'Agenda e sessões do ciclo', path: '/coach/plano', glyph: 'plan', color: 'is-peach' },
    ] as const;
    p.append(hero, h('div', { class: 'coach-dashboard-columns' }, session, progress),
        h('section', { class: 'coach-discover' }, h('h2', { class: 'h2' }, 'Explore o Coach'),
            h('div', { class: 'coach-shortcuts' }, ...shortcuts.map(item =>
                h('a', { class: 'card coach-shortcut', href: '#' + item.path },
                    h('span', { class: 'coach-tile-icon ' + item.color }, coachIcon(item.glyph)),
                    h('div', null, h('strong', null, item.label), h('small', null, item.caption)))))),
        readCheckpoint(freeCheckpoint)?.free ? button('Retomar sessão avulsa', () => navigate('/coach/livre')) : document.createDocumentFragment(),
        proposals?.length ? h('section', { class: 'card coach-stack' }, h('strong', null, 'Ajuste sugerido'), text(proposals[0].reason),
            button('Revisar ajustes', () => navigate('/coach/plano'))) : document.createDocumentFragment());
}
export function profileScreen(root: HTMLElement): void {
    const p = page(root, 'Seu plano de 30 dias', '/coach');
    p.classList.add('coach-form-page');
    const state = loadCoach();
    const profile: Profile = structuredClone(state.plan?.profile ?? { ...DEFAULT_PROFILE, start: dayKey(Date.now()) });
    if(profile.start<dayKey(Date.now()))profile.start=dayKey(Date.now());
    const status = h('div', { role: 'status', class: 'body' });
    const adult = h('input', { type: 'checkbox' });
    const start = h('input', { class: 'coach-input', type: 'date', value: profile.start, on: { change: () => profile.start = start.value } });
    const excluded = h('details', null, h('summary', null, 'Exercícios que quero evitar'), ...CATALOG.filter(e => !isReferenceExercise(e.id)).map(e => check(e.nome, profile.excluded.includes(e.id), v => { profile.excluded = profile.excluded.filter(id => id !== e.id); if (v)
        profile.excluded.push(e.id); })));
    p.append(text('Plano experimental para adultos. Escolha os dias disponíveis. O motor usa uma distribuição conservadora, alternando esforço e recuperação; nem todos os dias disponíveis terão treino.'), label('Objetivo', select(GOALS, profile.goal, v => profile.goal = v as Profile['goal'])), label('Objetivo secundário', select({none:'Nenhum',...GOALS},profile.secondaryGoals?.[0]??'none',v=>profile.secondaryGoals=v==='none'?[]:[v as Profile['goal']])), label('Divisão de treino',select({auto:'Automática',full:'Corpo inteiro','upper-lower':'Superior / inferior'},profile.split??'auto',v=>profile.split=v as Profile['split'])), label('Nível', select(LEVELS, profile.level, v => profile.level = v as Profile['level'])), label('Minutos por sessão', number(profile.minutes, 5, 60, v => profile.minutes = v)), label('Data de início', start), h('div', { class: 'card coach-stack' }, h('div', { class: 'label' }, 'Dias disponíveis'), h('div', { class: 'coach-days' }, ...['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d, i) => check(d, profile.weekdays.includes(i), v => { profile.weekdays = profile.weekdays.filter(n => n !== i); if (v)
        profile.weekdays.push(i); })))), h('div', { class: 'card coach-stack' }, h('div', { class: 'label' }, 'Equipamentos'), ...(['tapete','cadeira','parede','barra','elastico','paralelas','argolas'] as Equipment[]).map(e => check(EQUIP_LABEL[e], profile.equipment.includes(e), v => { profile.equipment = profile.equipment.filter(x => x !== e); if (v)
        profile.equipment.push(e); })), check('Baixo impacto, sem saltos', profile.lowImpact, v => profile.lowImpact = v)), excluded,h('details',null,h('summary',null,'Nível individual (opcional)'),...CATALOG.filter(e=>!e.practiceOnly).map(e=>label(e.nome,select({auto:'Usar nível geral',...LEVELS},profile.movementLevels?.[e.id]??'auto',v=>{profile.movementLevels??={};if(v==='auto')delete profile.movementLevels[e.id];else profile.movementLevels[e.id]=v as Profile['level'];})))), h('label', { class: 'coach-check' }, adult, 'Tenho 18 anos ou mais e não tenho restrição que exija avaliação antes de treinar.'), text('Se tiver dor, lesão ou condição que limite exercícios, procure orientação profissional antes de gerar o plano.'), status, button('Gerar e revisar plano', () => { try {
        if (!adult.checked)
            throw new Error('Confirme a condição para gerar o plano.');
        if (profile.start < dayKey(Date.now()))
            throw new Error('Selecione hoje ou uma data futura.');
        const draft = generatePlan(profile);
        clear(p);
        p.append(coachHeading('Revise seu plano', '/coach/perfil'), text(`${GOALS[profile.goal]} · ${LEVELS[profile.level]} · até ${profile.minutes} min`), text(`${draft.days.filter(d => d.routine).length} sessões e dias de recuperação.`), ...draft.days.filter(d => d.routine).map(d => h('div', { class: 'card coach-stack' }, h('strong', null, dateLabel(d.date)), text(`${d.routine?.title} · ${Math.ceil(duration(d.routine!) / 60)} min · ${d.routine?.sets.length} blocos`))), button('Ativar plano', () => { if (state.plan && !confirm('Arquivar o ciclo atual e iniciar outro?'))
            return; activatePlan({ ...draft, id: crypto.randomUUID() }); navigate('/coach/plano'); }, true));
    }
    catch (e) {
        status.textContent = (e as Error).message;
    } }, true));
}
export function planScreen(root: HTMLElement): void {
    const data = loadCoach(); const { plan }=data;
    const p = page(root, 'Meu plano');
    p.classList.add('coach-plan-page');
    if (!plan) {
        p.append(button('Criar plano', () => navigate('/coach/perfil'), true));
        return;
    }
    const today = dayKey(Date.now());
    p.append(text(`${GOALS[plan.profile.goal]} · ${LEVELS[plan.profile.level]} · 30 dias`), h('div', { class: 'coach-calendar' }, ...['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(label => h('span', { class: 'coach-weekday' }, label)), ...plan.days.map((d, i) => h('button', { class: `coach-day ${d.status === 'rest' ? 'recovery' : d.status} ${d.date === today ? 'today' : ''}`, style: i === 0 ? 'grid-column-start:' + (localDate(d.date).getDay() + 1) : undefined, 'aria-label': `${dateLabel(d.date)} ${d.status === 'rest' ? 'descanso' : d.status === 'completed' ? 'concluído' : d.status === 'partial' ? 'parcial' : 'treino'}`, on: { click: () => navigate(`/coach/dia/${d.id}`) } }, h('strong', null, localDate(d.date).getDate()), h('span', null, d.status === 'rest' ? '—' : d.status === 'completed' ? '✓' : d.status === 'partial' ? '◐' : '●')))), text('● Treino · ✓ Concluído · ◐ Parcial · — Descanso'), button('Criar novo ciclo', () => navigate('/coach/perfil')), button(data.paused?'Retomar plano':'Pausar plano',()=>{if(data.paused&&plan.days.some(d=>d.result?.pain)){alert('Há relato de dor neste ciclo. Procure orientação antes de iniciar um novo plano.');return;}saveCoach({...data,paused:!data.paused});navigate('/coach/plano');}), ...((data.proposals??[]).length?[h('div',{class:'card coach-stack'},h('strong',null,'Proposta de adaptação'),...data.proposals!.map(x=>text(`${dateLabel(plan.days.find(d=>d.id===x.dayId)?.date??plan.profile.start)}: ${x.reason} · ${Math.ceil(duration(x.routine)/60)} min`)),button('Aplicar ajustes',()=>{if(applyProposals())navigate('/coach/plano');else alert('Não foi possível aplicar com segurança.');},true),button('Recusar ajustes',()=>{saveCoach({...data,proposals:[]});navigate('/coach/plano');}))]:[]));
}
function routineRows(routine: Routine, result?: Result, names?: Record<string, string>): HTMLElement {
    return h('ol', { class: 'coach-day-exercises', 'aria-label': 'Sequência de exercícios' },
        ...routine.sets.map((set, index) => {
            const exercise = getExercise(set.exerciseId);
            const figure = exercise ? exerciseStill(exercise, 76) : null;
            const registered = result?.blocks?.[index];
            const details = [set.seconds + ' s', set.reps ? set.reps + ' reps' : null].filter(Boolean);
            const name = names?.[set.exerciseId] ?? exercise?.nome ?? set.exerciseId;
            return h('li', { class: 'card coach-day-exercise' },
                h('div', { class: 'coach-day-exercise-image' }, figure ?? coachIcon('library')),
                h('div', { class: 'coach-day-exercise-copy' },
                    h('span', { class: 'coach-day-exercise-order' }, 'Bloco ' + (index + 1)),
                    exercise ? h('a', { href: '#/coach/exercicio/' + exercise.id }, name) : h('strong', null, name),
                    h('div', { class: 'coach-day-exercise-meta' }, details.join(' · '),
                        index < routine.sets.length - 1 ? h('span', null, routine.rest + ' s de descanso') : null)),
                registered ? h('span', { class: 'coach-day-result' }, registered.completed ? 'Feito' : 'Pulado') : null);
        }));
}

export function dayScreen(root: HTMLElement, params: Record<string, string>): void {
    const data = loadCoach();
    const day = data.plan?.days.find(item => item.id === params.id);
    const routine = day?.routine;
    const p = page(root, routine?.title ?? (day ? 'Dia de recuperação' : 'Sessão'), '/coach/plano');
    p.classList.add('coach-day-page');
    if (!day || !routine) {
        p.append(h('section', { class: 'card coach-stack' }, text(day ? dateLabel(day.date) : 'Sessão não encontrada.'),
            h('a', { class: 'coach-text-link', href: '#/coach/plano' }, 'Voltar ao calendário')));
        return;
    }

    const today = dayKey(Date.now());
    const paused = data.paused || data.plan?.days.some(item => item.result?.pain);
    const upcoming = day.date > today;
    const canStart = day.status === 'planned' && !paused && !upcoming;
    const cameraAvailable = routine.sets.every(set => cameraReady(set.exerciseId));
    const stateLabel = day.status === 'completed' ? 'Concluído' : day.status === 'partial' ? 'Parcial' : paused ? 'Pausado' : upcoming ? 'Agendado' : 'Disponível';
    const hero = h('section', { class: 'coach-day-overview' },
        h('time', { dateTime: day.date }, dateLabel(day.date)),
        h('div', { class: 'coach-day-overview-metrics' },
            h('div', null, coachIcon('clock'), h('strong', null, Math.ceil(duration(routine) / 60) + ' min')),
            h('div', null, coachIcon('library'), h('strong', null, routine.sets.length + ' blocos')),
            h('span', { class: 'coach-day-state' }, stateLabel)));
    p.append(hero);

    if (canStart) {
        root.closest('.coach-shell')?.classList.add('coach-shell-day-action');
        let useCamera = false;
        const cameraToggle = check('Com câmera', false, value => { useCamera = value; });
        cameraToggle.classList.add('coach-day-camera-toggle');
        const begin = button('Iniciar treino', () => {
            startWithCamera = useCamera;
            navigate('/coach/treino/' + day.id);
        }, true);
        if (!cameraAvailable) {
            const input = cameraToggle.querySelector('input');
            if (input) input.disabled = true;
            cameraToggle.title = 'A câmera ainda não está disponível para todos os exercícios deste treino.';
        }
        const calendar = h('a', { class: 'coach-day-dock-back', href: '#/coach/plano' }, coachIcon('plan'), 'Meu plano');
        p.append(h('div', { class: 'coach-day-dock' }, calendar, cameraToggle, begin));
    } else if (paused && !day.result) {
        p.append(h('div', { class: 'card' }, text('Este plano está pausado.')));
    }
    if (day.result) {
        const result = day.result;
        const methods = { camera: 'Câmera', mixed: 'Misto', manual: 'Manual' };
        p.append(h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Resultado'),
            text(result.completed + '/' + result.total + ' blocos · ' + methods[result.source]), text(advice(result)),
            result.source === 'camera' ? text(result.effort ? 'Esforço registrado na avaliação pós-treino.' : 'Esforço ainda não registrado.') : null));
    }
    const sequence = h('section', { class: 'coach-day-sequence' }, h('h2', { class: 'h2' }, 'Exercícios da sessão'),
        routineRows(routine, day.result, day.exerciseNames));
    p.append(sequence);

    if (day.status !== 'planned' || paused || !data.plan) return;
    const plan = data.plan;
    const options = h('details', { class: 'coach-day-options' }, h('summary', null, 'Opções da sessão'));
    const optionsBody = h('div', { class: 'coach-stack' });
    if (canStart) {
        optionsBody.append(text(cameraAvailable
            ? 'Ative “Com câmera” na barra inferior para abrir a avaliação por câmera.'
            : 'A avaliação por câmera ainda não está disponível para todos os exercícios desta sessão.'));
    }

    const allowed = new Set(eligible(plan.profile, true).map(exercise => exercise.id));
    const compatible = data.routines.filter(item => duration(item) <= plan.profile.minutes * 60 &&
        item.sets.every(set => allowed.has(set.exerciseId)));
    if (compatible.length) {
        const picker = select(Object.fromEntries(compatible.map(item => [item.id, item.title])), compatible[0].id, () => {});
        optionsBody.append(label('Substituir por rotina compatível', picker), button('Aplicar rotina neste dia', () => {
            const replacement = compatible.find(item => item.id === picker.value);
            if (!replacement) return;
            day.routine = structuredClone(replacement);
            if (!validPlan(plan)) { day.routine = routine; alert('Rotina incompatível.'); return; }
            void saveCoach(data);
            navigate('/coach/dia/' + day.id);
        }));
    }

    const date = h('input', { class: 'coach-input', type: 'date', min: today, value: today });
    const message = h('div', { role: 'status', class: 'body' });
    optionsBody.append(label('Reagendar para', date), button('Reagendar', () => {
        if (reschedule(plan, day.id, date.value)) {
            void saveCoach(data);
            navigate('/coach/plano');
        } else {
            message.textContent = 'Escolha um dia de descanso disponível, sem treino adjacente, dentro deste ciclo.';
        }
    }), message);
    options.append(optionsBody);
    p.insertBefore(options, sequence);
}
const thumbnailFrames: Readonly<Partial<Record<string, number>>> = {
    crossKick: 700, lungeArmsUp: 800, lunge: 1050, twistKneePull: 600, elbowToKneeSide: 600,
    squat: 1000, sumoSquat: 1100, lateralLunge: 700, coachDeadBug: 1000,
    pushup: 1000, inclinePushup: 1000, coachWallPush: 1200, coachPull: 1500,
    dip: 1000, calfRaise: 750,
    'supino-halteres': 1500, 'terra-romeno': 1700, 'elevacao-frontal': 1400, 'agachamento-frontal-halteres': 1600,
    'agachamento-parcial': 1100, 'prancha-alta': 1250, 'hollow-hold': 1250, 'ponte-gluteo-parcial': 1250,
    'cachorro-olhando-para-baixo': 1600, 'coice-gluteo': 1050,
};

function exerciseStill(exercise: typeof CATALOG[number], size: number): SVGSVGElement {
    const figure = createFigure(exercise.poseKeyframes, { size, stroke: 3, color: '#20564b', animate: false, animations: COACH_ANIMATIONS });
    figure.el.setAttribute('aria-hidden', 'true');
    figure.seek(thumbnailFrames[exercise.poseKeyframes] ?? 450);
    return figure.el;
}

export function libraryScreen(root: HTMLElement): void {
    const p = page(root, 'Exercícios');
    const list = h('div', { class: 'coach-library-grid' });
    const count = h('p', { class: 'coach-result-count', role: 'status' });
    const input = h('input', { class: 'coach-input', type: 'search', placeholder: 'Pesquisar exercício', 'aria-label': 'Pesquisar exercício', on: { input: () => render() } });
    const group = select({ all: 'Todos os grupos', ...GROUP_LABEL }, 'all', () => render());
    const equip = select({ all: 'Todos os equipamentos', ...EQUIP_LABEL }, 'all', () => render());
    const level = select({ all: 'Todos os níveis', ...LIBRARY_LEVELS, avancado: 'Avançado e Expert' }, 'all', () => render());
    level.setAttribute('aria-label', 'Nível do exercício');
    group.setAttribute('aria-label', 'Grupo muscular');
    equip.setAttribute('aria-label', 'Equipamento');
    const low = h('input', { type: 'checkbox', on: { change: () => render() } });
    const fav = h('input', { type: 'checkbox', on: { change: () => render() } });
    const cam = h('input', { type: 'checkbox', on: { change: () => render() } });
    const categories = { all: 'Todos os tipos', ...LIBRARY_CATEGORIES, aquecer: 'Aquecimento' };
    let category: keyof typeof categories = 'all';
    const choices = Object.entries(categories).map(([key, label]) => h('button', { type: 'button', class: 'coach-chip', value: key,
        'aria-pressed': String(key === category), on: { click: () => {
            category = key as keyof typeof categories;
            for (const choice of choices) choice.setAttribute('aria-pressed', String(choice.value === category));
            render();
        } } }, label));
    const illustrations = new Map<string, SVGSVGElement>();
    function thumbnail(e: typeof CATALOG[number]): SVGSVGElement {
        const existing = illustrations.get(e.id);
        if (existing) return existing;
        const image = exerciseStill(e, 112);
        illustrations.set(e.id, image);
        return image;
    }
    function render() {
        const search = searchable(input.value).trim();
        const favorites = new Set(fav.checked ? loadCoach().favorites : []);
        const filtered = CATALOG.filter(e => searchable(e.nome + ' ' + e.id.replaceAll('-', ' ')).includes(search) &&
            (level.value === 'all' || level.value === (e.nivel ?? 'iniciante') ||
                (level.value === 'avancado' && e.nivel === 'especialista')) &&
            (category === 'all' || e.categorias?.includes(category as LibraryCategory) ||
                (!isReferenceExercise(e.id) && e.objetivo.some(goal => (goal === 'alongar' ? 'mobilidade' : goal) === category))) &&
            (group.value === 'all' || e.grupo.some(g => g === group.value)) &&
            (!low.checked || isLowImpact(e.id)) && (!fav.checked || favorites.has(e.id)) &&
            (!cam.checked || cameraReady(e.id)) && (equip.value === 'all' || e.equipamento === equip.value ||
                (e.equipamento === 'halteres-banco' && ['halteres', 'banco'].includes(equip.value))));
        count.textContent = filtered.length + (filtered.length === 1 ? ' exercício' : ' exercícios');
        list.replaceChildren(...filtered.map(e => h('button', { class: 'card coach-exercise', on: { click: () => navigate('/coach/exercicio/' + e.id) } },
            h('span', { class: e.poseKeyframes ? 'coach-exercise-preview' : 'coach-exercise-preview is-guide', 'aria-hidden': 'true' },
                e.poseKeyframes ? thumbnail(e) : coachIcon('library')),
            h('span', { class: 'coach-exercise-copy' }, h('strong', null, e.nome),
                h('small', null, e.grupo.map(g => GROUP_LABEL[g]).join(' · ') + ' · ' + EQUIP_LABEL[e.equipamento]),
                h('small', null, [LIBRARY_LEVELS[e.nivel ?? 'iniciante'], ...(e.categorias ?? []).map(key => LIBRARY_CATEGORIES[key])].join(' · ')),
                h('small', { class: 'coach-method' }, cameraReady(e.id) ? 'Câmera opcional' : 'Manual')))));
        if (!filtered.length) list.append(h('p', { class: 'card coach-empty' }, 'Nenhum exercício corresponde aos filtros.'));
    }
    p.append(h('div', { class: 'coach-library-tools' },
        h('div', { class: 'coach-library-primary' }, h('div', { class: 'coach-search' }, coachIcon('search'), input), level),
        h('div', { class: 'coach-chip-list', role: 'group', 'aria-label': 'Categoria do exercício' }, ...choices),
        h('details', { class: 'coach-filters' }, h('summary', null, coachIcon('filter'), 'Mais filtros'),
            h('div', { class: 'coach-filter-fields' }, group, equip,
                h('label', { class: 'coach-check' }, low, 'Sem saltos'), h('label', { class: 'coach-check' }, fav, 'Favoritos'), h('label', { class: 'coach-check' }, cam, 'Com detector de câmera')))),
    count, list);
    render();
}
export function exerciseScreen(root: HTMLElement, params: Record<string, string>): () => void {
    const e = getExercise(params.id);
    const p = page(root, e?.nome ?? 'Exercício', '/coach/exercicios');
    if (!e) {
        p.append(text('Exercício não encontrado.'));
        return () => { };
    }
    const guide = e.poseKeyframes ? avatar(e, 320) : null;
    const hasCamera = cameraReady(e.id);
    const favoriteText = () => loadCoach().favorites?.includes(e.id) ? 'Remover favorito' : 'Favoritar';
    const favorite = button(favoriteText(), () => {
        const current = loadCoach();
        const ids = current.favorites ?? [];
        current.favorites = ids.includes(e.id) ? ids.filter(id => id !== e.id) : [...ids, e.id];
        void saveCoach(current);
        favorite.textContent = favoriteText();
    });
    function practice(camera: boolean) {
        const routine: Routine = { id: 'practice', title: e!.nome, rest: 30,
            sets: [{ exerciseId: e!.id, seconds: 20, ...(e!.tipo === 'reps' ? { reps: 5 } : {}) }] };
        startFreeWorkout(routine, 'practice', camera);
    }

    const tags = [LIBRARY_LEVELS[e.nivel ?? 'iniciante'], ...(e.categorias ?? []).map(key => LIBRARY_CATEGORIES[key]),
        EQUIP_LABEL[e.equipamento], ...e.grupo.map(group => GROUP_LABEL[group])];
    const information = h('section', { class: 'card coach-detail-content' },
        h('div', { class: 'coach-detail-tags' }, ...tags.map(label => h('span', { class: 'coach-detail-tag' }, label))),
        h('h2', { class: 'h2' }, 'Como executar'), text(e.instrucao), text(breathing(e)),
        h('div', { class: 'coach-detail-note' }, h('strong', null, 'Ajuste de execução'), text(e.dicas.raso)),
        h('div', { class: 'coach-detail-actions' },
            button('Praticar sem câmera', () => practice(false), true),
            hasCamera ? button('Praticar com câmera', () => practice(true)) : null, favorite,
            text(hasCamera ? 'Câmera ' + (e.camera === 'frente' ? 'frontal' : 'lateral') + '. A detecção é estimativa.' : 'Detecção ainda não disponível para este exercício.')));
    p.append(guide ? h('div', { class: 'coach-detail-grid' }, h('div', { class: 'card coach-figure' }, guide.el), information) : information);

    const links = progressionLinks(e.id);
    const familyGroups = relations(e.id).map(family => ({ title: family.name, items: family.exercises.filter(item => item.id !== e.id) }));
    const groups = [{ title: 'Preparação', items: links.preparation }, { title: 'Próximas variações', items: links.next }, ...familyGroups]
        .filter(group => group.items.length);
    if (groups.length) p.append(h('details', null, h('summary', null, 'Variações e progressões'),
        h('div', { class: 'coach-related' }, ...groups.map(group => h('section', { class: 'coach-stack' },
            h('h3', null, group.title), ...group.items.map(item => h('a', {
                class: 'coach-related-link', href: '#/coach/exercicio/' + item.id,
            }, item.nome, h('small', null, EQUIP_LABEL[item.equipamento]))))))));
    return () => guide?.destroy();
}
interface FreeWorkout { id: string; kind: 'practice' | 'routine'; routine: Routine }
const scheduledCheckpoint = 'mm2.coach.checkpoint';
const freeCheckpoint = 'mm2.coach.free-checkpoint';
let manualDraft: FreeWorkout | null = null;
function startFreeWorkout(routine: Routine, kind: FreeWorkout['kind'], camera = false): void {
    manualDraft = { id: crypto.randomUUID(), kind, routine: structuredClone(routine) };
    startWithCamera = camera;
    navigate('/coach/livre');
}
function readCheckpoint(key: string) {
    try { return JSON.parse(localStorage.getItem(key) ?? 'null'); }
    catch { return null; }
}
let startWithCamera=false;
export function routineScreen(root: HTMLElement): void {
    const p = page(root, 'Rotinas');
    const data = loadCoach();
    const meta = (routine: Routine) => routine.sets.length + ' blocos · ' + Math.ceil(duration(routine) / 60) + ' min';
    const presetCards = availablePresets().map(routine => h('article', { class: 'card coach-routine-card' },
        h('span', { class: 'coach-tile-icon is-lilac' }, coachIcon('routines')),
        h('h3', null, routine.title), text(meta(routine)), button('Copiar para minhas rotinas', () => {
            const current = loadCoach();
            void saveCoach({ ...current, routines: [...current.routines, { ...routine, id: crypto.randomUUID() }] });
            navigate('/coach/rotinas');
        })));
    const savedCards = data.routines.map(routine => h('article', { class: 'card coach-routine-card' },
        h('h3', null, routine.title), text(meta(routine)),
        button('Treinar', () => startFreeWorkout(routine, 'routine'), true),
        h('details', null, h('summary', null, 'Opções da rotina'),
            h('div', { class: 'coach-stack' }, button('Editar', () => navigate('/coach/rotina/' + routine.id)),
                button('Duplicar', () => {
                    const current = loadCoach();
                    void saveCoach({ ...current, routines: [...current.routines, { ...structuredClone(routine), id: crypto.randomUUID(), title: (routine.title + ' (cópia)').slice(0, 100) }] });
                    navigate('/coach/rotinas');
                }), button('Exportar rotina', () => download('rotina.json', JSON.stringify({ version: 1, routine }, null, 2))),
                button('Excluir', () => {
                    if (!confirm('Excluir esta rotina?')) return;
                    const current = loadCoach();
                    void saveCoach({ ...current, routines: current.routines.filter(item => item.id !== routine.id) });
                    navigate('/coach/rotinas');
                })))));
    p.firstElementChild?.append(button('Nova rotina', () => navigate('/coach/rotina/nova'), true));
    p.append(h('section', { class: 'coach-discover' }, h('h2', { class: 'h2' }, 'Minhas rotinas'),
        savedCards.length ? h('div', { class: 'coach-routines-grid' }, ...savedCards) :
            h('div', { class: 'card' }, text('Suas rotinas aparecem aqui quando você cria uma ou copia um modelo.'))),
        h('section', { class: 'coach-discover' }, h('h2', { class: 'h2' }, 'Grupos de treino para iniciantes'),
            text('Rotinas de força, core, cardio e mobilidade com demonstrações do MoveMove Coach.'),
            h('div', { class: 'coach-routines-grid' }, ...presetCards)));
}
export function editorScreen(root: HTMLElement, params: Record<string, string>): void {
    const p = page(root, 'Editar rotina', '/coach/rotinas');
    p.classList.add('coach-form-page');
    const data = loadCoach();
    const old = data.routines.find(r => r.id === params.id);
    const r: Routine = structuredClone(old ?? { id: crypto.randomUUID(), title: 'Minha rotina', rest: 40, sets: [] });
    const title = h('input', { class: 'coach-input', value: r.title, maxLength: 100, on: { input: () => r.title = title.value } });
    const picker = select(Object.fromEntries(CATALOG.map(e => [e.id, e.nome])), CATALOG[0].id, () => { });
    const body = h('div', { class: 'coach-stack' });
    const msg = h('div', { role: 'status', class: 'body' });
    function render() { clear(body); r.sets.forEach((s, i) => { const e = getExercise(s.exerciseId)!; body.append(h('div', { class: 'card coach-stack' }, h('strong', null, `${i + 1}. ${e.nome}`), label('Duração (segundos)', number(s.seconds, 5, 180, v => s.seconds = v)), e.tipo === 'reps' ? label('Meta de reps', number(s.reps ?? 5, 1, 100, v => s.reps = v)) : null, h('div', { class: 'coach-grid' }, button('↑', () => { if (i > 0) {
        [r.sets[i - 1], r.sets[i]] = [r.sets[i], r.sets[i - 1]];
        render();
    } }), button('↓', () => { if (i + 1 < r.sets.length) {
        [r.sets[i + 1], r.sets[i]] = [r.sets[i], r.sets[i + 1]];
        render();
    } }), button('Remover', () => { r.sets.splice(i, 1); render(); })))); }); }
    p.append(label('Nome', title), label('Descanso entre blocos (segundos)', number(r.rest, 10, 180, v => r.rest = v)), picker, button('Adicionar bloco', () => { if (r.sets.length >= 60)
        return; const e = getExercise(picker.value)!; r.sets.push({ exerciseId: e.id, seconds: 30, ...(e.tipo === 'reps' ? { reps: 8 } : {}) }); render(); }), body, msg, button('Salvar rotina', () => { if (!r.title.trim() || !validRoutine(r)) {
        msg.textContent = 'Confira nome, blocos, repetições e duração.';
        return;
    } saveCoach({ ...data, routines: [...data.routines.filter(x => x.id !== r.id), r] }); navigate('/coach/rotinas'); }, true));
    render();
}
export function manualScreen(root: HTMLElement, params: Record<string, string>): () => void {
    const data = loadCoach();
    const d: Day | undefined = data.plan?.days.find(x => x.id === params.id);
    const checkpointKey = params.id ? scheduledCheckpoint : freeCheckpoint;
    const checkpoint = readCheckpoint(checkpointKey);
    const savedDraft = checkpoint?.free as FreeWorkout | undefined;
    const free = params.id ? null : manualDraft ?? (savedDraft && typeof savedDraft.id === 'string' &&
        (savedDraft.kind === 'practice' || savedDraft.kind === 'routine') && validRoutine(savedDraft.routine) ? savedDraft : null);
    manualDraft = null;
    const r = d?.routine ?? free?.routine;
    const p = page(root, 'Treino guiado', d ? `/coach/dia/${d.id}` : '/coach/rotinas');
    if (!r || (d && (d.status !== 'planned' || d.date > dayKey(Date.now()) || (data.paused||data.plan?.days.some(x => x.result?.pain))))) {
        p.append(text('Sessão indisponível.'));
        return () => { };
    }
    p.classList.add('coach-workout-page');
    const body = h('div', { class: 'coach-workout-body' });
    p.append(body);
    let cameraEnabled=startWithCamera;startWithCamera=false;let cameraMetrics:LiveMetrics|null=null;let cameraCleanup:()=>void=()=>{};let cameraToken=0;let usedCamera=false;let blockCamera=false;let cameraRepBase=0;let priorCameraReps=0;let cameraMeasuredReps=0;
    function closeCamera(){cameraToken++;cameraCleanup();cameraCleanup=()=>{};}
    let index = 0, completed = 0, reps = 0, seconds = 0, remaining = r.sets[0].seconds, running = false, rest = false, pain = false, finished = false;
    const sessionKey = d ? JSON.stringify([data.plan?.id, d.id, r.rest, r.sets]) : free?.id;
    let blocks: NonNullable<Result['blocks']> = [];
    let inSummary = false;
    let pendingReps = 0;
    let pendingEffort: NonNullable<Result['effort']> = 'normal';
    function persist() {
        if (!sessionKey || finished) return;
        try {
            localStorage.setItem(checkpointKey, JSON.stringify({ sessionKey, free, index, completed, reps, seconds, remaining, rest, pain, blocks, usedCamera, inSummary, pendingReps, pendingEffort, blockCamera, cameraMetrics, cameraMeasuredReps }));
        } catch { /* Continue when storage is unavailable. */ }
    }
    if (sessionKey) try {
        const previousKey = d ? `${data.plan?.id}:${d.id}:${JSON.stringify(r.sets)}` : null;
        if (checkpoint && [sessionKey, previousKey].includes(checkpoint.sessionKey) &&
            Number.isInteger(checkpoint.index) && checkpoint.index >= 0 && checkpoint.index < r.sets.length &&
            Array.isArray(checkpoint.blocks) && checkpoint.blocks.length <= r.sets.length &&
            [checkpoint.completed, checkpoint.reps, checkpoint.seconds, checkpoint.remaining].every(value => Number.isFinite(value) && value >= 0) &&
            confirm('Retomar treino interrompido?')) {
            ({ index, completed, reps, seconds, remaining, rest, pain, blocks } = checkpoint);
            usedCamera = checkpoint.usedCamera === true || blocks.some(block => block.source === 'mixed' || block.source === 'camera');
            inSummary = checkpoint.inSummary === true;
            pendingReps = Number.isInteger(checkpoint.pendingReps) && checkpoint.pendingReps >= 0 && checkpoint.pendingReps <= 1000 ? checkpoint.pendingReps : 0;
            pendingEffort = checkpoint.pendingEffort === 'easy' || checkpoint.pendingEffort === 'hard' ? checkpoint.pendingEffort : 'normal';
            blockCamera = checkpoint.blockCamera === true;
            cameraMetrics = checkpoint.cameraMetrics ?? null;
            priorCameraReps = cameraMeasuredReps = Number.isInteger(checkpoint.cameraMeasuredReps) && checkpoint.cameraMeasuredReps >= 0 ? checkpoint.cameraMeasuredReps : 0;
            cameraEnabled = false;
        }
    } catch { /* Ignore unreadable checkpoints. */ }
    let tickAt = 0;
    let timer: number | undefined;
    let cleanup: () => void = () => { };
    let count = h('div');
    let actual = h('input');
    const voice = h('input', { type: 'checkbox', 'aria-label': 'Orientação por voz' });
    function speak(message: string): void {
        if (!voice.checked || !('speechSynthesis' in window)) return;
        const localVoice = speechSynthesis.getVoices().find(item => item.localService && /^pt(?:-|_|$)/i.test(item.lang));
        if (!localVoice) return;
        const utterance = new SpeechSynthesisUtterance(message);
        utterance.voice = localVoice;
        utterance.lang = localVoice.lang;
        speechSynthesis.cancel();
        speechSynthesis.speak(utterance);
    }
    const voiceControl = h('label', { class: 'coach-check coach-workout-voice' }, voice, 'Voz local');
    const stop = () => { running = false; if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
    } };
    function start() { if (running || remaining <= 0)
        return; running = true;speak(rest?'Descanse.':getExercise(r!.sets[index].exerciseId)?.nome??'Começar'); tickAt = performance.now(); timer = window.setInterval(() => { const now = performance.now(); if (now - tickAt >= 1000) {
        const step = Math.min(remaining, Math.floor((now - tickAt) / 1000));
        remaining -= step;
        tickAt += step * 1000;
        if (!rest)
            seconds += step;
        count.textContent = fmtClock(remaining * 1000);persist();
        if (remaining <= 0){stop();speak(rest?'Próximo exercício.':'Tempo concluído.');}
    } }, 150); }
    function advance(done: boolean) { stop(); if (!rest) {
        const s = r!.sets[index];
        let blockReps=0; if (done) {
            if (getExercise(s.exerciseId)?.tipo === 'reps') {
                const n = actual.valueAsNumber;
                if (!Number.isInteger(n) || n < 1 || n > 1000) {
                    actual.setCustomValidity('Informe ao menos uma repetição ou pule o bloco.');
                    actual.reportValidity();
                    return;
                }
                reps += n;blockReps=n;
            }
            completed++;
        }
        closeCamera();blocks.push({exerciseId:s.exerciseId,reps:blockReps,seconds:Math.max(0,s.seconds-remaining),completed:done,source:blockCamera?'mixed':'manual',...(cameraMetrics?{confidence:cameraMetrics.confidence,coverage:cameraMetrics.coverage,...(cameraMetrics.coverage>=.75&&cameraMetrics.amplitude!==undefined?{amplitude:cameraMetrics.amplitude}:{})}:{})});cameraMetrics=null;blockCamera=false;priorCameraReps=0;cameraMeasuredReps=0;pendingReps=0;
        if (index === r!.sets.length - 1) {
            summary();
            return;
        }
        rest = true;
        remaining = r!.rest;
    }
    else {
        rest = false;
        index++;
        remaining = r!.sets[index].seconds;
    } persist();render(); }
    function summary() {
        inSummary = true;
        stop();
        closeCamera();
        cleanup();
        persist();
        p.classList.remove('coach-workout-active');
        clear(body);
        root.scrollTop = 0;
        const effort = select({ normal: 'Na medida certa', easy: 'Fácil', hard: 'Difícil' }, pendingEffort, value => { pendingEffort = value as typeof pendingEffort; persist(); });
        const save = button('Salvar resultado', () => {
            if (finished) return;
            finished = true;
            const result: Result = {
                source: usedCamera ? 'mixed' : 'manual', completed, total: r!.sets.length, reps, seconds,
                effort: effort.value as Result['effort'], pain, at: Date.now(), blocks,
            };
            if (d && data.plan) finishCoach(data.plan.id, d.id, result);
            try { if (sessionKey) localStorage.removeItem(checkpointKey); } catch {}
            if (completed > 0 || seconds > 0 || pain) {
                addHistory({
                    id: d ? 'coach-' + d.id : free!.id, coachOrigin: free?.kind ?? 'cycle', kind: 'treino',
                    at: result.at, title: r!.title, durationMs: seconds * 1000, reps, amplitude: 0,
                    measurementSource: usedCamera ? 'mixed' : 'manual',
                    blocks: blocks.map(block => ({ exerciseId: block.exerciseId, reps: block.reps, holdMs: block.seconds * 1000, amplitude: 0, skipped: !block.completed })),
                });
            }
            body.replaceChildren(h('section', { class: 'card coach-stack' },
                h('h2', { class: 'h2' }, 'Resultado salvo'), text(advice(result)), button('Voltar ao Coach', () => navigate('/coach'), true)));
        }, true);
        body.append(h('section', { class: 'card coach-workout-summary' }, h('h2', { class: 'h2' }, 'Resumo do treino'),
            h('div', { class: 'coach-summary-metrics' },
                h('div', null, h('strong', null, completed + '/' + r!.sets.length), h('span', null, 'Blocos')),
                h('div', null, h('strong', null, reps + ' reps'), h('span', null, 'Repetições')),
                h('div', null, h('strong', null, fmtClock(seconds * 1000)), h('span', null, 'Tempo ativo'))),
            label('Esforço percebido', effort), check('Senti dor durante o treino', pain, value => { pain = value; persist(); }), save));
    }
    function workoutCamera(exercise: typeof CATALOG[number]): HTMLElement {
        if (!cameraReady(exercise.id)) return text('Sem detector para este movimento. Use o registro manual.');
        const host = h('div', { class: 'coach-stack' });
        const toggle = button(cameraEnabled ? 'Desligar câmera' : 'Ligar câmera', () => {
            cameraEnabled = !cameraEnabled;
            toggle.textContent = cameraEnabled ? 'Desligar câmera' : 'Ligar câmera';
            if (cameraEnabled) void open();
            else {
                priorCameraReps = Math.max(priorCameraReps, cameraMeasuredReps);
                closeCamera();
                host.replaceChildren();
            }
        });
        async function open() {
            const token = ++cameraToken;
            host.replaceChildren(text('Carregando detector local…'));
            try {
                const { liveCamera } = await import('./live-camera.ts');
                if (token !== cameraToken || !cameraEnabled) return;
                cameraRepBase = Math.max(0, actual.valueAsNumber || 0);
                const camera = liveCamera(exercise, () => running && !rest, metrics => {
                    if (token !== cameraToken) return;
                    cameraMetrics = metrics;
                    blockCamera = true;
                    usedCamera = true;
                    cameraMeasuredReps = priorCameraReps + metrics.reps;
                    if (exercise.tipo === 'reps' && metrics.reps > 0) {
                        const next = Math.min(1000, Math.max(Number(actual.value) || 0, cameraRepBase + metrics.reps));
                        if (next !== pendingReps) {
                            actual.value = String(next);
                            pendingReps = next;
                            persist();
                        }
                    }
                });
                cameraCleanup = camera.destroy;
                host.replaceChildren(camera.el);
            } catch {
                if (token === cameraToken) host.replaceChildren(text('Não foi possível iniciar a câmera. Continue manualmente.'));
            }
        }
        if (cameraEnabled) void open();
        return h('div', { class: 'coach-stack' }, toggle, host);
    }

    function render() {
        closeCamera();
        cleanup();
        clear(body);
        p.classList.add('coach-workout-active');
        const set = r!.sets[index];
        const exercise = getExercise(set.exerciseId)!;
        const upcoming = r!.sets[index + 1];
        const instruction = rest && upcoming ? getExercise(upcoming.exerciseId)?.nome : null;
        const progressText = 'Bloco ' + (index + 1) + ' de ' + r!.sets.length;
        const hero = h('section', { class: 'coach-workout-hero' },
            h('div', { class: 'coach-workout-hero-heading' }, h('span', null, progressText),
                voiceControl),
            h('h2', null, rest ? 'Descanso' : exercise.nome),
            h('progress', { max: r!.sets.length, value: Math.min(r!.sets.length, index + (rest ? 1 : 0)), 'aria-label': 'Progresso da sessão' }));

        count = h('div', { class: 'coach-timer', 'aria-live': 'off' }, fmtClock(remaining * 1000));
        actual = number(pendingReps, 0, 1000, () => actual.setCustomValidity(''));
        actual.addEventListener('input', () => {
            const value = actual.valueAsNumber;
            if (Number.isInteger(value) && value >= 0 && value <= 1000) { pendingReps = value; persist(); }
        });
        const timerCard = h('section', { class: 'card coach-workout-timing' },
            h('div', { class: 'coach-workout-card-title' }, coachIcon('clock'), h('h3', null, rest ? 'Tempo de descanso' : 'Tempo do bloco')),
            count, h('div', { class: 'coach-grid' }, button('Iniciar', start, true), button('Pausar', stop)),
            !rest && exercise.tipo === 'reps' ? label('Repetições realmente feitas', actual) : null);

        let movement: HTMLElement;
        if (rest) {
            movement = h('section', { class: 'card coach-workout-movement' },
                h('div', { class: 'coach-workout-card-title' }, coachIcon('library'), h('h3', null, 'Próximo exercício')),
                h('strong', null, instruction ?? 'Fim da sessão'));
        } else {
            const figure = exercise.poseKeyframes ? avatar(exercise, 230) : null;
            if (figure) cleanup = figure.destroy;
            movement = h('section', { class: 'card coach-workout-movement' },
                h('div', { class: 'coach-workout-card-title' }, coachIcon('library'), h('h3', null, figure ? 'Demonstração' : 'Como executar'),
                    set.reps ? h('span', { class: 'coach-detail-tag' }, 'Meta: ' + set.reps + ' reps') : null),
                figure?.el, text(exercise.instrucao), workoutCamera(exercise));
        }
        body.append(hero, h('div', { class: 'coach-workout-grid' }, timerCard, movement),
            h('div', { class: 'coach-workout-exit' },
                button('Encerrar treino', summary), button('Senti dor — interromper', () => { pain = true; summary(); })),
            h('div', { class: 'coach-workout-actions' },
                !rest ? button('Pular bloco', () => advance(false)) : null,
                button(rest ? 'Próximo bloco' : 'Confirmar bloco feito', () => advance(true), true)));
        root.scrollTop = 0;
    }
    if (inSummary) summary(); else render();
    persist();
    window.addEventListener('pagehide', persist);
    return () => { window.removeEventListener('pagehide', persist); stop();closeCamera();persist();cleanup();try{window.speechSynthesis?.cancel();}catch{} };
}
export function progressScreen(root: HTMLElement): void { const p = page(root, 'Evolução'); const { plan,archives,metrics } = loadCoach();
const freeHistory = listHistory().filter(entry => entry.coachOrigin === 'routine' || entry.coachOrigin === 'practice');
if (freeHistory.length) p.append(h('h2', { class: 'h2' }, 'Sessões avulsas'), ...freeHistory.slice(0, 12).map(entry => h('article', { class: 'card coach-stack' }, h('strong', null, entry.title), text(`${dateLabel(dayKey(entry.at))} · ${entry.coachOrigin === 'practice' ? 'Prática' : 'Rotina livre'} · ${entry.reps} reps`)))); if (!plan) {
    p.append(text('Crie um plano para acompanhar sua evolução.'));
    return;
} const results = plan.days.filter(d => d.result).map(d => d.result!); const total = plan.days.filter(d => d.routine).length; const complete = plan.days.filter(d => d.status === 'completed').length; p.append(h('div', { class: 'card coach-stack' }, h('h1', { class: 'h1' }, `${complete}/${total}`), text('Sessões concluídas no ciclo'), h('progress', { max: total || 1, value: complete }), text(`${results.reduce((a, r) => a + r.reps, 0)} reps registradas · ${Math.round(results.reduce((a, r) => a + r.seconds, 0) / 60)} min`)), ...plan.days.filter(d => d.result).map(d => h('div', { class: 'card coach-stack' }, h('strong', null, dateLabel(d.date)), text(`${d.result!.source === 'manual' ? 'Manual' : d.result!.source==='mixed'?'Misto':'Câmera'} · ${d.result!.completed}/${d.result!.total} blocos`), text(advice(d.result!))))); const all=[...(archives??[]),plan];p.append(h('h2',{class:'h2'},'Ciclos anteriores'),...(archives??[]).map(c=>h('div',{class:'card'},text(`${c.profile.start} · ${c.days.filter(d=>d.status==='completed').length} sessões concluídas`)))); const records=new Map<string,number>(); for(const cycle of all)for(const day of cycle.days)for(const b of day.result?.blocks??[])records.set(b.exerciseId,Math.max(records.get(b.exerciseId)??0,b.reps));p.append(h('h2',{class:'h2'},'Recordes de repetições por bloco'),...[...records].map(([id,n])=>text(`${getExercise(id)?.nome??id}: ${n}`)),h('h2',{class:'h2'},'Conquistas'),text(complete>0?'Primeiro treino registrado ✓':'Primeiro treino pendente'),text(complete>=3?'Três sessões concluídas ✓':'Meta: três sessões'),h('h2',{class:'h2'},'Medidas opcionais'),...(metrics??[]).map(m=>text(`${m.date}: ${m.weight??'—'} kg · ${m.waist??'—'} cm`))); const weight=number(0,0,400,()=>{}),waist=number(0,0,300,()=>{});p.append(label('Peso (kg; 0 para omitir)',weight),label('Cintura (cm; 0 para omitir)',waist),button('Registrar medidas',()=>{const w=weight.valueAsNumber,c=waist.valueAsNumber;if(!(w>0&&w<=400)&&!(c>0&&c<=300))return;const data=loadCoach();saveCoach({...data,metrics:[...(data.metrics??[]),{date:dayKey(Date.now()),...(w>0&&w<=400?{weight:w}:{}),...(c>0&&c<=300?{waist:c}:{})}]});navigate('/coach/evolucao');})); }
export function dataScreen(root: HTMLElement): void { const p = page(root, 'Configurações e backup'); p.classList.add('coach-form-page'); const msg = h('div', { role: 'status', class: 'body' }); const file = h('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Selecionar backup', on: { change: () => { void (async () => { try {
            const f = file.files?.[0];
            if (!f)
                return;
            if (f.size > 5000000)
                throw new Error('Arquivo muito grande.');
            if (!confirm('Substituir dados do Coach pelo backup?'))
                return;
            importCoach(await f.text());
            msg.textContent = 'Backup importado.';
        }
        catch (e) {
            msg.textContent = (e as Error).message;
        } })(); } } }); const routineFile=h('input',{type:'file',accept:'.json,application/json',on:{change:()=>{void(async()=>{try{const f=routineFile.files?.[0];if(!f||f.size>200000)throw new Error('Arquivo inválido');const obj=JSON.parse(await f.text());if(obj.version!==1||!validRoutine(obj.routine))throw new Error('Rotina inválida');const data=loadCoach();saveCoach({...data,routines:[...data.routines,{...obj.routine,id:crypto.randomUUID()}]});msg.textContent='Rotina importada.';}catch(e){msg.textContent=(e as Error).message;}})();}}});p.append(text('Os dados do Coach ficam no navegador. Exporte backups para preservar seu plano. O arquivo pode conter seu perfil, medidas e relatos de dor. Guarde-o em um local privado.'), button('Exportar backup do Coach', () => download('movemove-coach.json', exportCoach())), label('Importar backup', file),label('Importar rotina',routineFile),button('Exportar histórico CSV',()=>{const d=loadCoach();const rows=[['data','origem','blocos','total','repeticoes','segundos'],...[...(d.archives??[]),...(d.plan?[d.plan]:[])].flatMap(p=>p.days.filter(x=>x.result).map(x=>[x.date,x.result!.source,x.result!.completed,x.result!.total,x.result!.reps,x.result!.seconds]))];download('historico-coach.csv',rows.map(x=>x.join(';')).join('\n'),'text/csv');}),button('Exportar plano sem perfil',()=>{const p=loadCoach().plan;if(p)download('plano-rotinas.json',JSON.stringify({version:1,days:p.days.map((d,i)=>({day:i+1,routine:d.routine}))},null,2));}), button('Apagar dados do Coach', () => { if (confirm('Apagar planos, rotinas, medidas, sessões do Coach e treinos em andamento? As demais atividades do MoveMove permanecem.')) {
    saveCoach({ plan: null, routines: [] });clearCoachHistory();try{localStorage.removeItem(scheduledCheckpoint);localStorage.removeItem(freeCheckpoint);}catch{}
    navigate('/coach');
} }), msg, offlineSettings()); }
