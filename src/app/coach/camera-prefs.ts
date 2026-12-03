/**
 * Preferências da câmera do Coach (issue #27). Sem DOM; o armazenamento é guardado para
 * navegação privada e para a futura portabilidade.
 */
const ESTIMATE_KEY = 'mm2.coach.estimate';

/** Estimativa de movimento: avaliar com o corpo parcialmente na imagem (menos preciso). Desligada por padrão. */
export function estimateEnabled(): boolean {
    try { return localStorage.getItem(ESTIMATE_KEY) === 'on'; } catch { return false; }
}

export function setEstimateEnabled(on: boolean): void {
    try { localStorage.setItem(ESTIMATE_KEY, on ? 'on' : 'off'); } catch { /* Preferência só nesta sessão. */ }
}
