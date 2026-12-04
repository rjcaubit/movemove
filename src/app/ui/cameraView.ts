import { KP, type Keypoint, type PoseFrame } from '../../pose/types.ts';
import { coverVisibleRect, type VisibleRect } from '../../pose/bodyFraming.ts';
import { h } from './dom.ts';

/**
 * Vídeo da câmera espelhado (object-fit: cover) + esqueleto desenhado em canvas
 * por cima. Recebe o MediaStream do runtime de pose — não abre câmera.
 */
const BONES: Array<[number, number]> = [
  [KP.LEFT_SHOULDER, KP.RIGHT_SHOULDER],
  [KP.LEFT_SHOULDER, KP.LEFT_ELBOW], [KP.LEFT_ELBOW, KP.LEFT_WRIST],
  [KP.RIGHT_SHOULDER, KP.RIGHT_ELBOW], [KP.RIGHT_ELBOW, KP.RIGHT_WRIST],
  [KP.LEFT_SHOULDER, KP.LEFT_HIP], [KP.RIGHT_SHOULDER, KP.RIGHT_HIP],
  [KP.LEFT_HIP, KP.RIGHT_HIP],
  [KP.LEFT_HIP, KP.LEFT_KNEE], [KP.LEFT_KNEE, KP.LEFT_ANKLE],
  [KP.RIGHT_HIP, KP.RIGHT_KNEE], [KP.RIGHT_KNEE, KP.RIGHT_ANKLE],
];

const JOINTS = [
  KP.LEFT_SHOULDER, KP.RIGHT_SHOULDER, KP.LEFT_ELBOW, KP.RIGHT_ELBOW, KP.LEFT_WRIST, KP.RIGHT_WRIST,
  KP.LEFT_HIP, KP.RIGHT_HIP, KP.LEFT_KNEE, KP.RIGHT_KNEE, KP.LEFT_ANKLE, KP.RIGHT_ANKLE,
];

export interface SkeletonStyle {
  color: string;
  /** Articulações destacadas (ex: amplitude insuficiente) e sua cor. */
  highlight?: { joints: readonly number[]; color: string } | null;
  visible?: boolean;
  /** Valor ao vivo ao lado de uma articulação (ex: "98°"), com arco na cor de destaque. */
  badges?: ReadonlyArray<{ joint: number; text: string }> | null;
}

const BADGE_COLOR = '#e8843c';

/** Alvo do gesto de pausa (issue #29), em coordenadas da imagem exibida; `progress` 0..1 preenche o anel. */
export interface Hotspot { u: number; v: number; r: number; progress: number; label: string; shape?: 'ring' | 'pill'; w?: number }
/** Boneco de referência sobre o vídeo (issue #41), nas mesmas coordenadas normalizadas dos keypoints. */
export interface GhostPose { head: { x: number; y: number }; r: number; near: Array<Array<{ x: number; y: number }>>; far: Array<Array<{ x: number; y: number }>> }
const GHOST_COLOR = '#ff6a3d';

/**
 * 'auto' = preenche a tela (cover) só quando o corte é pequeno; se o cover
 * esconder mais de ~20% do quadro, mostra o quadro inteiro (contain).
 */
export type FitMode = 'auto' | 'cover' | 'contain';

const MAX_AUTO_CROP = 0.2;

export class CameraView {
  readonly el: HTMLDivElement;
  private video: HTMLVideoElement;
  private canvas: HTMLCanvasElement;
  private frame: PoseFrame | null = null;
  private style: SkeletonStyle = { color: '#3ec2dc' };
  private rafId: number | null = null;
  private ro: ResizeObserver | null = null;
  private fitMode: FitMode = 'auto';
  private appliedFit: 'cover' | 'contain' | null = null;
  private mirrored = true;
  private hotspots: Hotspot[] = [];
  private guide = false;
  private guideLabel = '';
  private ghost: GhostPose | null = null;
  private lastResumeAt = 0;

  constructor(className = '') {
    this.video = h('video', { class: 'cam-video', playsInline: true, muted: true, autoplay: true });
    this.video.setAttribute('playsinline', '');
    this.canvas = h('canvas', { class: 'cam-canvas' });
    this.el = h('div', { class: `cam ${className}` }, this.video, this.canvas);
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(this.el);
    }
    this.loop();
  }

  attach(stream: MediaStream | null): void {
    if (this.video.srcObject === stream) return;
    this.video.srcObject = stream;
    // Faixas do modo "ver tudo" ficam lisas (o listrado é só placeholder sem câmera).
    this.video.style.background = stream ? '#14181d' : '';
    if (stream) void this.video.play().catch(() => { /* autoplay bloqueado: segue sem vídeo */ });
  }

  setFrame(f: PoseFrame | null): void { this.frame = f; }

  setFit(mode: FitMode): void { this.fitMode = mode; }

  /**
   * Frontal = espelhado (como um espelho). Traseira = sem espelho. Os keypoints
   * já chegam espelhados do detector, então sem espelho o x é desvirado aqui.
   */
  setMirrored(m: boolean): void {
    this.mirrored = m;
    this.video.style.transform = m ? 'scaleX(-1)' : 'none';
  }
  get fit(): FitMode { return this.fitMode; }
  get isMirrored(): boolean { return this.mirrored; }
  /** Largura/altura do vídeo (4:3 enquanto não há metadados). */
  aspect(): number { return this.video.videoWidth && this.video.videoHeight ? this.video.videoWidth / this.video.videoHeight : 4 / 3; }
  setHotspots(spots: Hotspot[]): void { this.hotspots = spots; }
  /** Silhueta-guia (issue #35): onde o corpo inteiro deve ficar enquanto o treino espera o enquadramento. */
  setGuide(on: boolean, label = ''): void { this.guide = on; this.guideLabel = label; }
  setGhost(ghost: GhostPose | null): void { this.ghost = ghost; }

  /** Ajuste efetivo agora (resolve o 'auto' pelo formato do vídeo × caixa). */
  effectiveFit(): 'cover' | 'contain' {
    if (this.fitMode !== 'auto') return this.fitMode;
    const vw = this.video.videoWidth;
    const vh = this.video.videoHeight;
    const r = this.el.getBoundingClientRect();
    if (!vw || !vh || !r.width || !r.height) return 'cover';
    const va = vw / vh;
    const ba = r.width / r.height;
    const crop = 1 - Math.min(va, ba) / Math.max(va, ba);
    return crop > MAX_AUTO_CROP ? 'contain' : 'cover';
  }
  setStyle(st: SkeletonStyle): void { this.style = st; }

  /** Faixa do frame da câmera visível na caixa (pra checagem de enquadramento). */
  visibleRect(): VisibleRect {
    if (this.effectiveFit() === 'contain') return { x0: 0, x1: 1, y0: 0, y1: 1 };
    const r = this.el.getBoundingClientRect();
    return coverVisibleRect(this.video.videoWidth, this.video.videoHeight, r.width, r.height);
  }

  private resize(): void {
    const r = this.el.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);
  }

  private loop = (): void => {
    this.draw();
    this.rafId = requestAnimationFrame(this.loop);
  };

  /**
   * O navegador pausa o vídeo quando ele sai da página (tela de descanso);
   * ao voltar, ficaria congelado no último quadro.
   */
  private resumeIfPaused(): void {
    if (!this.video.paused || !this.video.srcObject || !this.video.isConnected) return;
    const now = performance.now();
    if (now - this.lastResumeAt < 300) return;
    this.lastResumeAt = now;
    void this.video.play().catch(() => { /* autoplay bloqueado: segue sem vídeo */ });
  }

  private draw(): void {
    this.resumeIfPaused();
    const fit = this.effectiveFit();
    if (fit !== this.appliedFit) {
      this.video.style.objectFit = fit;
      this.appliedFit = fit;
    }
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    ctx.clearRect(0, 0, cw, ch);
    const vw = this.video.videoWidth || 16;
    const vh = this.video.videoHeight || 9;
    const scale = fit === 'cover' ? Math.max(cw / vw, ch / vh) : Math.min(cw / vw, ch / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    const ox = (cw - dw) / 2;
    const oy = (ch - dh) / 2;
    if (this.guide) this.drawGuide(ctx, ox, oy, dw, dh, Math.max(2.5, Math.min(cw, ch) / 95));
    for (const spot of this.hotspots) this.drawHotspot(ctx, spot, ox, oy, dw, dh, Math.max(2.5, Math.min(cw, ch) / 95));
    if (this.ghost) this.drawGhost(ctx, this.ghost, ox, oy, dw, dh, Math.max(2.5, Math.min(cw, ch) / 95));
    const f = this.frame;
    if (!f || this.style.visible === false) return;
    const P = (k: Keypoint): [number, number] => [ox + (this.mirrored ? k.x : 1 - k.x) * dw, oy + k.y * dh];
    const ok = (i: number): Keypoint | null => {
      const k = f.keypoints[i];
      return k && (k.visibility ?? 1) >= 0.35 ? k : null;
    };
    const unit = Math.max(2.5, Math.min(cw, ch) / 95);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Tronco fechado, com preenchimento leve.
    const trunk = [ok(KP.LEFT_SHOULDER), ok(KP.RIGHT_SHOULDER), ok(KP.RIGHT_HIP), ok(KP.LEFT_HIP)];
    if (trunk.every((k) => k)) {
      ctx.beginPath();
      trunk.forEach((k, i) => { const [x, y] = P(k!); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.closePath();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = this.style.color;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Traço mais presente e pontos brancos nas articulações (issue #42), como num espelho de academia.
    ctx.lineWidth = unit * 1.35;
    ctx.strokeStyle = this.style.color;
    ctx.shadowColor = this.style.color;
    ctx.shadowBlur = unit * 2.2;
    ctx.beginPath();
    for (const [a, b] of BONES) {
      const ka = ok(a); const kb = ok(b);
      if (!ka || !kb) continue;
      const [x1, y1] = P(ka); const [x2, y2] = P(kb);
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    const hl = this.style.highlight;
    for (const j of JOINTS) {
      const k = ok(j);
      if (!k) continue;
      const [x, y] = P(k);
      const isHl = !!hl && hl.joints.includes(j);
      ctx.beginPath();
      ctx.arc(x, y, unit * (isHl ? 2 : 1.35), 0, Math.PI * 2);
      ctx.fillStyle = isHl ? hl!.color : '#ffffff';
      ctx.fill();
      ctx.lineWidth = unit * 0.5;
      ctx.strokeStyle = isHl ? '#ffffff' : this.style.color;
      ctx.stroke();
    }
    const nose = ok(KP.NOSE);
    if (nose) {
      const [x, y] = P(nose);
      ctx.fillStyle = this.style.color;
      ctx.beginPath();
      ctx.arc(x, y, unit * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    this.drawBadges(ctx, ok, P, unit, cw);
  }

  /** Arco + etiqueta com o valor ao vivo, do lado de fora do corpo. */
  private drawBadges(
    ctx: CanvasRenderingContext2D, ok: (i: number) => Keypoint | null, P: (k: Keypoint) => [number, number], unit: number, cw: number,
  ): void {
    const badges = this.style.badges;
    if (!badges || badges.length === 0) return;
    const lh = ok(KP.LEFT_HIP); const rh = ok(KP.RIGHT_HIP);
    const midX = lh && rh ? (P(lh)[0] + P(rh)[0]) / 2 : cw / 2;
    const fontPx = Math.round(unit * 4.6);
    const color = this.style.highlight?.color ?? BADGE_COLOR;
    ctx.font = `700 ${fontPx}px Barlow, system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    for (const b of badges) {
      const k = ok(b.joint);
      if (!k) continue;
      const [x, y] = P(k);
      const dir = x >= midX ? 1 : -1;
      const r = unit * 5.2;
      ctx.lineWidth = unit * 0.9;
      ctx.strokeStyle = color;
      ctx.beginPath();
      if (dir > 0) ctx.arc(x, y, r, -Math.PI / 3, Math.PI / 3);
      else ctx.arc(x, y, r, Math.PI * 2 / 3, Math.PI * 4 / 3);
      ctx.stroke();
      const tw = ctx.measureText(b.text).width;
      const padX = fontPx * 0.55;
      const bw = tw + padX * 2;
      const bh = fontPx * 1.7;
      let bx = dir > 0 ? x + r + unit * 2 : x - r - unit * 2 - bw;
      bx = Math.max(unit, Math.min(cw - bw - unit, bx));
      const by = y - bh / 2;
      ctx.fillStyle = 'rgba(20, 24, 29, .86)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, bh / 2);
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, unit * 0.35);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillText(b.text, bx + padX, y + fontPx * 0.05);
    }
  }

  /**
   * Silhueta tracejada de um corpo em pé ocupando ~90% da altura do quadro, centrada: cabeça, tronco, braços
   * levemente abertos e pernas. Proporções em fração da altura, para valer em paisagem e em retrato.
   */
  private drawGuide(ctx: CanvasRenderingContext2D, ox: number, oy: number, dw: number, dh: number, unit: number): void {
    const cx = ox + dw / 2;
    const X = (dx: number) => cx + dx * dh;
    const Y = (v: number) => oy + v * dh;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = unit * 1.1;
    ctx.strokeStyle = 'rgba(244, 238, 231, .42)';
    ctx.setLineDash([unit * 2.2, unit * 2.2]);
    // Começa a um terço da altura: a faixa de cima fica livre para os alvos de gesto e o aviso de espera.
    ctx.beginPath();
    ctx.arc(X(0), Y(.36), .048 * dh, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    // tronco
    ctx.moveTo(X(-.09), Y(.47)); ctx.lineTo(X(.09), Y(.47)); ctx.lineTo(X(.065), Y(.68)); ctx.lineTo(X(-.065), Y(.68)); ctx.closePath();
    // braços
    ctx.moveTo(X(-.09), Y(.47)); ctx.lineTo(X(-.145), Y(.58)); ctx.lineTo(X(-.17), Y(.69));
    ctx.moveTo(X(.09), Y(.47)); ctx.lineTo(X(.145), Y(.58)); ctx.lineTo(X(.17), Y(.69));
    // pernas
    ctx.moveTo(X(-.055), Y(.68)); ctx.lineTo(X(-.065), Y(.83)); ctx.lineTo(X(-.075), Y(.97));
    ctx.moveTo(X(.055), Y(.68)); ctx.lineTo(X(.065), Y(.83)); ctx.lineTo(X(.075), Y(.97));
    ctx.stroke();
    ctx.setLineDash([]);
    // Aviso entre a pílula de gesto (até ~15% da altura) e a cabeça da silhueta (a partir de ~31%), dentro do quadro.
    if (this.guideLabel) {
      const fontPx = Math.max(13, Math.round(dh * .032));
      ctx.font = `600 ${fontPx}px Barlow, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(this.guideLabel).width;
      const bw = Math.min(dw - unit * 4, tw + fontPx * 1.4), bh = fontPx * 1.9;
      const bx = cx - bw / 2, by = Y(.235) - bh / 2;
      ctx.fillStyle = 'rgba(21, 19, 17, .62)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, bh / 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(244, 238, 231, .95)';
      ctx.fillText(this.guideLabel, cx, Y(.235) + fontPx * .05, bw - fontPx);
      ctx.textAlign = 'start';
    }
    ctx.restore();
  }

  /** Boneco de referência em laranja translúcido, por baixo do esqueleto lido; os traços do lado de longe mais claros. */
  private drawGhost(ctx: CanvasRenderingContext2D, g: GhostPose, ox: number, oy: number, dw: number, dh: number, unit: number): void {
    const G = (p: { x: number; y: number }): [number, number] => [ox + (this.mirrored ? p.x : 1 - p.x) * dw, oy + p.y * dh];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = GHOST_COLOR;
    ctx.lineWidth = unit * 0.9;
    const lines = (ls: GhostPose['near'], alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (const l of ls) l.forEach((p, i) => { const [x, y] = G(p); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
    };
    lines(g.far, 0.3);
    lines(g.near, 0.75);
    const [hx, hy] = G(g.head);
    ctx.beginPath();
    ctx.arc(hx, hy, Math.max(unit, g.r * dh), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /** Anel do alvo do gesto: traço discreto sempre, arco cheio na cor de destaque conforme a mão fica, rótulo da ação abaixo. */
  private drawHotspot(ctx: CanvasRenderingContext2D, spot: Hotspot, ox: number, oy: number, dw: number, dh: number, unit: number): void {
    const x = ox + spot.u * dw;
    const y = oy + spot.v * dh;
    const r = spot.r * dh;
    if (spot.shape === 'pill') { this.drawPill(ctx, spot, x, y, (spot.w ?? .3) * dw, r * 2, unit); return; }
    ctx.lineCap = 'round';
    ctx.lineWidth = unit * 0.8;
    ctx.strokeStyle = 'rgba(244, 238, 231, .45)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    if (spot.progress > 0) {
      ctx.lineWidth = unit * 1.6;
      ctx.strokeStyle = BADGE_COLOR;
      ctx.beginPath();
      ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * spot.progress);
      ctx.stroke();
      ctx.globalAlpha = 0.18 * spot.progress;
      ctx.fillStyle = BADGE_COLOR;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    const fontPx = Math.round(unit * 4);
    ctx.font = `600 ${fontPx}px Barlow, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(244, 238, 231, .9)';
    ctx.fillText(spot.label, x, y);
    ctx.textAlign = 'start';
  }

  /** Alvo em pílula (issue #42): fundo escuro translúcido, borda discreta, preenche da esquerda conforme a mão fica, rótulo com um quadradinho. */
  private drawPill(ctx: CanvasRenderingContext2D, spot: Hotspot, cx: number, cy: number, w: number, hgt: number, unit: number): void {
    const x = cx - w / 2, y = cy - hgt / 2, rr = hgt / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, hgt, rr);
    ctx.fillStyle = 'rgba(21, 19, 17, .62)';
    ctx.fill();
    if (spot.progress > 0) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = BADGE_COLOR;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x, y, w * spot.progress, hgt);
      ctx.restore();
    }
    ctx.lineWidth = Math.max(1.5, unit * 0.5);
    ctx.strokeStyle = spot.progress > 0 ? BADGE_COLOR : 'rgba(244, 238, 231, .5)';
    ctx.stroke();
    const fontPx = Math.round(Math.min(hgt * 0.42, unit * 4));
    ctx.font = `600 ${fontPx}px Barlow, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sq = fontPx * 0.55;
    const tw = ctx.measureText(spot.label).width;
    const startX = cx - (tw + sq + fontPx * 0.5) / 2;
    ctx.fillStyle = BADGE_COLOR;
    ctx.fillRect(startX, cy - sq / 2, sq, sq);
    ctx.fillStyle = 'rgba(244, 238, 231, .95)';
    ctx.textAlign = 'left';
    ctx.fillText(spot.label, startX + sq + fontPx * 0.5, cy + fontPx * 0.05);
    ctx.restore();
  }

  destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.ro?.disconnect();
    this.video.srcObject = null;
  }
}
