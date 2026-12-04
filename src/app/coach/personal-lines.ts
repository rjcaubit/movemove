import { CATALOG } from './catalog.ts';
import { DETECTORS, HOLD_DETECTORS } from '../../game/systems/exerciseRepDetectors.ts';
import { formCue } from './form-cues.ts';
import { patternOf, type Pattern } from './model.ts';
import type { FramingIssue } from '../../pose/bodyFraming.ts';

/**
 * Frases do modo personal (issue #33). Fonte única: o gerador (`scripts/personal-voice/gerar.py`)
 * pré-grava exatamente estas frases, nas duas vozes, em `public/voice/personal-<voz>/`.
 * Sem DOM. Frase que não existir no pacote cai na voz do navegador.
 */
export const PERSONAL = {
    prepare: 'Prepare-se.',
    enterFrame: 'Entre no quadro para começar.',
    framed: 'Enquadrado. Vamos lá.',
    calibrating: 'Fique parado um instante.',
    three: 'Três.', two: 'Dois.', one: 'Um.', go: 'Vai!',
    good: 'Boa!',
    keepGoing: 'Isso, continua.',
    half: 'Metade.',
    tenLeft: 'Faltam dez segundos.',
    fiveLeft: 'Últimos cinco.',
    threeMore: 'Mais três.',
    hold: 'Segura firme.',
    breathe: 'Respira.',
    lastSeries: 'Última série.',
    targetHit: 'Meta atingida. Mandou bem!',
    seriesDone: 'Série feita. Descansa.',
    blockDone: 'Bloco concluído.',
    overReference: 'Passou do tempo de referência. Feche quando terminar.',
    timeDone: 'Tempo concluído.',
    rest: 'Descanso.',
    restEnding: 'Prepare-se para a próxima.',
    next: 'Próximo.',
    again: 'De novo.',
    paused: 'Pausado.',
    resumed: 'Continuando.',
    workoutDone: 'Treino concluído. Mandou muito bem!',
    workoutAborted: 'Treino encerrado. Cuide-se.',
} as const;

/** Dicas de enquadramento ditas pela voz (curtas; o texto na tela é o de `framingHint`). */
export const PERSONAL_FRAMING: Record<NonNullable<FramingIssue>, string> = {
    noBody: 'Apareça inteiro na câmera.',
    tooFar: 'Chegue um pouco mais perto.',
    tooClose: 'Afaste-se um pouquinho.',
    headCut: 'Cabeça cortada. Afaste-se.',
    hipCut: 'Quadril cortado. Afaste-se.',
    feetCut: 'Pés fora da tela. Afaste-se.',
    offLeft: 'Centralize o corpo.',
    offRight: 'Centralize o corpo.',
};

/** Posição certa por padrão de movimento, dita na apresentação do bloco. */
export const PERSONAL_POSTURE: Record<Pattern, string> = {
    empurrar: 'Corpo alinhado, cotovelos perto do tronco.',
    puxar: 'Ombros para baixo, puxe com as costas.',
    pernas: 'Pés firmes, joelhos na direção dos pés.',
    quadril: 'Empurre o quadril e aperte o glúteo em cima.',
    core: 'Lombar apoiada, abdômen firme.',
    condicionamento: 'Ritmo constante, aterrisse leve.',
    mobilidade: 'Movimento lento, sem forçar.',
};

export const exerciseLine = (nome: string): string => `${nome}.`;
export const postureLine = (exerciseId: string): string => { const e = CATALOG.find(x => x.id === exerciseId); return e ? PERSONAL_POSTURE[patternOf(e)] : PERSONAL_POSTURE.core; };

/** Todas as frases que o gerador precisa gravar. */
export function allPersonalLines(): string[] {
    const cues = [...Object.keys(DETECTORS), ...Object.keys(HOLD_DETECTORS)].map(id => formCue(id).live);
    return [...new Set([
        ...Object.values(PERSONAL), ...Object.values(PERSONAL_FRAMING), ...Object.values(PERSONAL_POSTURE),
        ...CATALOG.map(e => exerciseLine(e.nome)), ...cues,
    ].map(t => t.trim().replace(/\s+/g, ' ')))];
}
