/**
 * Sinais sonoros do treino (contagem 3-2-1, "vai", fim do tempo) por Web Audio,
 * sem arquivos. O AudioContext nasce no primeiro uso; se o navegador bloquear
 * (sem gesto da pessoa ainda), o treino segue em silêncio.
 */
let ctx: AudioContext | null = null;

function context(): AudioContext | null {
    if (ctx) return ctx;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    return ctx;
}

function tone(freq: number, ms: number, gain = .18, at = 0): void {
    const audio = context();
    if (!audio) return;
    void audio.resume().catch(() => { /* Sem gesto ainda: silêncio. */ });
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    const start = audio.currentTime + at;
    osc.type = 'sine';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(gain, start + .01);
    amp.gain.exponentialRampToValueAtTime(.001, start + ms / 1000);
    osc.connect(amp).connect(audio.destination);
    osc.start(start);
    osc.stop(start + ms / 1000 + .02);
}

/** Um toque curto por número da contagem. */
export const countBeep = (): void => tone(880, 120);
/** "Vai": toque mais agudo e mais longo. */
export const goBeep = (): void => tone(1320, 380, .22);
/** Fim do tempo do bloco: dois toques descendo. */
export function doneBeep(): void { tone(988, 140); tone(740, 220, .18, .17); }
/** Repetição com amplitude completa (issue #24): "plim", dois toques curtos subindo. */
export function repBeep(): void { tone(1568, 70, .14); tone(2093, 160, .16, .07); }
/** Gesto da mão reconhecido (issue #29): um toque médio, distinto do plim e da contagem. */
export const gestureBeep = (): void => tone(1175, 160, .16);
/** Repetição contada, mas rasa: um toque curto e grave. */
export const shallowBeep = (): void => tone(392, 110, .1);
