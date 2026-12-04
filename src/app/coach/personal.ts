import { VoicePack } from '../services/voicePack.ts';

/**
 * Modo personal (issue #33): uma voz pré-gravada (Higgs Audio v3) que apresenta o exercício,
 * corrige a posição e incentiva. Preferência em `mm2.coach.personal`: 'off' | 'f' | 'm'.
 * Sem DOM além do armazenamento; a reprodução é o `VoicePack` (Web Audio).
 */
export type PersonalVoice = 'off' | 'f' | 'm';
const KEY = 'mm2.coach.personal';
export const PERSONAL_LABEL: Record<PersonalVoice, string> = { off: 'Desligado', f: 'Voz feminina', m: 'Voz masculina' };

export function personalVoice(): PersonalVoice {
    try { const v = localStorage.getItem(KEY); return v === 'f' || v === 'm' ? v : 'off'; } catch { return 'off'; }
}
export function setPersonalVoice(v: PersonalVoice): void {
    try { localStorage.setItem(KEY, v); } catch { /* Preferência só nesta sessão. */ }
}

const packs: Partial<Record<Exclude<PersonalVoice, 'off'>, VoicePack>> = {};
const packFor = (v: Exclude<PersonalVoice, 'off'>): VoicePack => (packs[v] ??= new VoicePack(`personal-${v}`));

/**
 * Fala em fila: cada frase espera a anterior acabar (apresentação do exercício + postura, por exemplo).
 * Frase sem MP3 pronto vai para `fallback` (voz do navegador) e não trava a fila.
 */
export class PersonalSpeaker {
    private queue: string[] = [];
    private busy = false;
    constructor(private readonly fallback: (text: string) => void) { }

    get enabled(): boolean { return personalVoice() !== 'off'; }

    /** Pré-carrega as frases do bloco atual para saírem sem atraso. */
    preload(texts: string[]): void {
        const v = personalVoice();
        if (v !== 'off') void packFor(v).preload(texts);
    }

    /** `urgent` interrompe o que estiver tocando (contagem, "Vai!"); o resto entra na fila. */
    say(text: string, urgent = false): void {
        const v = personalVoice();
        if (v === 'off') return;
        if (urgent) { this.queue = []; packFor(v).stop(); this.busy = false; }
        this.queue.push(text);
        if (!this.busy) this.next();
    }

    stop(): void {
        this.queue = [];
        this.busy = false;
        const v = personalVoice();
        if (v !== 'off') packFor(v).stop();
    }

    private next(): void {
        const text = this.queue.shift();
        if (text === undefined) { this.busy = false; return; }
        const v = personalVoice();
        if (v === 'off') { this.queue = []; this.busy = false; return; }
        this.busy = true;
        const played = packFor(v).play(text, () => this.next());
        if (!played) { this.fallback(text); window.setTimeout(() => this.next(), 1200); }
    }
}
