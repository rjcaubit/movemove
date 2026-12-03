/**
 * Dicas de execução por sinal medido (issue #26). A chave é o id do detector — o sinal
 * (`hipHinge`, `curl`), não o exercício — porque a dica fala do que a câmera mediu.
 * `live` é a frase curta dita/mostrada na hora; `report` entra no resumo do treino.
 * É estimativa por câmera 2D, não avaliação profissional.
 */
export interface FormCue { live: string; report: string }

/** Acerto (repetições completas ou tempo em posição) a partir do qual não há dica. */
export const GOOD_SCORE = 0.75;

const cue = (live: string, report: string): FormCue => ({ live, report });
const SQUAT = cue('Desça mais.', 'Agachamento mais raso que o esperado: desça até as coxas ficarem perto da horizontal, se for confortável.');
const PUSH = cue('Dobre mais o cotovelo.', 'Movimento curto: dobre o cotovelo até perto de 90° antes de voltar.');
const KNEE = cue('Joelho mais alto.', 'Joelho baixo: suba até a altura do quadril.');
const CROSS = cue('Aproxime mão e joelho.', 'Toque incompleto: leve a mão até o joelho oposto.');
const LEAN = cue('Incline mais.', 'Inclinação curta: desloque mais o tronco para o lado, sem girar.');
const SHIFT = cue('Desloque mais.', 'Deslocamento curto: leve o quadril mais para o lado.');
const ARMS = cue('Braços mais altos.', 'Braços pouco elevados: leve os pulsos acima da linha dos ombros.');
const CRUNCH = cue('Suba mais os ombros.', 'Tronco pouco elevado: tire mais as escápulas do chão, sem puxar o pescoço.');
const PLANK = cue('Alinhe o quadril.', 'Quadril fora da linha (caído ou levantado): alinhe ombro, quadril e tornozelo.');

const CUES: Record<string, FormCue> = {
    squat: SQUAT, sumoSquat: SQUAT, jumpSquat: SQUAT, squatCycle: SQUAT, squatHold: SQUAT,
    lunge: cue('Desça mais.', 'Afundo mais raso que o esperado: desça até o joelho de trás quase tocar o chão.'),
    wallSit: cue('Desça mais.', 'Quadril acima da linha dos joelhos: deslize mais pela parede.'),
    pushup: PUSH, inclinePushup: PUSH, wallPushup: PUSH, dip: PUSH,
    row: cue('Puxe mais.', 'Remada curta: puxe até o cotovelo passar da linha do tronco.'),
    curl: cue('Feche mais o cotovelo.', 'Rosca curta: dobre o cotovelo até o fim do movimento.'),
    crunch: CRUNCH, crunchHold: CRUNCH,
    gluteBridge: cue('Suba mais o quadril.', 'Ponte baixa: suba o quadril até alinhar ombro, quadril e joelho.'),
    plank: PLANK, sidePlank: PLANK,
    hipHinge: cue('Incline mais o tronco.', 'Inclinação curta: leve o quadril para trás e incline mais o tronco, com as costas retas.'),
    legRaise: cue('Suba mais as pernas.', 'Pernas pouco elevadas: suba até cerca de 70° do chão.'),
    legExtension: cue('Estenda a perna.', 'Perna pouco estendida: alongue até quase reta antes de voltar.'),
    highKnee: KNEE, elbowToKnee: KNEE, march: KNEE,
    buttKick: cue('Calcanhar mais alto.', 'Calcanhar baixo: leve-o até perto do glúteo.'),
    crossKick: CROSS, twistKneePull: CROSS,
    calfRaise: cue('Suba mais.', 'Elevação curta: suba o máximo na ponta dos pés.'),
    jumpingJack: cue('Abra mais.', 'Abertura curta: abra bem as pernas e leve os braços acima da cabeça.'),
    burpee: cue('Vá até o chão.', 'Burpee incompleto: leve o quadril ao chão e volte a ficar em pé.'),
    armsUp: ARMS, shoulderCircle: ARMS,
    lateralRaise: cue('Suba até o ombro.', 'Elevação curta: suba os pulsos até a linha dos ombros.'),
    trunkRotation: cue('Gire mais.', 'Rotação curta: gire mais a linha dos ombros, com o quadril parado.'),
    lateralLean: LEAN, lateralHop: LEAN,
    lateralLunge: SHIFT, skater: SHIFT, sideStep: SHIFT,
    mountainClimber: cue('Joelho mais à frente.', 'Joelho pouco à frente: leve-o até perto do ombro.'),
    superman: cue('Levante mais.', 'Elevação curta: tire mais as mãos e os pés do chão.'),
    pullup: cue('Suba mais.', 'Subida curta: leve o queixo até a linha das mãos.'),
    scapularPull: cue('Encolha mais.', 'Puxada curta: desça os ombros sem dobrar os cotovelos.'),
    hang: cue('Estique os braços.', 'Braços pouco esticados: pendure-se com os cotovelos estendidos.'),
    armsOut: cue('Braços na linha do ombro.', 'Braços fora da linha: abra-os à altura dos ombros, cotovelos esticados.'),
    vSit: cue('Suba mais as pernas.', 'V pouco fechado: eleve mais o tronco e as pernas.'),
    downDog: cue('Quadril mais alto.', 'Quadril baixo: empurre o quadril para cima e para trás.'),
};

const GENERIC = cue('Amplitude menor.', 'Amplitude menor que a esperada pela câmera: complete o movimento, se for confortável.');

export const hasFormCue = (detector: string): boolean => detector in CUES;
export function formCue(detector: string): FormCue { return CUES[detector] ?? GENERIC; }

/** Linha do relatório: acerto do bloco em palavras, por repetições ou por tempo em posição. */
export function executionText(tipo: string, score: number): string {
    const pct = Math.round(Math.max(0, Math.min(1, score)) * 100);
    return tipo === 'tempo' ? `${pct}% do tempo na posição-alvo` : `${pct}% das repetições com amplitude completa`;
}
