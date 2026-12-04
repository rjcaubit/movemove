import { KP, type PoseFrame } from '../../pose/types.ts';

/**
 * Gesto de pausa (issue #29): manter um pulso dentro de um alvo desenhado sobre o vídeo
 * por `DWELL_MS` dispara a ação do botão Iniciar/Pausar. Sem DOM: recebe o quadro e o
 * relógio, devolve o progresso para o anel e se disparou.
 *
 * Coordenadas do alvo são as da imagem exibida (u da esquerda para a direita na tela,
 * v de cima para baixo, 0..1); `r` em unidades da altura do quadro.
 */
export interface DwellTarget { u: number; v: number; r: number; /** Anel (padrão) ou pílula centrada em (u, v) com largura `w` em fração da largura e altura 2·r (issue #42). */ shape?: 'ring' | 'pill'; w?: number }

/** Canto superior da imagem, do lado em que a mão direita aparece com a câmera espelhada. */
export const PAUSE_TARGET: DwellTarget = { u: .88, v: .11, r: .085 };
/** Pílula centralizada no alto, como o botão de um espelho de academia: fecha a série ou o bloco (issues #31 e #42). */
export const NEXT_TARGET: DwellTarget = { u: .5, v: .11, r: .045, shape: 'pill', w: .4 };
export const DWELL_MS = 1500;
/** Depois de disparar, ignora o alvo por este tempo, e só volta a armar quando a mão sair. */
export const COOLDOWN_MS = 1500;
const MIN_VISIBILITY = .5;

export interface DwellState { inside: boolean; progress: number; fired: boolean }

/** Margem até a borda da imagem, em fração da largura. */
const EDGE = .03;
/**
 * Alvo ajustado ao formato do quadro (issue #34): em retrato o raio encolhe na proporção da largura e o centro
 * é empurrado para dentro, para o anel nunca sair cortado na borda do celular. Desenho e detecção usam o mesmo.
 */
export function placeTarget(target: DwellTarget, aspect: number): DwellTarget {
    if (target.shape === 'pill') return target;
    const r = target.r * Math.min(1, aspect);
    const rw = r / aspect;
    const u = Math.min(1 - rw - EDGE, Math.max(rw + EDGE, target.u));
    return { u, v: target.v, r };
}

export class HandDwell {
    private since = 0;
    private armed = true;
    private firedAt = -Infinity;

    reset(): void { this.since = 0; this.armed = true; }

    /**
     * @param mirrored vídeo espelhado (frontal): x do keypoint já é a posição na tela; sem espelho, inverte.
     * @param aspect largura/altura do vídeo, para a distância horizontal ficar na mesma unidade da vertical.
     */
    update(frame: PoseFrame, mirrored: boolean, aspect: number, now: number, target: DwellTarget = PAUSE_TARGET): DwellState {
        const placed = placeTarget(target, aspect);
        const inside = handInside(frame, KP.LEFT_WRIST, KP.RIGHT_WRIST, KP.RIGHT_SHOULDER, mirrored, aspect, placed)
            || handInside(frame, KP.RIGHT_WRIST, KP.LEFT_WRIST, KP.LEFT_SHOULDER, mirrored, aspect, placed);
        if (!inside) {
            this.since = 0;
            if (now - this.firedAt >= COOLDOWN_MS) this.armed = true;
            return { inside, progress: 0, fired: false };
        }
        if (!this.armed) return { inside, progress: 0, fired: false };
        if (!this.since) this.since = now;
        const progress = Math.min(1, (now - this.since) / DWELL_MS);
        if (progress < 1) return { inside, progress, fired: false };
        this.armed = false;
        this.since = 0;
        this.firedAt = now;
        return { inside, progress: 1, fired: true };
    }
}

/** Pulso dentro do alvo com a outra mão abaixada (ou fora da imagem): evita disparar em barra, polichinelo e sustentações. */
function handInside(frame: PoseFrame, wrist: number, otherWrist: number, otherShoulder: number, mirrored: boolean, aspect: number, target: DwellTarget): boolean {
    const k = frame.keypoints[wrist];
    if (!k || (k.visibility ?? 1) < MIN_VISIBILITY) return false;
    const u = mirrored ? k.x : 1 - k.x;
    const dv = k.y - target.v;
    if (target.shape === 'pill') { if (Math.abs(u - target.u) > (target.w ?? .3) / 2 || Math.abs(dv) > target.r) return false; }
    else { const du = (u - target.u) * aspect; if (du * du + dv * dv > target.r * target.r) return false; }
    const other = frame.keypoints[otherWrist];
    const shoulder = frame.keypoints[otherShoulder];
    if (other && (other.visibility ?? 1) >= MIN_VISIBILITY && shoulder && (shoulder.visibility ?? 1) >= MIN_VISIBILITY && other.y < shoulder.y) return false;
    return true;
}
