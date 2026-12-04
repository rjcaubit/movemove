import { coachHeading, coachIcon } from './chrome.ts';
import { createFigure } from '../ui/figure.ts';
import { offlineSettings } from './offline-settings.ts';
import { h, s, clear } from '../ui/dom.ts';
import { cycleCells, weeklyTotals, records, streak, agoLabel, metricSeries, linePoints, type CellState, type MetricPoint } from './progress-data.ts';
import { navigate } from '../router.ts';
import { GROUP_LABEL } from '../services/catalog.ts';
import { CATALOG, COACH_ANIMATIONS, getExercise, isReferenceExercise, EQUIP_LABEL, cameraReady, type CoachEquipment as Equipment } from './catalog.ts';
import { LIBRARY_LEVELS, LIBRARY_CATEGORIES, type LibraryCategory } from './library-exercises.ts';
import type { LiveMetrics, LiveCameraHandle } from './live-camera.ts';
import { GOOD_SCORE, executionText, formCue } from './form-cues.ts';
import { estimateEnabled, setEstimateEnabled } from './camera-prefs.ts';
import { NEXT_TARGET, PAUSE_TARGET } from './hand-dwell.ts';
import { PERSONAL_LABEL, PersonalSpeaker, personalVoice, setPersonalVoice, type PersonalVoice } from './personal.ts';
import { PERSONAL, PERSONAL_FRAMING, exerciseLine, postureLine } from './personal-lines.ts';
import { avatar } from './avatar.ts';
import { relations, breathing, availablePresets, presetsFor, PRESET_LEVELS, progressionLinks } from './school.ts';
import { dayKey, fmtClock } from '../services/format.ts';
import { addHistory, clearCoachHistory } from '../services/history.ts';
import { GOALS, LEVELS, DEFAULT_PROFILE, MAX_SERIES, EFFORT_CUE, generatePlan, duration, setSeries, localDate, reschedule, advice, isLowImpact, validRoutine, validPlan, eligible, trainWindow, type Profile, type Routine, type Day, type Result } from './model.ts';
import { countBeep, goBeep, doneBeep } from './beeps.ts';
import { loadCoach, saveCoach, finishCoach, exportCoach, importCoach, activatePlan, applyProposals } from './store.ts';
const button = (label: string, fn: () => void, primary = false) => h('button', { class: `btn ${primary ? 'btn-primary' : 'btn-secondary'} coach-btn`, on: { click: fn } }, label);
const text = (s: string) => h('p', { class: 'body' }, s);
const label = (s: string, el: HTMLElement) => h('label', { class: 'coach-field' }, h('span', { class: 'label' }, s), el);
const option = (value: string, name: string) => h('option', { value }, name);
const select = (items: Record<string, string>, value: string, change: (v: string) => void) => { const el = h('select', { class: 'coach-input', on: { change: () => change(el.value) } }, ...Object.entries(items).map(([k, v]) => option(k, v))); el.value = value; return el; };
const check = (name: string, on: boolean, change: (v: boolean) => void) => { const el = h('input', { type: 'checkbox', checked: on, on: { change: () => change(el.checked) } }); return h('label', { class: 'coach-check' }, el, name); };
/** Metadados lado a lado (sem separador tipográfico): cada parte se explica sozinha. */
const meta = (...parts: Array<string | null | undefined | false>) => h('span', { class: 'coach-meta' }, ...parts.filter((part): part is string => Boolean(part)).map(part => h('span', null, part)));
const minutes = (routine: Routine) => Math.ceil(duration(routine) / 60) + ' min';
const blocks = (routine: Routine) => routine.sets.length + (routine.sets.length === 1 ? ' bloco' : ' blocos');
/** Palco (câmera/demonstração em tela cheia) ou cards; a escolha fica no aparelho enquanto os dois modos são comparados. */
const stageKey = 'mm2.coach.stage';
type StageMode = 'stage' | 'cards';
function stageMode(): StageMode { try { return localStorage.getItem(stageKey) === 'cards' ? 'cards' : 'stage'; } catch { return 'stage'; } }
function iconButton(name: Parameters<typeof coachIcon>[0], label: string, click: () => void, pressed?: boolean): HTMLButtonElement {
    return h('button', { type: 'button', class: 'coach-stage-icon', 'aria-label': label, title: label, 'aria-pressed': pressed === undefined ? undefined : String(pressed), on: { click } }, coachIcon(name, 22));
}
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
    // Treinar fora do dia (issue #37): sem treino hoje, a casa oferece o atrasado mais antigo ou o próximo para adiantar.
    const late = plan?.days.find(day => trainWindow(plan, day, today) === 'late');
    const early = plan?.days.find(day => trainWindow(plan, day, today) === 'early');
    const goToday = paused ? null
        : current?.status === 'planned' ? () => navigate('/coach/dia/' + current.id)
        : late ? () => navigate('/coach/dia/' + late.id)
        : early ? () => navigate('/coach/dia/' + early.id) : null;
    const goLabel = current?.status === 'planned' ? 'Abrir treino de hoje' : late ? 'Fazer treino atrasado' : early ? 'Adiantar próximo treino' : 'Meu calendário';
    const hero = h('section', { class: 'coach-hero' },
        h('div', { class: 'coach-hero-content' },
            h('h2', null, plan ? GOALS[plan.profile.goal] : 'Treine no seu ritmo.'),
            text(plan ? 'Seu ciclo de 30 dias' : 'Monte um plano de 30 dias para o seu objetivo, nível e tempo disponível.'),
            h('div', { class: 'coach-hero-actions' },
                plan ? button(goToday ? goLabel : 'Meu calendário', goToday ?? (() => navigate('/coach/plano')), true)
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
            ? h('span', { class: 'coach-session-meta' }, coachIcon('clock', 16), meta(minutes(current.routine), blocks(current.routine)))
            : text(next?.routine ? dateLabel(next.date) + ', ' + next.routine.title : 'Seu calendário aparece aqui depois que você ativar um plano.'),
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
        p.append(coachHeading('Revise seu plano', '/coach/perfil'), meta(GOALS[profile.goal], LEVELS[profile.level], `até ${profile.minutes} min`), text(`${draft.days.filter(d => d.routine).length} sessões e dias de recuperação.`), ...draft.days.filter(d => d.routine).map(d => h('div', { class: 'card coach-stack' }, h('strong', null, dateLabel(d.date)), h('span', null, d.routine?.title), meta(minutes(d.routine!), blocks(d.routine!)))), button('Ativar plano', () => { if (state.plan && !confirm('Arquivar o ciclo atual e iniciar outro?'))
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
    p.append(meta(GOALS[plan.profile.goal], LEVELS[plan.profile.level], '30 dias'), h('div', { class: 'coach-calendar' }, ...['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(label => h('span', { class: 'coach-weekday' }, label)), ...plan.days.map((d, i) => { const late = d.status === 'planned' && d.date < today; const name = d.status === 'rest' ? 'pausa' : d.status === 'completed' ? 'feito' : d.status === 'partial' ? 'parcial' : late ? 'atrasado' : 'treino';
        // Calendário com pontos (issue #37): o estado vira um ponto colorido; o nome só no dia de hoje e para leitores de tela.
        return h('button', { class: `coach-day ${d.status === 'rest' ? 'recovery' : d.status}${late ? ' late' : ''}${d.date === today ? ' today' : ''}`, style: i === 0 ? 'grid-column-start:' + (localDate(d.date).getDay() + 1) : undefined, 'aria-label': `${dateLabel(d.date)} ${d.status === 'rest' ? 'descanso' : d.status === 'completed' ? 'concluído' : d.status === 'partial' ? 'parcial' : late ? 'treino atrasado' : 'treino'}`, on: { click: () => navigate(`/coach/dia/${d.id}`) } }, h('strong', null, localDate(d.date).getDate()), d.date === today ? h('span', null, name) : h('i', { class: 'coach-day-dot', 'aria-hidden': 'true' })); })), button('Criar novo ciclo', () => navigate('/coach/perfil')), button(data.paused?'Retomar plano':'Pausar plano',()=>{if(data.paused&&plan.days.some(d=>d.result?.pain)){alert('Há relato de dor neste ciclo. Procure orientação antes de iniciar um novo plano.');return;}saveCoach({...data,paused:!data.paused});navigate('/coach/plano');}), ...((data.proposals??[]).length?[h('div',{class:'card coach-stack'},h('strong',null,'Proposta de adaptação'),...data.proposals!.map(x=>text(`${dateLabel(plan.days.find(d=>d.id===x.dayId)?.date??plan.profile.start)}: ${x.reason} (${minutes(x.routine)})`)),button('Aplicar ajustes',()=>{if(applyProposals())navigate('/coach/plano');else alert('Não foi possível aplicar com segurança.');},true),button('Recusar ajustes',()=>{saveCoach({...data,proposals:[]});navigate('/coach/plano');}))]:[]));
}
function routineRows(routine: Routine, result?: Result, names?: Record<string, string>): HTMLElement {
    return h('ol', { class: 'coach-day-exercises', 'aria-label': 'Sequência de exercícios' },
        ...routine.sets.map((set, index) => {
            const exercise = getExercise(set.exerciseId);
            const figure = exercise ? exerciseStill(exercise, 76) : null;
            const registered = result?.blocks?.[index];
            const name = names?.[set.exerciseId] ?? exercise?.nome ?? set.exerciseId;
            return h('li', { class: 'card coach-day-exercise' },
                h('div', { class: 'coach-day-exercise-image' }, figure ?? coachIcon('library')),
                h('div', { class: 'coach-day-exercise-copy' },
                    h('span', { class: 'coach-day-exercise-order' }, 'Bloco ' + (index + 1)),
                    exercise ? h('a', { href: '#/coach/exercicio/' + exercise.id }, name) : h('strong', null, name),
                    h('div', { class: 'coach-day-exercise-meta' }, h('span', null, (setSeries(set) > 1 ? setSeries(set) + '× ' : '') + set.seconds + ' s'), set.reps ? h('span', null, set.reps + ' reps') : null,
                        index < routine.sets.length - 1 ? h('span', null, 'descanso ' + routine.rest + ' s') : null,
                        exercise && cameraReady(exercise.id) ? h('span', null, 'câmera') : null)),
                registered ? h('span', { class: 'coach-day-result' }, registered.completed ? 'Feito' + (registered.score !== undefined ? `, ${Math.round(registered.score * 100)}% de acerto` : '') : 'Pulado') : null);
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
    // Treinar fora do dia (issue #37): atrasado ou adiantado, além do dia certo.
    const window = data.plan ? trainWindow(data.plan, day, today) : null;
    const canStart = !!window && !paused;
    // A câmera vale para a sessão se ao menos um bloco tem detector; os demais seguem manuais dentro do mesmo treino.
    const cameraBlocks = routine.sets.filter(set => cameraReady(set.exerciseId)).length;
    const cameraAvailable = cameraBlocks > 0;
    const stateLabel = day.status === 'completed' ? 'Concluído' : day.status === 'partial' ? 'Parcial' : paused ? 'Pausado' : window === 'late' ? 'Atrasado' : window === 'early' ? 'Pode adiantar' : upcoming ? 'Agendado' : 'Disponível';
    const weekday = localDate(day.date).toLocaleDateString('pt-BR', { weekday: 'long' });
    const windowNote = !paused && window === 'late' ? `Era para ${weekday} e ficou pendente: pode fazer agora, e o resultado fica registrado nesse dia.`
        : !paused && window === 'early' ? `Próximo treino do ciclo, marcado para ${weekday}: pode adiantar para hoje.`
        : !paused && upcoming && day.status === 'planned' ? 'Ainda tem treino pendente antes deste; termine-o para adiantar.' : null;
    const hero = h('section', { class: 'coach-day-overview' },
        h('time', { dateTime: day.date }, dateLabel(day.date)),
        h('div', { class: 'coach-day-overview-metrics' },
            h('div', null, coachIcon('clock'), h('strong', null, Math.ceil(duration(routine) / 60) + ' min')),
            h('div', null, coachIcon('library'), h('strong', null, routine.sets.length + ' blocos')),
            h('span', { class: 'coach-day-state' + (window === 'late' ? ' is-late' : '') }, stateLabel)),
        windowNote ? h('p', { class: 'coach-day-window' }, windowNote) : null);
    p.append(hero);

    if (canStart) {
        root.closest('.coach-shell')?.classList.add('coach-shell-day-action');
        let useCamera = false;
        const note = h('p', { class: 'coach-day-camera-note', role: 'status' });
        const cameraInput = h('input', { type: 'checkbox', 'aria-label': 'Com câmera', on: { change: () => {
            useCamera = cameraInput.checked;
            note.textContent = useCamera ? `Câmera em ${cameraBlocks} de ${routine.sets.length} blocos; os outros você registra manualmente.` : '';
        } } });
        const cameraToggle = h('label', { class: 'coach-day-camera-toggle' }, cameraInput, coachIcon('camera', 20), h('span', null, 'Com câmera'));
        const begin = button('Iniciar treino', () => {
            startWithCamera = useCamera;
            navigate('/coach/treino/' + day.id);
        }, true);
        if (!cameraAvailable) {
            cameraInput.disabled = true;
            cameraToggle.title = 'Nenhum exercício desta sessão tem detector de câmera ainda.';
        }
        const calendar = h('a', { class: 'coach-day-dock-back', href: '#/coach/plano' }, coachIcon('plan'), 'Meu plano');
        p.append(h('div', { class: 'coach-day-dock' }, calendar, cameraToggle, begin), note);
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
            ? `Ative “Com câmera” para abrir a avaliação por câmera em ${cameraBlocks} de ${routine.sets.length} blocos.`
            : 'A avaliação por câmera ainda não está disponível para os exercícios desta sessão.'));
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
    const figure = createFigure(exercise.poseKeyframes, { size, stroke: 3, color: '#d9cfc5', animate: false, animations: COACH_ANIMATIONS });
    figure.el.setAttribute('aria-hidden', 'true');
    figure.seek(thumbnailFrames[exercise.poseKeyframes] ?? 450);
    return figure.el;
}

export function libraryScreen(root: HTMLElement): () => void {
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
    // Boneco vivo no card (issue #40): anima ao passar o mouse ou focar; no toque, por 5 s; em tela sem mouse, o card que cruza o meio da tela (um por vez).
    const touchOnly = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;
    const playing = new Map<Element, () => void>();
    const starters = new Map<Element, () => void>();
    const stopAll = () => { for (const stop of [...playing.values()]) stop(); };
    const watcher = touchOnly && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(entries => { for (const en of entries) if (en.isIntersecting) starters.get(en.target)?.(); }, { rootMargin: '-42% 0px -42% 0px', threshold: 0 })
        : null;
    function livePreview(card: HTMLElement, preview: HTMLElement, e: typeof CATALOG[number]) {
        let fig: { el: HTMLElement; destroy: () => void } | null = null; let timer: number | undefined;
        const start = () => { if (fig) return; if (touchOnly) stopAll(); fig = avatar(e, 112, true); preview.replaceChildren(fig.el); playing.set(card, stop); };
        function stop() { if (timer !== undefined) { window.clearTimeout(timer); timer = undefined; } if (!fig) return; fig.destroy(); fig = null; preview.replaceChildren(thumbnail(e)); playing.delete(card); }
        card.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') start(); });
        card.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') stop(); });
        card.addEventListener('pointerdown', ev => { if (ev.pointerType === 'mouse') return; start(); if (timer !== undefined) window.clearTimeout(timer); timer = window.setTimeout(stop, 5000); });
        card.addEventListener('focus', start); card.addEventListener('blur', stop);
        starters.set(card, start); watcher?.observe(card);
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
        stopAll(); watcher?.disconnect(); starters.clear();
        list.replaceChildren(...filtered.map(e => {
            const preview = h('span', { class: e.poseKeyframes ? 'coach-exercise-preview' : 'coach-exercise-preview is-guide', 'aria-hidden': 'true' },
                e.poseKeyframes ? thumbnail(e) : coachIcon('library'));
            const card = h('button', { class: 'card coach-exercise', on: { click: () => navigate('/coach/exercicio/' + e.id) } }, preview,
                h('span', { class: 'coach-exercise-copy' }, h('strong', null, e.nome),
                    h('small', null, [...e.grupo.map(g => GROUP_LABEL[g]), e.equipamento === 'nenhum' ? 'sem equipamento' : EQUIP_LABEL[e.equipamento].toLocaleLowerCase('pt-BR')].join(', ')),
                    h('small', null, [LIBRARY_LEVELS[e.nivel ?? 'iniciante'], ...(e.categorias ?? []).map(key => LIBRARY_CATEGORIES[key])].join(', ')),
                    h('small', { class: 'coach-method' }, cameraReady(e.id) ? 'Câmera opcional' : 'Manual')));
            if (e.poseKeyframes) livePreview(card, preview, e);
            return card;
        }));
        if (!filtered.length) list.append(h('p', { class: 'card coach-empty' }, 'Nenhum exercício corresponde aos filtros.'));
    }
    p.firstElementChild?.append(button('Testar detectores', () => navigate('/coach/lab')));
    p.append(h('div', { class: 'coach-library-tools' },
        h('div', { class: 'coach-library-primary' }, h('div', { class: 'coach-search' }, coachIcon('search'), input), level),
        h('div', { class: 'coach-chip-list', role: 'group', 'aria-label': 'Categoria do exercício' }, ...choices),
        h('details', { class: 'coach-filters' }, h('summary', null, coachIcon('filter'), 'Mais filtros'),
            h('div', { class: 'coach-filter-fields' }, group, equip,
                h('label', { class: 'coach-check' }, low, 'Sem saltos'), h('label', { class: 'coach-check' }, fav, 'Favoritos'), h('label', { class: 'coach-check' }, cam, 'Com detector de câmera')))),
    count, list);
    render();
    return () => { stopAll(); watcher?.disconnect(); };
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
    // Modelos por nível (issue #38): "Treinar agora" abre o treino avulso direto; copiar é opcional.
    const presetCard = (preset: ReturnType<typeof availablePresets>[number]) => {
        const { level: _level, ...routine } = preset;
        return h('article', { class: 'card coach-routine-card' },
            h('span', { class: 'coach-tile-icon is-lilac' }, coachIcon('routines')),
            h('h3', null, routine.title), meta(blocks(routine), minutes(routine)),
            button('Treinar agora', () => startFreeWorkout({ ...routine, id: crypto.randomUUID() }, 'routine'), true),
            button('Copiar para minhas rotinas', () => {
                const current = loadCoach();
                void saveCoach({ ...current, routines: [...current.routines, { ...routine, id: crypto.randomUUID() }] });
                navigate('/coach/rotinas');
            }));
    };
    const myLevel = data.plan?.profile.level;
    const presetSections = PRESET_LEVELS.map(level => h('section', { class: 'coach-discover' },
        h('h2', { class: 'h2' }, 'Modelos · ' + LEVELS[level] + (level === myLevel ? ' (seu nível)' : '')),
        h('div', { class: 'coach-routines-grid' }, ...presetsFor(level).map(presetCard))));
    const savedCards = data.routines.map(routine => h('article', { class: 'card coach-routine-card' },
        h('h3', null, routine.title), meta(blocks(routine), minutes(routine)),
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
        h('section', { class: 'coach-discover' }, h('h2', { class: 'h2' }, 'Modelos prontos'),
            text('Força, core, cardio e mobilidade em quatro níveis, com a mesma prescrição do plano. Toque em "Treinar agora" ou copie para ajustar.')),
        ...presetSections);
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
    function render() { clear(body); r.sets.forEach((s, i) => { const e = getExercise(s.exerciseId)!; body.append(h('div', { class: 'card coach-stack' }, h('strong', null, `${i + 1}. ${e.nome}`), label('Duração (segundos)', number(s.seconds, 5, 180, v => s.seconds = v)), e.tipo === 'reps' ? label('Meta de reps', number(s.reps ?? 5, 1, 100, v => s.reps = v)) : null, label('Séries', number(setSeries(s), 1, MAX_SERIES, v => { if (v > 1) s.series = v; else delete s.series; })), h('div', { class: 'coach-grid' }, button('↑', () => { if (i > 0) {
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
    if (!r || (d && (!data.plan || !trainWindow(data.plan, d, dayKey(Date.now())) || (data.paused||data.plan.days.some(x => x.result?.pain))))) {
        p.append(text('Sessão indisponível.'));
        return () => { };
    }
    p.classList.add('coach-workout-page');
    const body = h('div', { class: 'coach-workout-body' });
    p.append(body);
    let cameraEnabled=startWithCamera;startWithCamera=false;let cameraMetrics:LiveMetrics|null=null;let cameraCleanup:()=>void=()=>{};let cameraToken=0;let usedCamera=false;let blockCamera=false;let cameraRepBase=0;let priorCameraReps=0;let cameraMeasuredReps=0;
    function closeCamera(){cameraToken++;cameraCleanup();cameraCleanup=()=>{};framed=false;liveHandle=null;loseHold();}
    // Quiosque (issue #31): com a câmera, "Iniciar" espera o boneco verde (`framed`) antes da contagem; `repsReached` fecha o bloco por reps ao bater a meta.
    let waitingFrame = false, framed = false, repsReached = false, lastCueAt = -Infinity, announced = '';
    // Enquadramento guiado (issue #35): silhueta no vídeo e 3 s de boneco verde seguidos antes da contagem.
    let liveHandle: LiveCameraHandle | null = null, holdTimer: number | undefined;
    const FRAME_HOLD_S = 3;
    function clearHold() { if (holdTimer !== undefined) { window.clearInterval(holdTimer); holdTimer = undefined; } }
    function holdForStart() {
        if (!waitingFrame || holdTimer !== undefined) return;
        let left = FRAME_HOLD_S;
        const show = () => { const t = `Segure a posição · ${left}`; if (countdownEl) countdownEl.textContent = t; liveHandle?.setGuide(true, t); };
        show(); personal.say(PERSONAL.calibrating, true);
        holdTimer = window.setInterval(() => { left--; if (left <= 0) { clearHold(); waitingDone(); } else show(); }, 1000);
    }
    const ENTER_FRAME = 'Entre no quadro para começar';
    function loseHold() { if (holdTimer === undefined) return; clearHold(); if (countdownEl && waitingFrame) { countdownEl.textContent = ENTER_FRAME; liveHandle?.setGuide(true, ENTER_FRAME); } }
    let index = 0, completed = 0, reps = 0, seconds = 0, remaining = r.sets[0].seconds, running = false, rest = false, pain = false, finished = false;
    // Séries dentro do bloco: `serie` é a atual (1-based); `seriesPause` é a pausa entre séries; os acumuladores somam até o bloco fechar.
    let serie = 1, seriesPause = false, blockRepsAcc = 0, blockSecondsAcc = 0;
    // Refazer (issue #23): o que estava somado antes da última série fechar, para voltar a ela durante a pausa ou o descanso.
    type Rewind = { completed: number; reps: number; seconds: number; blocks: number; serie: number; blockRepsAcc: number; blockSecondsAcc: number };
    let rewind: Rewind | null = null;
    const voiceKey = 'mm2.coach.voice', autoKey = 'mm2.coach.auto';
    const pref = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
    const setPref = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Preferência só nesta sessão. */ } };
    const voice = h('input', { type: 'checkbox', 'aria-label': 'Orientação por voz', checked: pref(voiceKey) !== 'off', on: { change: () => setPref(voiceKey, voice.checked ? 'on' : 'off') } });
    // Modo automático: contagem 3-2-1-Vai, cronômetro sozinho e descanso que avança sozinho. Ligado por padrão.
    let auto = pref(autoKey) !== 'off';
    let menuOpen = false; // menu de ajustes do palco (issue #34)
    let autoReady = true;
    let autoTimer: number | undefined;
    let countdownTimer: number | undefined;
    let countdownEl: HTMLElement | null = null;
    let stageHost: HTMLElement | null = null;
    const sessionKey = d ? JSON.stringify([data.plan?.id, d.id, r.rest, r.sets]) : free?.id;
    let blocks: NonNullable<Result['blocks']> = [];
    let inSummary = false;
    let pendingReps = 0;
    let pendingEffort: NonNullable<Result['effort']> = 'normal';
    function persist() {
        if (!sessionKey || finished) return;
        try {
            localStorage.setItem(checkpointKey, JSON.stringify({ sessionKey, free, index, completed, reps, seconds, remaining, rest, pain, blocks, usedCamera, inSummary, pendingReps, pendingEffort, blockCamera, cameraMetrics, cameraMeasuredReps, serie, seriesPause, blockRepsAcc, blockSecondsAcc, rewind }));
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
            const total = setSeries(r.sets[index]);
            serie = Number.isInteger(checkpoint.serie) && checkpoint.serie >= 1 && checkpoint.serie <= total ? checkpoint.serie : 1;
            seriesPause = checkpoint.seriesPause === true && serie < total;
            blockRepsAcc = Number.isInteger(checkpoint.blockRepsAcc) && checkpoint.blockRepsAcc >= 0 ? checkpoint.blockRepsAcc : 0;
            blockSecondsAcc = Number.isInteger(checkpoint.blockSecondsAcc) && checkpoint.blockSecondsAcc >= 0 ? checkpoint.blockSecondsAcc : 0;
            const saved = checkpoint.rewind as Partial<Rewind> | null | undefined;
            rewind = saved && typeof saved === 'object' &&
                [saved.completed, saved.reps, saved.seconds, saved.blocks, saved.serie, saved.blockRepsAcc, saved.blockSecondsAcc].every(value => Number.isInteger(value) && (value as number) >= 0) &&
                saved.blocks! <= blocks.length && saved.serie! >= 1 && saved.serie! <= total ? saved as Rewind : null;
            cameraEnabled = false;
            autoReady = false;
        }
    } catch { /* Ignore unreadable checkpoints. */ }
    let tickAt = 0;
    let timer: number | undefined;
    /** Bloco por repetições (issue #32): o relógio conta para cima e a meta é a repetição; `seconds` é só o tempo de referência. Isométricos e descanso contam para baixo. */
    const countUp = () => !rest && getExercise(r!.sets[index].exerciseId)?.tipo === 'reps';
    const clockText = () => fmtClock((countUp() ? Math.max(0, r!.sets[index].seconds - remaining) : remaining) * 1000);
    let cleanup: () => void = () => { };
    let count = h('div');
    let actual = h('input');
    /** Modo personal (issue #33): voz pré-gravada em fila; frase sem MP3 cai na voz do navegador. `say` escolhe entre o personal e a voz local. */
    const personal = new PersonalSpeaker(speakBrowser);
    const say = (message: string, urgent = false) => { if (personal.enabled) personal.say(message, urgent); else speak(message); };
    function speak(message: string): void { if (voice.checked) speakBrowser(message); }
    function speakBrowser(message: string): void {
        if (!('speechSynthesis' in window)) return;
        const localVoice = speechSynthesis.getVoices().find(item => item.localService && /^pt(?:-|_|$)/i.test(item.lang));
        if (!localVoice) return;
        const utterance = new SpeechSynthesisUtterance(message);
        utterance.voice = localVoice;
        utterance.lang = localVoice.lang;
        speechSynthesis.cancel();
        speechSynthesis.speak(utterance);
    }
    const voiceControl = h('label', { class: 'coach-check coach-workout-voice' }, voice, coachIcon('voice', 18), h('span', null, 'Voz local'));
    let mode: StageMode = stageMode();
    let playButton: HTMLButtonElement | null = null;
    // Espelho de academia (issue #42): número gigante de reps, chip de estado e cartão de correção sobre o vídeo.
    let repsBig: HTMLElement | null = null, stateChip: HTMLElement | null = null, cueTimer: number | undefined;
    function syncState() {
        if (!stateChip) return;
        const label = waitingFrame ? 'Esperando' : countingDown() ? 'Preparando' : running ? 'Contando' : remaining > 0 ? 'Pausado' : 'Fim';
        stateChip.querySelector('span')!.textContent = label;
        stateChip.classList.toggle('is-running', running);
        stateChip.classList.toggle('is-waiting', waitingFrame || countingDown());
    }
    function showCue(title: string, body: string, ok = false) {
        if (!stageHost || mode !== 'stage') return;
        stageHost.querySelector('.coach-mirror-cue')?.remove();
        const cue = h('div', { class: 'coach-mirror-cue' + (ok ? ' is-ok' : ''), role: 'status' }, h('strong', null, title), h('span', null, body));
        stageHost.append(cue);
        if (cueTimer !== undefined) window.clearTimeout(cueTimer);
        cueTimer = window.setTimeout(() => { cueTimer = undefined; cue.remove(); }, 3000);
    }
    function syncPlay() {
        syncState();
        if (!playButton) return;
        const counting = countingDown() || waitingFrame;
        playButton.replaceChildren(coachIcon(running || counting ? 'pause' : 'play', 20), h('span', null, counting ? 'Cancelar' : running ? 'Pausar' : 'Iniciar'));
        playButton.setAttribute('aria-pressed', String(running || counting));
    }
    const stop = () => { running = false; if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
    } if (autoTimer !== undefined) { window.clearTimeout(autoTimer); autoTimer = undefined; } syncPlay(); };
    function cancelCountdown() {
        if (countdownTimer !== undefined) { window.clearInterval(countdownTimer); countdownTimer = undefined; }
        waitingFrame = false;
        clearHold(); liveHandle?.setGuide(false);
        countdownEl?.remove();
        countdownEl = null;
        syncPlay();
    }
    const countingDown = () => countdownTimer !== undefined;
    /** Espera o enquadramento: aviso no alto do palco; o evento `framed` da câmera dispara a contagem. */
    function waitForFrame() {
        cancelCountdown();
        waitingFrame = true;
        countdownEl = h('div', { class: 'coach-countdown is-wait', role: 'status', 'aria-live': 'polite' }, 'Entre no quadro para começar');
        (stageHost ?? body).append(countdownEl);
        liveHandle?.setGuide(true, ENTER_FRAME);
        personal.say(PERSONAL.enterFrame);
        syncPlay();
    }
    const waitingDone = () => { if (!waitingFrame) return; waitingFrame = false; clearHold(); liveHandle?.setGuide(false); countdownEl?.remove(); countdownEl = null; countdown(begin); };
    /** 3-2-1-Vai com bipes (5 segundos quando a câmera está ligada, para dar tempo de se posicionar). */
    function countdown(then: () => void) {
        cancelCountdown();
        let n = cameraEnabled && !rest ? 5 : 3;
        countdownEl = h('div', { class: 'coach-countdown', role: 'status', 'aria-live': 'assertive' }, String(n));
        (stageHost ?? body).append(countdownEl);
        const number = (k: number) => { if (k > 3) return; countBeep(); if (personal.enabled) personal.say(k === 3 ? PERSONAL.three : k === 2 ? PERSONAL.two : PERSONAL.one, true); };
        number(n);
        syncPlay();
        countdownTimer = window.setInterval(() => {
            n--;
            if (!countdownEl) return;
            if (n > 0) { countdownEl.textContent = String(n); number(n); return; }
            window.clearInterval(countdownTimer); countdownTimer = undefined;
            countdownEl.textContent = 'Vai!'; countdownEl.classList.add('is-go');
            goBeep(); say(PERSONAL.go, true);
            const el = countdownEl; countdownEl = null;
            window.setTimeout(() => { el.remove(); then(); }, 550);
            syncPlay();
        }, 1000);
    }
    function start() { if (running || remaining <= 0 || countingDown() || waitingFrame) return; if (rest) begin(); else if (cameraEnabled && cameraAvailable && !framed) waitForFrame(); else countdown(begin); }
    let cameraAvailable = false;
    /** Pausa pedida pela pessoa (botão ou gesto): para o relógio e avisa. */
    function pause() { stop(); personal.say(PERSONAL.paused, true); }
    function begin() { if (running || remaining <= 0)
        return; running = true;syncPlay();if (rest) say(PERSONAL.rest); tickAt = performance.now(); timer = window.setInterval(() => { const now = performance.now(); if (now - tickAt >= 1000) {
        const step = Math.min(remaining, Math.floor((now - tickAt) / 1000));
        remaining -= step;
        tickAt += step * 1000;
        if (!rest)
            seconds += step;
        count.textContent = clockText();persist();
        if (remaining > 0) timeCue();
        if (remaining <= 0){stop();doneBeep();say(rest?PERSONAL.next:countUp()?PERSONAL.overReference:PERSONAL.timeDone);timerEnded();}
    } }, 150); }
    /** Incentivos do personal pelo relógio: metade e reta final nos isométricos e no descanso (não nos blocos por reps, que terminam pela meta). */
    function timeCue() {
        if (!personal.enabled) return;
        const total = rest ? r!.rest : r!.sets[index].seconds;
        if (rest) { if (remaining === 5 && total >= 15) personal.say(PERSONAL.restEnding); return; }
        if (countUp()) return;
        if (remaining === Math.floor(total / 2) && total >= 20) personal.say(PERSONAL.half);
        else if (remaining === 10 && total >= 30) personal.say(PERSONAL.tenLeft);
        else if (remaining === 5 && total >= 15) personal.say(PERSONAL.fiveLeft);
    }
    /** No modo automático o descanso avança sozinho e o bloco fecha quando há o que registrar; reps em branco esperam a pessoa. */
    function timerEnded() {
        if (!auto) return;
        const exercise = getExercise(r!.sets[index].exerciseId);
        const canClose = rest || exercise?.tipo !== 'reps' || actual.valueAsNumber >= 1;
        if (canClose) autoTimer = window.setTimeout(() => { autoTimer = undefined; advance(true); }, rest ? 400 : 1500);
    }
    function advance(done: boolean) { stop(); cancelCountdown(); if (!rest) {
        const s = r!.sets[index];
        const total = setSeries(s);
        const before: Rewind = { completed, reps, seconds: Math.max(0, seconds - Math.max(0, s.seconds - remaining)), blocks: blocks.length, serie, blockRepsAcc, blockSecondsAcc };
        if (done) {
            if (getExercise(s.exerciseId)?.tipo === 'reps') {
                const n = actual.valueAsNumber;
                if (!Number.isInteger(n) || n < 1 || n > 1000) {
                    actual.setCustomValidity('Informe ao menos uma repetição ou pule o bloco.');
                    actual.reportValidity();
                    return;
                }
                blockRepsAcc += n;
            }
            rewind = before;
            blockSecondsAcc += Math.max(0, s.seconds - remaining);
            if (serie < total) {
                // Próxima série do mesmo bloco, depois da pausa.
                closeCamera(); seriesPause = true; rest = true; remaining = r!.rest; pendingReps = 0; personal.say(PERSONAL.seriesDone, true); persist(); render(); return;
            }
            completed++;
        } else {
            rewind = before;
            blockSecondsAcc += Math.max(0, s.seconds - remaining);
        }
        reps += blockRepsAcc;
        closeCamera();blocks.push({exerciseId:s.exerciseId,reps:blockRepsAcc,seconds:blockSecondsAcc,completed:done,source:blockCamera?'mixed':'manual',...(cameraMetrics?{confidence:cameraMetrics.confidence,coverage:cameraMetrics.coverage,...(cameraMetrics.coverage>=.75&&cameraMetrics.amplitude!==undefined?{amplitude:cameraMetrics.amplitude}:{}),...(cameraMetrics.score!==undefined?{score:cameraMetrics.score}:{})}:{})});cameraMetrics=null;blockCamera=false;priorCameraReps=0;cameraMeasuredReps=0;pendingReps=0;
        serie = 1; seriesPause = false; blockRepsAcc = 0; blockSecondsAcc = 0;
        if (index === r!.sets.length - 1) {
            summary();
            return;
        }
        rest = true;
        remaining = r!.rest;
        personal.say(PERSONAL.blockDone, true);
    }
    else {
        rest = false; rewind = null;
        if (seriesPause) { seriesPause = false; serie++; remaining = r!.sets[index].seconds; }
        else { index++; remaining = r!.sets[index].seconds; }
    } persist();render(); }
    /** Refazer (issue #23): volta para a série em andamento ou para a que acabou de fechar, zerando o cronômetro e as repetições dela e desfazendo o que já tinha sido somado. */
    function redo() {
        stop(); cancelCountdown(); closeCamera();
        const s = r!.sets[index];
        if (rest) {
            if (!rewind) return;
            ({ completed, reps, seconds, serie, blockRepsAcc, blockSecondsAcc } = rewind);
            blocks.length = rewind.blocks;
            rest = false; seriesPause = false;
        } else {
            seconds = Math.max(0, seconds - Math.max(0, s.seconds - remaining));
        }
        rewind = null;
        remaining = s.seconds; pendingReps = 0; priorCameraReps = 0; cameraMeasuredReps = 0;
        say(PERSONAL.again, true);
        persist(); render();
    }
    /** Refazer treino (issue #23): recomeça do primeiro bloco, descartando o que foi registrado nesta sessão (a dor relatada continua marcada). */
    function restart() {
        if (finished || !confirm('Refazer o treino do início? O que foi registrado nesta sessão será descartado.')) return;
        inSummary = false; index = 0; completed = 0; reps = 0; seconds = 0; blocks = []; rest = false; seriesPause = false; serie = 1;
        blockRepsAcc = 0; blockSecondsAcc = 0; pendingReps = 0; pendingEffort = 'normal'; rewind = null;
        cameraMetrics = null; blockCamera = false; priorCameraReps = 0; cameraMeasuredReps = 0; usedCamera = false;
        remaining = r!.sets[0].seconds;
        persist(); render();
    }
    function summary() {
        if (!inSummary) personal.say(pain ? PERSONAL.workoutAborted : PERSONAL.workoutDone, true);
        inSummary = true;
        stop();
        cancelCountdown();
        closeCamera();
        leaveFullscreen();
        cleanup();
        persist();
        p.classList.remove('coach-workout-active', 'is-stage');
        p.classList.add('coach-workout-done');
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
            label('Esforço percebido', effort), check('Senti dor durante o treino', pain, value => { pain = value; persist(); }),
            h('div', { class: 'coach-workout-actions' }, button('Refazer treino', restart), save)));
        // Execução pela câmera (issue #26): um item por bloco medido, com a dica do sinal quando o acerto ficou abaixo de 75 %.
        const measured = blocks.flatMap(block => { const exercise = getExercise(block.exerciseId); return exercise && block.score !== undefined && block.source !== 'manual' ? [{ block, exercise, score: block.score }] : []; });
        if (measured.length) body.append(h('section', { class: 'card coach-execution' }, h('h2', { class: 'h2' }, 'Execução pela câmera'),
            h('ul', { class: 'coach-execution-list' }, ...measured.map(({ exercise, score }) => h('li', { class: score >= GOOD_SCORE ? 'is-ok' : 'is-low' },
                h('strong', null, exercise.nome), h('span', null, executionText(exercise.tipo, score)),
                score >= GOOD_SCORE ? null : h('p', null, formCue(exercise.detector).report)))),
            h('p', { class: 'coach-execution-note' }, 'Estimativa pela câmera, não uma avaliação profissional. Ajuste só o que for confortável.')));
    }
    /** Câmera do bloco: o host recebe o vídeo (ou o aviso) e o toggle liga/desliga; quem decide onde cada um fica é o render. */
    function workoutCamera(exercise: typeof CATALOG[number]): { toggle: HTMLButtonElement | null; swap: HTMLButtonElement | null; host: HTMLElement; available: boolean } {
        const host = h('div', { class: 'coach-camera-host' });
        if (!cameraReady(exercise.id)) {
            if (cameraEnabled) host.append(text('Sem detector para este movimento. Use o registro manual.'));
            return { toggle: null, swap: null, host, available: false };
        }
        const labelFor = () => cameraEnabled ? 'Desligar câmera' : 'Ligar câmera';
        const toggle = mode === 'stage'
            ? iconButton(cameraEnabled ? 'camera' : 'cameraOff', labelFor(), () => flip(), cameraEnabled)
            : button(labelFor(), () => flip());
        // Trocar câmera (issue #25): só com a câmera ligada, e só aparece quando o aparelho tem mais de uma.
        let handle: LiveCameraHandle | null = null;
        const next = () => { void handle?.nextCamera(); };
        const swap = cameraEnabled ? (mode === 'stage' ? iconButton('swap', 'Trocar câmera', next) : button('Trocar câmera', next)) : null;
        if (swap) swap.hidden = true;
        function flip() {
            cameraEnabled = !cameraEnabled;
            if (cameraEnabled) void open();
            else {
                priorCameraReps = Math.max(priorCameraReps, cameraMeasuredReps);
                closeCamera();
            }
            // No palco a mídia troca (câmera ↔ demonstração); nos cards basta esvaziar o host.
            if (mode === 'stage') render();
            else { toggle.textContent = labelFor(); if (!cameraEnabled) host.replaceChildren(); }
        }
        async function open() {
            const token = ++cameraToken;
            host.replaceChildren(h('p', { class: 'coach-live-hint', role: 'status' }, 'Carregando detector local…'));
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
                            if (repsBig) repsBig.textContent = String(next);
                            persist();
                        }
                        // Meta batida pela câmera (issue #31): avisa e, no automático, fecha a série sozinho.
                        const target = r!.sets[index].reps;
                        if (running && target && next >= target && !repsReached) {
                            repsReached = true; doneBeep(); say(PERSONAL.targetHit, true); showCue('Meta batida', 'Mandou bem!', true);
                            if (auto) { stop(); autoTimer = window.setTimeout(() => { autoTimer = undefined; advance(true); }, 1500); }
                        }
                    }
                }, 'contain', event => { // Quadro inteiro sempre (issue #25): nada do que a câmera vê fica cortado, e o enquadramento exigido é o do quadro todo.
                    if (token !== cameraToken) return;
                    if (event.kind === 'framed') { framed = true; holdForStart(); }
                    else if (event.kind === 'unframed') { framed = false; loseHold(); }
                    else if (event.kind === 'failed') waitingDone(); // Sem câmera, o treino segue como manual.
                    // Personal (issue #33): orienta o enquadramento enquanto espera e corrige a repetição rasa durante o bloco (no máximo a cada 4 s).
                    else if (event.kind === 'issue') { if (!running && event.issue) personal.say(PERSONAL_FRAMING[event.issue]); }
                    else if (event.kind === 'shallow') { const now = performance.now(); if (running && now - lastCueAt >= 4000) { lastCueAt = now; personal.say(event.cue); showCue('Repetição rasa', event.cue); } }
                }, [
                    // Gestos da mão (issues #29, #31 e #36): os alvos no vídeo fazem o mesmo que os botões Iniciar/Pausar e Série feita/Confirmar; no descanso, pausam o relógio ou pulam a espera.
                    { target: PAUSE_TARGET, label: () => rest ? (running ? 'Pausar' : remaining > 0 ? 'Retomar' : null) : running || countingDown() || waitingFrame ? 'Pausar' : remaining > 0 ? 'Iniciar' : null,
                        toggle: () => { if (countingDown() || waitingFrame) cancelCountdown(); else if (running) pause(); else start(); } },
                    { target: NEXT_TARGET, label: () => rest ? 'Pular espera' : setSeries(r!.sets[index]) > 1 && serie < setSeries(r!.sets[index]) ? 'Finalizar série' : 'Finalizar bloco',
                        toggle: () => advance(rest || !(exercise.tipo === 'reps' && !(actual.valueAsNumber >= 1))) },
                ]);
                cameraCleanup = camera.destroy;
                handle = camera;
                liveHandle = camera;
                camera.setOverlay({ focus: true }); // espelho de academia (issue #42): articulações lidas e ângulos
                if (waitingFrame) camera.setGuide(true, countdownEl?.textContent ?? ENTER_FRAME);
                if (swap) void camera.cameraCount().then(total => { if (token === cameraToken) swap.hidden = total < 2; });
                host.replaceChildren(camera.el);
            } catch {
                if (token === cameraToken) host.replaceChildren(h('p', { class: 'coach-live-hint', role: 'status' }, 'Não foi possível iniciar a câmera. Continue manualmente.'));
            }
        }
        if (cameraEnabled) void open();
        return { toggle, swap, host, available: true };
    }
    function playToggle(): HTMLButtonElement {
        playButton = h('button', { type: 'button', class: 'btn btn-secondary coach-btn coach-stage-play', on: { click: () => { if (countingDown() || waitingFrame) cancelCountdown(); else if (running) pause(); else start(); } } });
        syncPlay();
        return playButton;
    }
    function autoToggle(): HTMLButtonElement {
        return iconButton('auto', auto ? 'Modo automático ligado' : 'Modo automático desligado', () => {
            auto = !auto;
            setPref(autoKey, auto ? 'on' : 'off');
            render();
        }, auto);
    }
    /** Tela cheia (issue #29): só onde o navegador oferece (iPhone não); o ícone acompanha o estado real, inclusive quando a pessoa sai com Esc. */
    let fullscreenButton: HTMLButtonElement | null = null;
    const syncFullscreen = () => {
        if (!fullscreenButton) return;
        const on = !!document.fullscreenElement;
        fullscreenButton.replaceChildren(coachIcon(on ? 'compress' : 'expand', 22));
        const label = on ? 'Sair da tela cheia' : 'Tela cheia';
        fullscreenButton.setAttribute('aria-label', label); fullscreenButton.title = label; fullscreenButton.setAttribute('aria-pressed', String(on));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    const leaveFullscreen = () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => { /* Já saiu. */ }); };
    function fullscreenToggle(): HTMLButtonElement | null {
        if (!document.fullscreenEnabled) return null;
        fullscreenButton = iconButton('expand', 'Tela cheia', () => {
            if (document.fullscreenElement) leaveFullscreen();
            else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* Navegador recusou: segue na janela. */ });
        }, false);
        syncFullscreen();
        return fullscreenButton;
    }
    function layoutToggle(): HTMLButtonElement {
        return iconButton('layout', mode === 'stage' ? 'Ver em cards' : 'Ver em palco', () => {
            mode = mode === 'stage' ? 'cards' : 'stage';
            try { localStorage.setItem(stageKey, mode); } catch { /* Preferência só nesta sessão. */ }
            render();
        });
    }
    function repsField(exercise: typeof CATALOG[number]): HTMLElement | null {
        if (rest || exercise.tipo !== 'reps') return null;
        if (mode === 'cards') return label('Repetições realmente feitas', actual);
        actual.id = 'coach-reps-actual';
        const bump = (delta: number) => { actual.value = String(Math.min(1000, Math.max(0, (Number(actual.value) || 0) + delta))); actual.dispatchEvent(new Event('input')); };
        return h('div', { class: 'coach-stage-reps' }, h('label', { class: 'label', for: actual.id }, 'Repetições realmente feitas'),
            h('div', { class: 'coach-stepper' }, h('button', { type: 'button', 'aria-label': 'Uma repetição a menos', on: { click: () => bump(-1) } }, '−'),
                actual, h('button', { type: 'button', 'aria-label': 'Uma repetição a mais', on: { click: () => bump(1) } }, '+')));
    }

    function render() {
        closeCamera();
        cancelCountdown();
        cleanup();
        clear(body);
        stageHost = null;
        p.classList.add('coach-workout-active');
        p.classList.remove('coach-workout-done');
        p.classList.toggle('is-stage', mode === 'stage');
        const set = r!.sets[index];
        const exercise = getExercise(set.exerciseId)!;
        const upcoming = r!.sets[index + 1];
        const totalSeries = setSeries(set);
        // Personal (issue #33): apresenta o exercício e a posição certa uma vez por série (não a cada troca de layout ou câmera).
        const announceKey = rest ? '' : `${index}:${serie}`;
        if (announceKey && announceKey !== announced) {
            announced = announceKey;
            personal.preload([exerciseLine(exercise.nome), postureLine(exercise.id), PERSONAL.lastSeries, PERSONAL.enterFrame, PERSONAL.go]);
            personal.say(exerciseLine(exercise.nome));
            if (serie === 1) personal.say(postureLine(exercise.id));
            if (totalSeries > 1 && serie === totalSeries) personal.say(PERSONAL.lastSeries);
        }
        const nextName = rest ? (seriesPause ? exercise.nome : upcoming ? getExercise(upcoming.exerciseId)?.nome : null) : null;
        const seriesText = totalSeries > 1 ? 'Série ' + (rest && seriesPause ? serie + 1 : serie) + ' de ' + totalSeries : null;
        const lastSeries = serie >= totalSeries;
        const confirmLabel = rest ? (seriesPause ? 'Próxima série' : 'Próximo bloco') : lastSeries ? 'Confirmar bloco feito' : 'Série feita';
        const progressText = 'Bloco ' + (index + 1) + ' de ' + r!.sets.length;
        const progress = h('progress', { max: r!.sets.length, value: Math.min(r!.sets.length, index + (rest ? 1 : 0)), 'aria-label': 'Progresso da sessão' });
        count = h('div', { class: 'coach-timer', 'aria-live': 'off' }, clockText());
        actual = number(pendingReps, 0, 1000, () => actual.setCustomValidity(''));
        actual.addEventListener('input', () => {
            const value = actual.valueAsNumber;
            if (Number.isInteger(value) && value >= 0 && value <= 1000) { pendingReps = value; if (repsBig) repsBig.textContent = String(value); persist(); }
        });
        repsBig = null; stateChip = null;
        // Descanso com câmera (issue #36): a câmera fica aberta já no exercício que vem, com os gestos de Pausar e Pular.
        const restExercise = rest ? (seriesPause ? exercise : upcoming ? getExercise(upcoming.exerciseId) ?? null : null) : null;
        const camera = rest ? (restExercise && cameraEnabled ? workoutCamera(restExercise) : null) : workoutCamera(exercise);
        const showCamera = !!camera && camera.available && cameraEnabled;
        const restFigure = restExercise?.poseKeyframes ? avatar(restExercise, showCamera ? 150 : 220, true) : null;
        cameraAvailable = !!camera && camera.available;
        repsReached = false;
        const cleanups: Array<() => void> = [];
        cleanup = () => { for (const fn of cleanups) fn(); };
        const exit = h('div', { class: 'coach-workout-exit' },
            !rest || rewind ? button(totalSeries > 1 ? 'Refazer série' : 'Refazer bloco', redo) : null,
            !rest ? button('Pular bloco', () => advance(false)) : null,
            mode === 'cards' ? button('Encerrar treino', summary) : null,
            button('Senti dor — interromper', () => { pain = true; summary(); }));
        const actions = h('div', { class: 'coach-workout-actions' }, playToggle(),
            button(confirmLabel, () => advance(true), true));

        if (mode === 'stage') {
            const media = h('div', { class: 'coach-stage-media' });
            if (rest) {
                if (restFigure) cleanups.push(restFigure.destroy);
                const restBlock = h('div', { class: 'coach-stage-rest' + (showCamera ? ' is-overlay' : '') },
                    h('span', null, seriesPause ? 'A seguir, ' + seriesText!.toLocaleLowerCase('pt-BR') : 'A seguir'), h('strong', null, nextName ?? 'Fim da sessão'));
                if (showCamera) {
                    media.append(camera!.host, restBlock);
                    if (restFigure) media.append(h('div', { class: 'coach-stage-pip is-rest', 'aria-hidden': 'true' }, restFigure.el));
                } else {
                    if (restFigure) restBlock.prepend(restFigure.el);
                    media.append(restBlock);
                }
            } else if (showCamera) {
                media.append(camera!.host);
                if (exercise.poseKeyframes) {
                    const pip = avatar(exercise, 120, true);
                    cleanups.push(pip.destroy);
                    media.append(h('div', { class: 'coach-stage-pip', 'aria-hidden': 'true' }, pip.el));
                }
            } else if (exercise.poseKeyframes) {
                const figure = avatar(exercise, 420);
                cleanups.push(figure.destroy);
                media.append(figure.el);
            } else {
                media.append(h('p', null, exercise.instrucao));
            }
            // Barra enxuta (issue #34): só o que se usa com a mão no meio do treino; voz, automático e layout ficam no menu de ajustes.
            const menuPanel = h('div', { class: 'coach-stage-menu-panel', role: 'group', 'aria-label': 'Ajustes do treino', hidden: !menuOpen },
                h('div', { class: 'coach-stage-menu-row' }, voiceControl),
                h('div', { class: 'coach-stage-menu-row' }, autoToggle(), h('span', null, auto ? 'Automático ligado' : 'Automático desligado')),
                h('div', { class: 'coach-stage-menu-row' }, layoutToggle(), h('span', null, 'Ver em cards')));
            menuPanel.hidden = !menuOpen;
            const menuButton = iconButton('settings', 'Ajustes do treino', () => { menuOpen = !menuOpen; menuPanel.hidden = !menuOpen; menuButton.setAttribute('aria-expanded', String(menuOpen)); menuButton.setAttribute('aria-pressed', String(menuOpen)); }, menuOpen);
            menuButton.setAttribute('aria-expanded', String(menuOpen));
            const top = h('header', { class: 'coach-stage-top' },
                iconButton('close', 'Encerrar treino', summary),
                h('div', { class: 'coach-stage-progress' }, h('span', null, progressText), progress),
                h('div', { class: 'coach-stage-tools' }, camera?.toggle, camera?.swap, fullscreenToggle(), menuButton), menuPanel);
            // Espelho de academia (issue #42): com a câmera contando, o número gigante é a repetição e o relógio vira chip de estado.
            const mirror = showCamera && !rest;
            let readout: HTMLElement;
            if (mirror) {
                stateChip = h('div', { class: 'coach-mirror-state' }, h('i', { 'aria-hidden': 'true' }), h('span', null, ''), exercise.tipo === 'reps' ? count : null);
                if (exercise.tipo === 'reps') {
                    repsBig = h('strong', { class: 'coach-mirror-big' }, String(pendingReps));
                    const hero = h('button', { type: 'button', class: 'coach-mirror-hero', 'aria-label': 'Repetições contadas; toque para corrigir', on: { click: () => bottom.classList.toggle('show-stepper') } },
                        repsBig, h('small', null, set.reps ? `reps · meta ${set.reps}` : 'reps'));
                    readout = h('div', { class: 'coach-stage-readout is-mirror' }, hero, stateChip, repsField(exercise));
                } else {
                    readout = h('div', { class: 'coach-stage-readout is-mirror' }, h('div', { class: 'coach-stage-count' }, count, h('small', null, 'segundos')), stateChip);
                }
            } else {
                readout = h('div', { class: 'coach-stage-readout' },
                    h('div', { class: 'coach-stage-count' }, count, h('small', null, rest ? 'descanso' : countUp() ? 'tempo da série' : 'tempo do bloco')),
                    repsField(exercise));
            }
            const bottom: HTMLElement = h('footer', { class: 'coach-stage-bottom' },
                h('h2', { class: 'coach-stage-name' }, rest ? (seriesPause ? 'Pausa' : 'Descanso') : exercise.nome,
                    !rest && seriesText && !mirror ? h('span', { class: 'coach-stage-target' }, seriesText) : null,
                    !rest && set.reps && !mirror ? h('span', { class: 'coach-stage-target' }, 'meta ' + set.reps + ' reps') : null),
                rest ? null : h('p', { class: 'coach-stage-instruction' }, exercise.instrucao + (set.reps && totalSeries > 1 ? ' ' + EFFORT_CUE : '')),
                camera && cameraEnabled && !camera.available ? camera.host : null,
                readout, actions, exit);
            if (mirror) top.querySelector('.coach-stage-progress span')!.textContent = (seriesText ?? 'Bloco ' + (index + 1)) + ' · ' + exercise.nome;
            stageHost = h('section', { class: 'coach-stage' + (mirror ? ' is-mirror' : '') }, media,
                h('div', { class: 'coach-stage-shade is-top' }), h('div', { class: 'coach-stage-shade is-bottom' }), top, bottom);
            syncState();
            body.append(stageHost);
        } else {
            const hero = h('section', { class: 'coach-workout-hero' },
                h('div', { class: 'coach-workout-hero-heading' }, h('span', null, progressText + (seriesText ? ', ' + seriesText.toLocaleLowerCase('pt-BR') : '')),
                    h('div', { class: 'coach-workout-hero-tools' }, voiceControl, autoToggle(), layoutToggle())),
                h('h2', null, rest ? (seriesPause ? 'Pausa' : 'Descanso') : exercise.nome), progress);
            const timerCard = h('section', { class: 'card coach-workout-timing' },
                h('div', { class: 'coach-workout-card-title' }, coachIcon('clock'), h('h3', null, rest ? 'Tempo de descanso' : countUp() ? 'Tempo da série' : 'Tempo do bloco')),
                count, repsField(exercise));
            stageHost = timerCard;
            let movement: HTMLElement;
            if (rest) {
                if (restFigure) cleanups.push(restFigure.destroy);
                movement = h('section', { class: 'card coach-workout-movement' },
                    h('div', { class: 'coach-workout-card-title' }, coachIcon('library'), h('h3', null, 'Próximo exercício')),
                    h('strong', null, nextName ?? 'Fim da sessão'), restFigure?.el, camera?.host);
            } else {
                const figure = exercise.poseKeyframes ? avatar(exercise, 230) : null;
                if (figure) cleanups.push(figure.destroy);
                movement = h('section', { class: 'card coach-workout-movement' },
                    h('div', { class: 'coach-workout-card-title' }, coachIcon('library'), h('h3', null, figure ? 'Demonstração' : 'Como executar'),
                        set.reps ? h('span', { class: 'coach-detail-tag' }, 'Meta: ' + set.reps + ' reps') : null),
                    figure?.el, text(exercise.instrucao + (set.reps && totalSeries > 1 ? ' ' + EFFORT_CUE : '')), camera?.toggle, camera?.swap, camera?.host);
            }
            body.append(hero, h('div', { class: 'coach-workout-grid' }, timerCard, movement), exit, actions);
        }
        root.scrollTop = 0;
        // Modo automático: cada bloco começa pela contagem e cada descanso já corre. Depois de retomar um treino, espera o primeiro toque.
        if (auto && autoReady && remaining > 0) start();
        autoReady = true;
    }
    if (inSummary) summary(); else render();
    persist();
    window.addEventListener('pagehide', persist);
    return () => { window.removeEventListener('pagehide', persist); document.removeEventListener('fullscreenchange', syncFullscreen); leaveFullscreen(); stop();cancelCountdown();clearHold();closeCamera();persist();cleanup();personal.stop();try{window.speechSynthesis?.cancel();}catch{} };
}
export function progressScreen(root: HTMLElement): void {
    // Evolução (issue #39): resumo, mapa do ciclo, semanas, recordes com data, conquistas e medidas com gráfico.
    const p = page(root, 'Evolução');
    p.classList.add('coach-progress-page');
    const { plan, archives, metrics } = loadCoach();
    if (!plan) { p.append(h('section', { class: 'card coach-stack' }, text('Sua evolução aparece aqui depois que você ativar um plano.'), button('Criar meu plano', () => navigate('/coach/perfil'), true))); return; }
    const today = dayKey(Date.now());
    const cells = cycleCells(plan, today);
    const results = plan.days.filter(d => d.result).map(d => d.result!);
    const total = plan.days.filter(d => d.routine).length;
    const complete = plan.days.filter(d => d.status === 'completed').length;
    const partial = plan.days.filter(d => d.status === 'partial').length;
    const reps = results.reduce((a, r) => a + r.reps, 0);
    const mins = Math.round(results.reduce((a, r) => a + r.seconds, 0) / 60);
    const run = streak(plan, today);
    const stat = (value: string | number, name: string) => h('div', { class: 'coach-progress-stat' }, h('strong', null, String(value)), h('span', null, name));
    p.append(h('section', { class: 'card coach-progress-summary' },
        h('div', { class: 'coach-progress-headline' }, h('h2', { class: 'h1' }, `${complete}/${total}`), text('sessões concluídas no ciclo')),
        h('progress', { max: total || 1, value: complete, 'aria-label': 'Sessões concluídas' }),
        h('div', { class: 'coach-progress-stats' }, stat(reps, 'reps registradas'), stat(mins + ' min', 'tempo ativo'), stat(run, run === 1 ? 'sessão seguida' : 'sessões seguidas'), partial ? stat(partial, 'parciais') : null)));
    if (!results.length) {
        const nextDay = plan.days.find(d => trainWindow(plan, d, today));
        p.append(h('section', { class: 'card coach-progress-empty' }, h('strong', null, 'Seu primeiro treino ainda não foi registrado.'),
            text(nextDay ? `${dateLabel(nextDay.date)} · ${nextDay.routine!.title}, ${Math.ceil(duration(nextDay.routine!) / 60)} min. Depois dele, o mapa, as semanas e os recordes começam a preencher.` : 'Quando o próximo treino do ciclo for feito, o mapa, as semanas e os recordes começam a preencher.'),
            nextDay ? button('Abrir treino', () => navigate('/coach/dia/' + nextDay.id), true) : null));
    }
    const STATE_LABEL: Record<CellState, string> = { done: 'feito', partial: 'parcial', missed: 'perdido', today: 'hoje', planned: 'planejado', rest: 'descanso', future: 'descanso' };
    const first = localDate(plan.days[0].date).getDay();
    const cellText = (c: typeof cells[number]) => `${dateLabel(c.date)}: ${STATE_LABEL[c.state]}${c.reps ? `, ${c.reps} reps` : ''}`;
    p.append(h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Mapa do ciclo'),
        h('div', { class: 'coach-cycle-grid', role: 'list', 'aria-label': 'Dias do ciclo' },
            ...cells.map((c, i) => h('button', { type: 'button', role: 'listitem', class: 'coach-cycle-cell is-' + c.state, style: i === 0 ? 'grid-column-start:' + (first + 1) : undefined,
                title: cellText(c), 'aria-label': cellText(c), on: { click: () => navigate('/coach/dia/' + c.id) } }, c.state === 'today' ? h('span', null, String(localDate(c.date).getDate())) : null))),
        h('div', { class: 'coach-cycle-legend' }, ...(['done', 'partial', 'missed', 'planned', 'rest'] as CellState[]).map(st => h('span', null, h('i', { class: 'coach-cycle-cell is-' + st, 'aria-hidden': 'true' }), STATE_LABEL[st])))));
    const weeks = weeklyTotals(plan);
    const maxReps = Math.max(1, ...weeks.map(w => w.reps));
    const W = 320, H = 120, pad = 8, bw = (W - pad * 2) / Math.max(1, weeks.length);
    const bars = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'coach-week-bars', role: 'img', 'aria-label': 'Repetições por semana' },
        ...weeks.flatMap((w, i) => { const bh = Math.round((w.reps / maxReps) * (H - 40)); const x = pad + i * bw; return [
            s('rect', { x: x + bw * .18, y: H - 24 - bh, width: bw * .64, height: Math.max(bh, w.reps ? 2 : 0), rx: 6, class: 'coach-week-bar' + (w.done ? '' : ' is-empty') }),
            s('text', { x: x + bw / 2, y: H - 28 - bh, 'text-anchor': 'middle', class: 'coach-week-value' }, w.reps ? String(w.reps) : ''),
            s('text', { x: x + bw / 2, y: H - 8, 'text-anchor': 'middle', class: 'coach-week-label' }, w.label)]; }));
    p.append(h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Por semana'), bars,
        h('ul', { class: 'coach-week-list' }, ...weeks.map(w => h('li', null, h('strong', null, w.label), h('span', null, `${w.done}/${w.planned} sessões · ${w.reps} reps · ${w.minutes} min`))))));
    const best = records([...(archives ?? []), plan]).slice(0, 8);
    p.append(h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Recordes por exercício'),
        best.length ? h('ul', { class: 'coach-record-list' }, ...best.map(r => { const e = getExercise(r.exerciseId); const value = e?.tipo === 'tempo' || (!r.reps && r.seconds) ? fmtClock(r.seconds) : `${r.reps} reps`; return h('li', null, h('strong', null, e?.nome ?? r.exerciseId), h('span', null, `${value} · ${agoLabel(r.date, today)}`)); }))
            : text('Os recordes aparecem depois do primeiro treino registrado.')));
    if (archives?.length) p.append(h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Ciclos anteriores'),
        ...archives.map(c => text(`${dateLabel(c.profile.start)} · ${c.days.filter(d => d.status === 'completed').length}/${c.days.filter(d => d.routine).length} sessões concluídas`))));
    const badges: ReadonlyArray<readonly [boolean, string]> = [[complete > 0, 'Primeiro treino'], [complete >= 3, 'Três sessões'], [run >= 3, 'Três seguidas'], [complete >= 10, 'Dez sessões'], [total > 0 && complete >= total, 'Ciclo completo']];
    p.append(h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Conquistas'),
        h('div', { class: 'coach-badges' }, ...badges.map(([got, name]) => h('span', { class: 'coach-badge' + (got ? ' is-got' : '') }, got ? '✓ ' + name : name)))));
    const series = metricSeries(metrics);
    const chart = (pts: MetricPoint[], unit: string, name: string) => pts.length < 2 ? null : h('div', { class: 'coach-metric-chart' }, h('span', { class: 'label' }, `${name}: ${pts[0].value} → ${pts[pts.length - 1].value} ${unit}`),
        s('svg', { viewBox: '0 0 320 80', role: 'img', 'aria-label': name }, s('polyline', { points: linePoints(pts, 320, 80), fill: 'none', class: 'coach-metric-line' })));
    const weight = number(0, 0, 400, () => {}), waist = number(0, 0, 300, () => {});
    weight.value = ''; waist.value = ''; weight.placeholder = 'kg'; waist.placeholder = 'cm';
    p.append(h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Medidas opcionais'),
        chart(series.weight, 'kg', 'Peso'), chart(series.waist, 'cm', 'Cintura'),
        ...(metrics ?? []).slice(-5).reverse().map(m => text(`${dateLabel(m.date)}: ${m.weight ? m.weight + ' kg' : ''}${m.weight && m.waist ? ' · ' : ''}${m.waist ? m.waist + ' cm' : ''}`)),
        h('div', { class: 'coach-grid' }, label('Peso (kg)', weight), label('Cintura (cm)', waist)),
        button('Registrar medidas', () => { const w = weight.valueAsNumber, c = waist.valueAsNumber; if (!(w > 0 && w <= 400) && !(c > 0 && c <= 300)) return; const current = loadCoach(); saveCoach({ ...current, metrics: [...(current.metrics ?? []), { date: today, ...(w > 0 && w <= 400 ? { weight: w } : {}), ...(c > 0 && c <= 300 ? { waist: c } : {}) }] }); navigate('/coach/evolucao'); })));
}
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
} }), msg, h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Câmera'),
        check('Estimativa de movimento', estimateEnabled(), value => setEstimateEnabled(value)),
        text('Ligada, a câmera avalia assim que as articulações do movimento aparecem, mesmo sem o corpo inteiro na imagem. Serve para ficar mais perto do aparelho; a contagem fica menos precisa e o boneco avisa em verde-limão.')),
    // Personal (issue #33): voz pré-gravada que apresenta o exercício, corrige a posição e incentiva.
    h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Personal'),
        h('fieldset', { class: 'coach-stack coach-radios' }, h('legend', { class: 'label' }, 'Voz do personal'),
            ...(Object.keys(PERSONAL_LABEL) as PersonalVoice[]).map(value => { const input = h('input', { type: 'radio', name: 'personal-voice', value, checked: personalVoice() === value, on: { change: () => { if (input.checked) setPersonalVoice(value); } } }); return h('label', { class: 'coach-check' }, input, PERSONAL_LABEL[value]); })),
        text('Ligado, o personal apresenta cada exercício e a posição certa, conta a entrada, corrige a repetição rasa e incentiva na reta final. Vozes sintéticas geradas com Higgs Audio (Boson AI); sem internet, a frase que ainda não foi baixada sai na voz do navegador.')),
    h('section', { class: 'card coach-stack' }, h('h2', { class: 'h2' }, 'Detectores de câmera'), text('Teste cada movimento com a câmera ligada e registre se a contagem funcionou.'), button('Testar detectores', () => navigate('/coach/lab'))), offlineSettings()); }
