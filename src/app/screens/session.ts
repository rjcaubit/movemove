import { assessFrame } from '../coach/assessment.ts';
import { avatar } from '../coach/avatar.ts';
import { finishCoach } from '../coach/store.ts';
import { h, clear, icon, ring, COLORS } from '../ui/dom.ts';
import { navigate } from '../router.ts';
import { appState, type ChallengeSpec } from '../state.ts';
import { CameraView } from '../ui/cameraView.ts';
import { createFigure } from '../ui/figure.ts';
import { getPoseRuntime } from '../../pose/runtime.ts';
import { detectIssueFor, FramingStabilizer, type FramingIssue, type FramingMode } from '../../pose/bodyFraming.ts';
import type { PoseFrame } from '../../pose/types.ts';
import { angleKindFor, focusAngles, type JointAngle } from '../../pose/jointAngles.ts';
import { blockCards } from '../ui/blockDetail.ts';
import { DETECTORS, HOLD_DETECTORS, type HoldDetector, type RepDetector } from '../../game/systems/exerciseRepDetectors.ts';
import { getExercise, type Exercise } from '../services/catalog.ts';
import { CHALLENGE_MIN_AMPLITUDE, SessionRunner, summarize, type SessionConfig } from '../services/sessionRunner.ts';
import { Coach } from '../services/coach.ts';
import { ISSUE_TEXT, LINES, blockIntro, restNext, exerciseLines, generalLines } from '../services/voiceLines.ts';
import { voicePack } from '../services/voicePack.ts';
import { fmtClock, fmtClock2 } from '../services/format.ts';
import { loadPrefs, saveLastWorkout, savePrefs } from '../services/prefs.ts';
import { PoseDetector } from '../../pose/poseDetector.ts';
import { addHistory } from '../services/history.ts';
import { workoutTitle } from '../services/generateWorkout.ts';
import {
  challengeId, challengeShortLabel, compareMarks, formatMark, markFromRunner, optionsToTarget,
  recordMark, sessionForChallenge, upsertChallenge,
} from '../services/challenges.ts';

type Stage = 'prepare' | 'countdown' | 'run';
type ViewKey = 'prepare' | 'rest' | 'run' | 'run-land';


const COUNTDOWN_MS = 3000;
const LANDSCAPE_MQ = '(min-width: 1024px), (orientation: landscape) and (min-width: 700px)';

/** Nome amigável pra câmera a partir do label do sistema. */
export function cameraName(label: string, i: number): { name: string; hint: string } {
  const l = label.toLowerCase();
  const back = /back|rear|traseira|environment|facing back/.test(l);
  const front = /front|frontal|user|facing front|facetime/.test(l);
  const ultra = /ultra|0[.,]5|grande[- ]angular/.test(l);
  const tele = /tele/.test(l);
  let name = back ? 'Traseira' : front ? 'Frontal' : `Câmera ${i + 1}`;
  if (ultra) name += ' ultra-angular';
  else if (tele) name += ' zoom';
  const hint = ultra ? 'Mais aberta: cabe o corpo inteiro mais perto' : back ? 'Você não se vê na tela; siga a voz' : '';
  return { name, hint };
}

function isDebug(): boolean {
  try { return new URLSearchParams(location.search).get('debug') === '1'; } catch { return false; }
}

function cameraErrorText(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError') return 'Você bloqueou a câmera. Libere o acesso nas configurações do navegador e tente de novo.';
    if (err.name === 'NotFoundError' || err.name === 'OverconstrainedError') return 'Não encontramos uma câmera neste aparelho.';
    if (err.name === 'SecurityError') return 'A câmera só funciona em conexão segura (https).';
  }
  return 'Não deu pra ligar a câmera agora. Confira a conexão e tente de novo.';
}

export function sessionScreen(root: HTMLElement): () => void {
  const req = appState.session;
  if (!req) { queueMicrotask(() => navigate('/', true)); return () => {}; }

  const isChallenge = req.kind === 'challenge';
  const spec: ChallengeSpec | null = req.kind === 'challenge' ? req.spec : null;
  const config: SessionConfig = req.kind === 'workout'
    ? { blocks: req.workout.blocks, restMs: req.workout.restMs }
    : sessionForChallenge(req.spec);
  const runner = new SessionRunner(config);
  const runtime = getPoseRuntime();
  const prefs = loadPrefs();
  const coach = new Coach(prefs.voz);
  const debug = isDebug();
  const cam = new CameraView();
  const stabilizer = new FramingStabilizer(1500);
  const mq = window.matchMedia(LANDSCAPE_MQ);

  let stage: Stage = 'prepare';
  let framingMode: FramingMode = modeFor(0);
  let countdownStart = 0;
  let lastIssue: FramingIssue | 'init' = 'init';
  let lastIssueSpokenAt = 0;
  let stability = 0;
  let cameraFailed = false;
  let disposed = false;
  let finishing = false;
  let endingEarly = false;
  let overlay: HTMLElement | null = null;
  let repDet: RepDetector | null = null;
  let holdDet: HoldDetector | null = null;
  let lastRepAmp: number | null = null;
  let lastRepCounted = true;
  let lastRepAt = 0;
  let everHeld = false;
  let wasHolding = false;
  let viewKey: ViewKey | null = null;
  let figures: {destroy:()=>void}[] = [];
  const coachSession=req.kind==='workout'?req.coach:undefined;
  const assessments=new Map<number,{confidence:number;coverage:number;n:number}>();
  let frameUsable=true; let latestFrameAt=0;
  let refs: Record<string, HTMLElement | SVGElement> = {};
  let ringCtl: ReturnType<typeof ring> | null = null;
  let rafId: number | null = null;
  let debugHold = false;
  /** Ângulos ao vivo das articulações-foco (suavizados), pra etiqueta na câmera. */
  let liveAngles: JointAngle[] = [];
  const smoothDeg = new Map<number, number>();

  const shell = h('div', { class: 'sess' });
  root.append(shell);

  function exAt(i: number): Exercise | undefined {
    const b = config.blocks[i];
    return b ? getExercise(b.exerciseId) : undefined;
  }
  function modeFor(i: number): FramingMode {
    return exAt(i)?.camera === 'lateral' ? 'floor' : 'standing';
  }

  // ---------------------------------------------------------------- câmera
  const camOpts = (deviceId: string): { wide: boolean; portrait: boolean; deviceId?: string } =>
    ({ wide: true, portrait: window.innerHeight > window.innerWidth, deviceId: deviceId || undefined });
  let mirrored = true;
  const onCameraReady = (): void => {
    if (disposed) return;
    cam.attach(runtime.video.srcObject as MediaStream | null);
    const active = runtime.detector.activeCamera();
    mirrored = active?.front ?? true;
    cam.setMirrored(mirrored);
  };
  const startCamera = (): void => {
    cameraFailed = false;
    runtime.ensureStarted(undefined, camOpts(prefs.cameraId))
      .then(onCameraReady)
      .catch((err) => {
        if (disposed) return;
        cameraFailed = true;
        showCameraError(err);
      });
  };

  const unsubFrame = runtime.onFrame((f) => onFrame(f));

  function onFrame(f: PoseFrame): void {
    cam.setFrame(f);
    if (stage === 'prepare') { handlePrepare(f); return; }
    if (stage !== 'run' || runner.phase !== 'exercise' || runner.paused) return;
    if(coachSession){const det=holdDet??repDet;const a=assessFrame(f,det?.focusJoints??[]);latestFrameAt=performance.now();frameUsable=a.usable;const prev=assessments.get(runner.index)??{confidence:0,coverage:0,n:0};prev.confidence+=a.confidence;prev.coverage+=a.coverage;prev.n++;assessments.set(runner.index,prev);if(!a.usable){runner.hold(false,0);return;}}
    if (holdDet) {
      const holding = holdDet.process(f);
      applyHold(holding, holdDet.liveAmplitude);
      trackAngles(f, holdDet.focusJoints);
      runner.sample(holdDet.liveAmplitude * 100, 'pct', 'Alinhamento');
    } else if (repDet) {
      const done = repDet.process(f);
      trackAngles(f, repDet.focusJoints);
      const kind = angleKindFor(repDet.focusJoints);
      if (!kind) runner.sample(repDet.liveAmplitude * 100, 'pct', 'Amplitude do movimento');
      else if (liveAngles.length) runner.sample(liveAngles.reduce((a, x) => a + x.deg, 0) / liveAngles.length, 'deg', `Ângulo do ${kind}`);
      if (done) onRep(repDet.lastAmplitude);
    }
  }

  function trackAngles(f: PoseFrame, focus: readonly number[]): void {
    liveAngles = focusAngles(f, focus).map((a) => {
      const prev = smoothDeg.get(a.joint);
      const deg = prev === undefined ? a.deg : prev + (a.deg - prev) * 0.4;
      smoothDeg.set(a.joint, deg);
      return { joint: a.joint, deg };
    });
  }

  function handlePrepare(f: PoseFrame): void {
    let issue = detectIssueFor(framingMode, f, cam.visibleRect());
    // Sem espelho (câmera traseira), esquerda/direita da tela invertem pra pessoa.
    if (!mirrored && (issue === 'offLeft' || issue === 'offRight')) issue = issue === 'offLeft' ? 'offRight' : 'offLeft';
    const now = performance.now();
    stability = stabilizer.update(issue, now);
    if (issue !== lastIssue) {
      lastIssue = issue;
      if (issue && now - lastIssueSpokenAt > 2500) {
        coach.hint(ISSUE_TEXT[issue]);
        lastIssueSpokenAt = now;
      }
    }
    if (stability >= 1) beginCountdown();
  }

  function beginCountdown(): void {
    if (stage !== 'prepare') return;
    stage = 'countdown';
    countdownStart = performance.now();
    coach.say(LINES.start);
  }

  // ---------------------------------------------------------------- blocos
  function setupBlock(): void {
    const ex = exAt(runner.index);
    repDet = null;
    holdDet = null;
    lastRepAmp = null;
    lastRepCounted = true;
    everHeld = false;
    wasHolding = false;
    liveAngles = [];
    smoothDeg.clear();
    if (!ex) return;
    if (ex.tipo === 'tempo') holdDet = (HOLD_DETECTORS[ex.detector] ?? HOLD_DETECTORS.plank)();
    else repDet = (DETECTORS[ex.detector] ?? DETECTORS.squat)();
  }

  function announceBlock(): void {
    const ex = exAt(runner.index);
    if (!ex) return;
    coach.say(blockIntro(ex));
  }

  function onRep(amplitude: number): void {
    const rec = runner.rep(amplitude);
    if (!rec) return;
    lastRepAmp = amplitude;
    lastRepCounted = rec.counted;
    lastRepAt = performance.now();
    const ex = exAt(runner.index);
    if (!ex) return;
    const good = amplitude >= CHALLENGE_MIN_AMPLITUDE;
    coach.onRep(good ? 'good' : 'shallow', good ? ex.dicas.bom : ex.dicas.raso, lastRepAt);
    const big = refs.count as HTMLElement | undefined;
    if (big) { big.classList.remove('pop'); void big.getBoundingClientRect(); big.classList.add('pop'); }
  }

  function applyHold(holding: boolean, quality: number): void {
    runner.hold(holding, quality);
    if (holding) everHeld = true;
    if (wasHolding && !holding) {
      const ex = exAt(runner.index);
      if (ex) coach.onRep('shallow', ex.dicas.raso, performance.now());
    }
    wasHolding = holding;
  }

  runner.on((e) => {
    if (e.type === 'phase' && e.phase === 'rest') {
      const next = exAt(runner.index + 1);
      if (next) coach.say(restNext(next));
      repDet = null; holdDet = null;
      liveAngles = [];
    } else if (e.type === 'phase' && e.phase === 'exercise') {
      setupBlock();
      const mode = modeFor(runner.index);
      if (mode !== framingMode) {
        // Muda o posicionamento da câmera (ex: exercícios no chão): nova preparação.
        framingMode = mode;
        stage = 'prepare';
        stabilizer.reset();
        lastIssue = 'init';
        runner.pause();
        coach.say(mode === 'floor' ? LINES.toFloor : LINES.toStanding);
      } else {
        announceBlock();
      }
    } else if (e.type === 'done') {
      finish(endingEarly);
    }
  });

  // ---------------------------------------------------------------- fim
  function finish(aborted: boolean): void {
    if (disposed || finishing) return;
    finishing = true;
    const summary = summarize(runner);
    const hadActivity = summary.totalReps > 0 || runner.results.some((r) => r.holdMs > 0);
    coach.say(aborted ? LINES.aborted : isChallenge ? LINES.challengeDone : LINES.workoutDone);
    if (req!.kind === 'workout') {
      if (aborted && !hadActivity) { navigate('/', true); return; }
      const w = req!.workout;
      if (req!.coach) {
        const completed = runner.results.filter((b,i) => !b.skipped && (w.blocks[i].targetReps !== undefined ? b.reps >= w.blocks[i].targetReps! : b.holdMs >= w.blocks[i].durationMs * 0.9)).length;
        finishCoach(req!.coach.planId, req!.coach.dayId, { source: 'camera', completed: aborted ? Math.min(completed, Math.max(0, runner.results.length - 1)) : completed, total: runner.results.length, reps: summary.totalReps, seconds: Math.round(summary.durationMs / 1000), at: Date.now(),blocks:runner.results.map((b,i)=>{const a=assessments.get(i);return{exerciseId:b.exerciseId,reps:b.reps,seconds:Math.round(b.activeMs/1000),completed:!b.skipped&&(w.blocks[i].targetReps!==undefined?b.reps>=w.blocks[i].targetReps!:b.holdMs>=w.blocks[i].durationMs*.9),...(a&&a.n?{confidence:a.confidence/a.n,coverage:a.coverage/a.n,...(a.coverage/a.n>=.75?{amplitude:b.amplitude}:{})}:{})};}) });
      }
      const at = Date.now();
      if (!req!.coach) saveLastWorkout(w);
      addHistory({
        id: `h${at.toString(36)}`, kind: 'treino', at, title: workoutTitle(w.options),
        durationMs: summary.durationMs, reps: summary.totalReps, amplitude: summary.amplitude, options: w.options,measurementSource:'camera', ...(req?.coach ? { coachOrigin: 'cycle' as const } : {}),
        blocks: summary.blocks.map((b) => ({ exerciseId: b.exerciseId, reps: b.reps, holdMs: b.holdMs, amplitude: b.amplitude, skipped: b.skipped })),
      });
      // Marca do desafio "treino inteiro" (só reps com boa amplitude).
      if (!aborted && !req!.coach) recordMark({ exercicio: 'treino', modo: 'treino_total', alvo: optionsToTarget(w.options, w.seed) }, summary.validReps);
      appState.lastWorkoutOutcome = { workout: w, summary, at, coach: !!req!.coach,coachRef:req!.coach };
      navigate('/resumo', true);
      return;
    }
    // Desafio
    const r = req as Extract<typeof req, { kind: 'challenge' }>;
    const marca = aborted && r.spec.modo !== 'max_reps' && r.spec.modo !== 'segurar' ? null : markFromRunner(r.spec.modo, runner);
    const isRecord = marca !== null && recordMark(r.spec, marca);
    const at = Date.now();
    if (marca !== null) {
      let resultLabel = isRecord ? 'recorde pessoal' : 'sua marca';
      if (r.incoming) {
        const cmp = compareMarks(r.spec.modo, marca, r.incoming.marca);
        resultLabel = cmp > 0 ? `venceu ${r.incoming.nome}` : cmp < 0 ? `perdeu pra ${r.incoming.nome}` : `empatou com ${r.incoming.nome}`;
      }
      addHistory({
        id: `h${at.toString(36)}`, kind: 'desafio', at, title: `Desafio · ${challengeShortLabel(r.spec)}`,
        durationMs: summary.durationMs, reps: summary.totalReps, amplitude: summary.amplitude,
        resultLabel, markLabel: formatMark(r.spec.modo, marca), record: isRecord,
      });
    }
    if (r.incoming) {
      upsertChallenge({ id: challengeId(r.incoming, 'recebido'), dir: 'recebido', at, payload: r.incoming, minhaMarca: marca ?? undefined });
    }
    appState.challengeOutcome = { spec: r.spec, incoming: r.incoming, marca, record: isRecord, summary };
    if (r.purpose === 'mark') { appState.challengeDraft = r.spec; navigate('/desafios/novo', true); }
    else navigate('/desafio-resultado', true);
  }

  // ---------------------------------------------------------------- overlays
  function closeOverlay(): void { overlay?.remove(); overlay = null; }

  function showPause(exit = false): void {
    if (overlay) return;
    runner.pause();
    const endLabel = isChallenge ? 'Encerrar desafio' : 'Encerrar treino';
    const resume = h('button', { class: `btn ${exit ? 'btn-secondary' : 'btn-primary'}`, style: exit ? 'border:1px solid var(--mm-line)' : '', on: { click: () => { closeOverlay(); runner.resume(); } } }, 'Continuar');
    const end = h('button', { class: `btn ${exit ? 'btn-primary' : 'btn-secondary'}`, style: exit ? '' : 'border:1px solid var(--mm-line)', on: { click: () => { closeOverlay(); endingEarly = true; runner.finish(); finish(true); } } }, endLabel);
    overlay = h('div', { class: 'overlay' },
      h('div', { class: 'sheet' },
        h('div', { class: 'h2' }, exit ? (isChallenge ? 'Sair do desafio?' : 'Sair do treino?') : 'Pausado'),
        h('div', { class: 'body' }, exit
          ? 'O que você já fez fica salvo no resumo.'
          : isChallenge ? 'O tempo do desafio está parado.' : 'Respira. O treino continua de onde parou.'),
        ...(exit ? [end, resume] : [resume, end]),
      ));
    shell.append(overlay);
  }

  function showCameraError(err: unknown): void {
    closeOverlay();
    overlay = h('div', { class: 'overlay' },
      h('div', { class: 'sheet' },
        h('div', { class: 'h2' }, 'Câmera indisponível'),
        h('div', { class: 'body' }, cameraErrorText(err)),
        h('button', { class: 'btn btn-primary', on: { click: () => { closeOverlay(); startCamera(); } } }, 'Tentar de novo'),
        coachSession?h('button',{class:'btn btn-secondary',on:{click:()=>navigate(`/coach/treino/${coachSession.dayId}`,true)}},'Continuar sem câmera'):null,
        debug ? h('button', { class: 'btn btn-secondary', style: 'border:1px solid var(--mm-line)', on: { click: () => { closeOverlay(); beginCountdown(); } } }, 'Continuar sem câmera (debug)') : null,
        h('button', { class: 'btn btn-ghost', on: { click: () => navigate(isChallenge ? '/desafios' : '/', true) } }, 'Voltar'),
      ));
    shell.append(overlay);
  }

  // ---------------------------------------------------------------- views
  function currentViewKey(): ViewKey {
    if (stage !== 'run') return 'prepare';
    if (runner.phase === 'rest') return 'rest';
    return mq.matches ? 'run-land' : 'run';
  }

  function mountView(key: ViewKey): void {
    for (const f of figures) f.destroy();
    figures = [];
    refs = {};
    ringCtl = null;
    const keepOverlay = overlay;
    clear(shell);
    shell.className = `sess${key === 'run-land' ? ' land' : ''}`;
    if (key === 'prepare') buildPrepare();
    else if (key === 'rest') buildRest();
    else if (key === 'run') buildRun();
    else buildRunLand();
    if (keepOverlay) shell.append(keepOverlay);
    viewKey = key;
  }

  function buildPrepare(): void {
    const floor = framingMode === 'floor';
    cam.el.className = 'cam';
    refs.outline = h('div', { class: `prep-outline${floor ? ' floor' : ''}` });
    refs.pill = h('div', { class: 'pill neutral' }, 'Ligando a câmera…');
    refs.dots = h('div', { class: 'dots' }, h('div'), h('div'), h('div'));
    refs.countdown = h('div', { class: 'countdown' });
    shell.append(
      cam.el,
      refs.outline,
      h('div', { class: 'prep-head' },
        h('div', { class: 't' }, floor ? 'Câmera baixa, de lado' : 'Entre no contorno'),
        h('div', { class: 'sub' }, floor
          ? 'Apoie o celular no chão, a uns 2 metros, de lado pra você. Corpo inteiro na tela.'
          : 'Corpo inteiro visível, da cabeça aos pés.'),
      ),
      h('div', { class: 'prep-mid' }, refs.pill, refs.dots),
      h('div', { class: 'prep-foot' },
        h('div', { style: 'display:flex;flex-direction:column;gap:10px;align-items:flex-start' },
          h('div', { style: 'display:flex;gap:8px' },
            h('button', { class: 'fit-btn', on: { click: () => { void showCameraPicker(); } } }, 'Câmera'),
            fitToggle('fit-btn')),
          h('span', null, 'Começa sozinho quando a posição estiver boa')),
        h('button', { class: 'icon-btn glass', 'aria-label': 'Fechar', on: { click: () => (runner.index > 0 || runner.totalActiveMs > 0 ? showPause(true) : navigate(isChallenge ? '/desafios' : '/')) } }, icon.close()),
      ),
      refs.countdown,
    );
  }

  function buildRest(): void {
    const next = exAt(runner.index + 1);
    const cur = exAt(runner.index);
    const done = runner.result;
    const fig = createFigure(next?.poseKeyframes ?? 'squat', { size: 84, color: '#ffffff' });
    figures.push(fig);
    refs.big = h('div', { class: 'rest-clock' });
    const changesCamera = !!next && !!cur && next.camera !== cur.camera;
    shell.append(h('div', { class: 'rest sum-dark' },
      h('div', { class: 'sum-head' },
        h('div', { class: 'sum-col' },
          h('div', { class: 'sum-eyebrow' }, `${runner.index + 1} de ${config.blocks.length} · ${cur?.nome ?? ''}`),
          h('div', { class: 'sum-h1' }, 'Resumo da série')),
        h('div', { class: 'sum-col', style: 'align-items:flex-end' }, h('div', { class: 'st-sub' }, 'Descanso'), refs.big)),
      ...(done ? blockCards(done, cur, runner.block?.targetReps) : []),
      h('div', { class: 'st-card rest-next' },
        fig.el,
        h('div', { class: 'sum-col', style: 'min-width:0' },
          h('div', { class: 'st-label' }, `A seguir · ${runner.index + 2} de ${config.blocks.length}`),
          h('div', { class: 'st-title' }, next?.nome ?? ''),
          h('div', { class: 'st-sub' }, next?.instrucao ?? ''))),
      changesCamera ? h('div', { class: 'note' }, next!.camera === 'lateral'
        ? 'O próximo é no chão: apoie o celular baixo, de lado pra você.'
        : 'O próximo é em pé: volte a câmera pra frente, corpo inteiro na tela.') : null,
      h('div', { class: 'rest-foot' },
        h('button', { class: 'btn btn-line', on: { click: () => showPause(true) } }, 'Encerrar treino'),
        h('button', { class: 'btn btn-cyan', on: { click: () => runner.skip() } }, 'Próximo exercício')),
    ));
  }

  function runTexts(): { name: string; meta: string; chip: string } {
    const ex = exAt(runner.index);
    const n = config.blocks.length;
    let meta: string;
    if (spec?.modo === 'reps_tempo' || spec?.modo === 'segurar') meta = `Desafio · ${fmtClock(runner.phaseElapsed)}`;
    else if (spec?.modo === 'max_reps') meta = `Desafio · ${fmtClock2(runner.phaseRemainingMs)} restantes`;
    else meta = `${runner.index + 1} de ${n} · ${fmtClock2(runner.totalRemainingMs)} restantes`;
    return { name: ex?.nome ?? '', meta, chip: isChallenge ? `Desafio · ${ex?.nome ?? ''}` : `${runner.index + 1} de ${n} · ${ex?.nome ?? ''}` };
  }

  function actionBtn(label: string, ic: SVGSVGElement, onClick: () => void, iconAfter = false): HTMLElement {
    return h('button', { class: 'r-act', on: { click: onClick } }, iconAfter ? label : ic, iconAfter ? ic : label);
  }

  function buildRun(): void {
    const ex = exAt(runner.index);
    cam.el.className = 'cam';
    // Boneco pequeno no canto, pra pessoa espelhar o movimento.
    const fig = coachSession&&ex?avatar(ex,100,true):createFigure(ex?.poseKeyframes ?? 'squat', { size: 76 });
    figures.push(fig);
    refs.meta = h('div', { class: 'r-meta' });
    refs.chip = h('div', { class: 'r-chip' });
    refs.segs = h('div', { class: 'segs' }, ...config.blocks.map(() => h('div')));
    refs.state = h('span');
    refs.count = h('div', { class: 'big' });
    refs.of = h('div', { class: 'of' });
    refs.cue = h('div', { class: 't' });
    refs.cueSub = h('div', { class: 'sub' });
    shell.append(
      cam.el,
      h('div', { class: 'shade-top' }),
      h('div', { class: 'shade-bot' }),
      h('div', { class: 'r-top' },
        h('div', { class: 'r-actions' },
          isChallenge ? null : actionBtn('Sair', icon.close(18), () => showPause(true)),
          actionBtn('Pausar', icon.pause(16), () => showPause()),
          actionBtn(isChallenge ? 'Encerrar' : 'Próximo', icon.chevron(18), () => skipOrEnd(), true)),
        h('div', { class: 'r-info' }, refs.chip, refs.meta),
        refs.segs,
        h('div', { style: 'display:flex;justify-content:flex-end' }, fitToggle('fit-btn')),
      ),
      h('div', { class: 'r-guide' }, fig.el, h('div', { class: 'eyebrow' }, 'faça assim')),
      h('div', { class: 'r-bottom' },
        h('div', { class: 'r-state' }, h('i'), refs.state),
        refs.count, refs.of, refs.cue, refs.cueSub),
    );
  }

  function buildRunLand(): void {
    const ex = exAt(runner.index);
    cam.el.className = 'cam';
    const fig = coachSession&&ex?avatar(ex,240,true):createFigure(ex?.poseKeyframes ?? 'squat', { size: 240, stroke: 3.5 });
    figures.push(fig);
    ringCtl = ring(72, 7, COLORS.track);
    refs.meta = h('div', { class: 'small', style: 'font-size:13px' });
    refs.name = h('div', { class: 'land-name' });
    refs.instr = h('div', { class: 'body' });
    refs.count = h('span', { class: 'big' });
    refs.of = h('span', { class: 'small', style: 'font-size:16px' });
    refs.countLabel = h('div', { class: 'small' });
    refs.ampPct = h('div', { style: 'font-size:28px;font-weight:500' });
    refs.ampGoal = h('div', { class: 'small' });
    refs.time = h('div', { class: 'mid' });
    refs.after = h('div', { class: 'small' });
    refs.cue = h('div', { class: 'land-cue' });
    shell.append(
      h('div', { class: 'land-col' },
        h('div', { class: 'title-row', style: 'gap:12px' },
          h('button', { class: 'icon-btn sm', 'aria-label': 'Encerrar', on: { click: () => showPause() } }, icon.close()),
          refs.meta),
        h('div', { style: 'display:flex;flex-direction:column;gap:6px' }, h('div', { class: 'eyebrow' }, 'agora'), refs.name),
        h('div', { class: 'land-guide' }, fig.el, h('div', { class: 'eyebrow' }, 'faça assim')),
        refs.instr,
      ),
      h('div', { class: 'land-cam' }, cam.el, refs.cue,
        h('div', { style: 'position:absolute;right:16px;top:16px' }, fitToggle('fit-btn')),
        h('div', { class: 'land-skip' }, h('button', { class: 'btn btn-glass', on: { click: () => skipOrEnd() } }, isChallenge ? 'Encerrar' : 'Pular exercício'))),
      h('div', { class: 'land-col' },
        h('div', { style: 'display:flex;justify-content:flex-end' },
          h('button', { class: 'icon-btn sm', 'aria-label': 'Pausar', on: { click: () => showPause() } }, icon.pause())),
        h('div', { class: 'land-card' }, refs.countLabel, h('div', { style: 'display:flex;align-items:baseline;gap:8px' }, refs.count, refs.of)),
        h('div', { class: 'land-card', style: 'gap:16px' },
          h('div', { class: 'small' }, 'Amplitude desta rep'),
          h('div', { style: 'display:flex;align-items:center;gap:16px' }, ringCtl.el,
            h('div', { style: 'display:flex;flex-direction:column;gap:2px' }, refs.ampPct, refs.ampGoal))),
        h('div', { class: 'land-card', style: 'flex:1' }, h('div', { class: 'small' }, 'Tempo'), refs.time, refs.after),
      ),
    );
  }

  /** Lista as câmeras do aparelho e troca na hora. */
  async function showCameraPicker(): Promise<void> {
    if (overlay) return;
    const cams = await PoseDetector.listCameras();
    const activeId = runtime.detector.activeCamera()?.deviceId ?? '';
    const list = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
    const choose = (id: string): void => {
      closeOverlay();
      savePrefs({ cameraId: id });
      prefs.cameraId = id;
      stabilizer.reset();
      lastIssue = 'init';
      runtime.switchCamera(camOpts(id)).then(onCameraReady).catch((err) => { if (!disposed) showCameraError(err); });
    };
    cams.forEach((d, i) => {
      const { name, hint } = cameraName(d.label, i);
      const on = d.deviceId === activeId;
      list.append(h('button', { class: `option${on ? ' is-on' : ''}`, on: { click: () => choose(d.deviceId) } },
        h('div', { style: 'display:flex;flex-direction:column;gap:2px;text-align:left' },
          h('div', { style: 'font-size:15px;font-weight:600' }, name),
          hint ? h('div', { class: 'small' }, hint) : null),
        h('div', { class: 'radio' })));
    });
    overlay = h('div', { class: 'overlay', on: { click: (e: Event) => { if (e.target === overlay) closeOverlay(); } } },
      h('div', { class: 'sheet', style: 'max-height:80vh;overflow-y:auto' },
        h('div', { class: 'h2' }, 'Escolher câmera'),
        h('div', { class: 'body' }, cams.length > 1
          ? 'Se a imagem estiver muito perto, tente a ultra-angular ou a traseira com o celular apoiado de frente pra você.'
          : 'Só encontramos uma câmera neste aparelho.'),
        list,
        h('button', { class: 'btn btn-ghost', on: { click: closeOverlay } }, 'Fechar')));
    shell.append(overlay);
  }

  /** Alterna entre ver o quadro inteiro e preencher a tela. */
  function fitToggle(cls: string): HTMLElement {
    const label = (): string => (cam.effectiveFit() === 'contain' ? 'Preencher tela' : 'Ver mais');
    const btn = h('button', {
      class: cls, 'aria-label': 'Alternar enquadramento da câmera',
      on: {
        click: () => {
          cam.setFit(cam.effectiveFit() === 'contain' ? 'cover' : 'contain');
          btn.textContent = label();
        },
      },
    }, label());
    refs.fitBtn = btn;
    return btn;
  }

  function skipOrEnd(): void {
    if (isChallenge) { endingEarly = true; runner.finish(); finish(true); return; }
    runner.skip();
  }

  // ---------------------------------------------------------------- update
  const setText = (key: string, text: string): void => {
    const el = refs[key];
    if (el && el.textContent !== text) el.textContent = text;
  };

  function updatePrepare(now: number): void {
    const pill = refs.pill as HTMLElement | undefined;
    const outline = refs.outline as HTMLElement | undefined;
    if (stage === 'countdown') {
      const left = COUNTDOWN_MS - (now - countdownStart);
      setText('countdown', left > 0 ? String(Math.ceil(left / 1000)) : 'Vai!');
      if (pill) { pill.className = 'pill good'; pill.textContent = 'Posição boa'; }
      outline?.classList.add('ok');
      if (left <= -400) startRun();
      return;
    }
    setText('countdown', '');
    if (pill) {
      if (cameraFailed) { pill.className = 'pill neutral'; pill.textContent = 'Câmera indisponível'; }
      else if (!runtime.isRunning) { pill.className = 'pill neutral'; pill.textContent = 'Ligando a câmera…'; }
      else if (lastIssue === 'init') { pill.className = 'pill neutral'; pill.textContent = 'Procurando você…'; }
      else if (lastIssue) { pill.className = 'pill'; pill.textContent = ISSUE_TEXT[lastIssue]; }
      else { pill.className = 'pill good'; pill.textContent = 'Boa, segura assim'; }
    }
    outline?.classList.toggle('ok', lastIssue === null);
    const dots = refs.dots as HTMLElement | undefined;
    if (dots) Array.from(dots.children).forEach((d, i) => d.classList.toggle('on', stability > i / 3 + 0.01 || (lastIssue === null && i === 0)));
  }

  function startRun(): void {
    if (stage !== 'countdown') return;
    const first = runner.totalActiveMs === 0 && runner.index === 0;
    stage = 'run';
    if (first) setupBlock();
    runner.resume();
    announceBlock();
  }

  function updateRun(): void {
    const ex = exAt(runner.index);
    const block = runner.block;
    const res = runner.result;
    if (!ex || !block || !res) return;
    const { name, meta, chip } = runTexts();
    // Retrato: o nome vai na etiqueta, então o canto fica só com o tempo.
    setText('meta', refs.chip ? meta.replace(/^\d+ de \d+ · |^Desafio · /, '') : meta);
    setText('name', name);
    setText('chip', chip);
    setText('instr', ex.instrucao);
    const segs = refs.segs as HTMLElement | undefined;
    if (segs) Array.from(segs.children).forEach((d, i) => { d.className = i < runner.index ? 'done' : i === runner.index ? 'now' : ''; });

    const isHold = ex.tipo === 'tempo';
    const now = performance.now();
    if (isHold) {
      setText('count', fmtClock(res.holdMs));
      setText('of', runner.holding ? 'segurando' : spec?.modo === 'segurar' ? 'segure a posição' : `de ${fmtClock(block.durationMs)}`);
      setText('countLabel', 'Segurando');
      setText('state', runner.holding ? `Segurando · ${fmtClock(runner.phaseElapsed)}` : 'Entre na posição');
    } else {
      setText('state', `Contando · ${fmtClock(runner.phaseElapsed)}`);
      setText('count', String(res.reps));
      const target = block.targetReps;
      setText('of', target ? `${viewKey === 'run-land' ? '/ ' + target : `de ${target} repetições`}` : 'repetições');
      setText('countLabel', 'Repetições');
    }

    // Amplitude + dica
    let ampValue: number;
    let color: string;
    let cue: string;
    let sub: string;
    if (isHold) {
      const q = runner.holdQuality;
      ampValue = q;
      const ok = runner.holding;
      color = ok ? COLORS.good : everHeld ? COLORS.warn : COLORS.skeleton;
      cue = ok ? ex.dicas.bom : everHeld ? ex.dicas.raso : 'Entre na posição';
      sub = `alinhamento ${Math.round(q * 100)}%`;
    } else if (lastRepAmp === null) {
      ampValue = repDet?.liveAmplitude ?? 0;
      color = COLORS.skeleton;
      cue = viewKey === 'run' ? 'Pode começar' : 'Acompanhe o guia';
      sub = `amplitude ${Math.round(ampValue * 100)}%`;
    } else {
      ampValue = lastRepAmp;
      const good = lastRepAmp >= CHALLENGE_MIN_AMPLITUDE;
      color = good ? COLORS.good : COLORS.warn;
      cue = good ? ex.dicas.bom : ex.dicas.raso;
      sub = `amplitude ${Math.round(lastRepAmp * 100)}%${lastRepCounted ? '' : ' · não contou'}`;
    }
    if(coachSession&&(!frameUsable||performance.now()-latestFrameAt>1000)){cue='Avaliação inconclusiva: ajuste a câmera';sub='Articulações pouco visíveis';color=COLORS.skeleton;setText('state','Rastreamento insuficiente');}
    ringCtl?.set(ampValue, color);
    setText('cue', cue);
    setText('cueSub', sub);
    setText('ampPct',coachSession&&(!frameUsable||performance.now()-latestFrameAt>1000)?'—':`${Math.round(ampValue * 100)}%`);
    setText('ampGoal', `meta ${Math.round(CHALLENGE_MIN_AMPLITUDE * 100)}%`);
    const cueEl = refs.cue as HTMLElement | undefined;
    if (cueEl) cueEl.style.color = color === COLORS.skeleton ? '#fff' : color;

    // Tempo
    if (spec?.modo === 'reps_tempo' || spec?.modo === 'segurar') setText('time', fmtClock(runner.phaseElapsed));
    else setText('time', fmtClock(runner.phaseRemainingMs));
    const after = exAt(runner.index + 1);
    setText('after', after ? `Depois: ${after.nome}` : isChallenge ? 'Desafio' : 'Último exercício');

    // Esqueleto: articulações-chave em laranja quando a última rep foi rasa.
    const det = holdDet ?? repDet;
    const shallow = isHold ? everHeld && !runner.holding : lastRepAmp !== null && lastRepAmp < CHALLENGE_MIN_AMPLITUDE && now - lastRepAt < 3000;
    cam.setStyle({
      color: COLORS.skeleton,
      highlight: shallow && det ? { joints: det.focusJoints, color: COLORS.warn } : null,
      badges: liveAngles.map((a) => ({ joint: a.joint, text: `${Math.round(a.deg)}°` })),
    });
  }

  function updateRest(): void {
    setText('big', fmtClock(runner.phaseRemainingMs));
  }

  let lastExerciseKey = '';
  function frame(now: number): void {
    if (disposed) return;
    if(coachSession&&now-latestFrameAt>1000)runner.hold(false,0);
    if (stage === 'run') runner.tick(now);
    if (disposed) return;
    const fb = refs.fitBtn as HTMLElement | undefined;
    if (fb) { const t = cam.effectiveFit() === 'contain' ? 'Preencher tela' : 'Ver mais'; if (fb.textContent !== t) fb.textContent = t; }
    const key = currentViewKey();
    const exKey = `${runner.index}:${runner.phase}`;
    if (key !== viewKey || exKey !== lastExerciseKey) {
      mountView(key);
      lastExerciseKey = exKey;
    }
    if (stage !== 'run') {
      cam.setStyle({ color: lastIssue === null ? COLORS.good : COLORS.skeleton });
      updatePrepare(now);
    } else if (runner.phase === 'rest') updateRest();
    else if (runner.phase === 'exercise') updateRun();
    rafId = requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- debug
  const onKey = (e: KeyboardEvent): void => {
    if (!debug) return;
    if (e.key === 'r') onRep(0.9);
    else if (e.key === 's') onRep(0.55);
    else if (e.key === 'h') { debugHold = !debugHold; applyHold(debugHold, debugHold ? 0.9 : 0.3); }
    else if (e.key === 'p' && stage === 'prepare') { closeOverlay(); beginCountdown(); }
    else if (e.key === 'n') runner.skip();
  };
  window.addEventListener('keydown', onKey);
  const onMq = (): void => { if (stage === 'run' && runner.phase === 'exercise') mountView(currentViewKey()); };
  mq.addEventListener('change', onMq);

  // Pausa se o app for pro fundo.
  const onVis = (): void => { if (document.hidden && stage === 'run' && runner.phase !== 'done') showPause(); };
  document.addEventListener('visibilitychange', onVis);

  mountView('prepare');
  startCamera();
  // Baixa já os áudios deste treino (durante a Preparação) pra não ter atraso na fala.
  void voicePack.preload([
    ...generalLines(),
    ...config.blocks.flatMap((b) => { const ex = getExercise(b.exerciseId); return ex ? exerciseLines(ex) : []; }),
  ]);
  rafId = requestAnimationFrame(frame);
  // Relógio independente do rAF (que pode ser estrangulado): o tempo do treino
  // continua certo mesmo se a pintura atrasar.
  const clock = window.setInterval(() => {
    if (disposed) return;
    const now = performance.now();
    if(coachSession&&now-latestFrameAt>1000)runner.hold(false,0);
    if (stage === 'run') runner.tick(now);
    else if (stage === 'countdown' && now - countdownStart > COUNTDOWN_MS + 400) startRun();
  }, 200);

  return () => {
    disposed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    window.clearInterval(clock);
    unsubFrame();
    window.removeEventListener('keydown', onKey);
    mq.removeEventListener('change', onMq);
    document.removeEventListener('visibilitychange', onVis);
    for (const f of figures) f.destroy();
    cam.destroy();
    coach.stop();
    runtime.stop();
    appState.session = null;
  };
}

