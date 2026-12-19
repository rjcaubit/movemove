# CODEMAP — Movemove

> Atualizado: 2026-12-02 (MoveMove Coach — módulo coach completo com avatar anatômico, plano adaptativo, biblioteca de 157 exercícios e câmera ao vivo; landing pública)
> Fonte da verdade sobre estrutura, módulos e padrões do projeto.

## Status do projeto

**MoveMove Coach (atual):** o produto é agora um **app de treino em casa guiado pela câmera**, acessível em `https://move.mundocapi.com`. A landing pública (`index.html`) leva para o app Coach (`app/index.html` → `src/app/main.ts`). A UI principal é TS/DOM em `src/app/`, roteada por hash sob `#/coach/…` (Hoje, Meu plano, Rotinas, Exercícios, Evolução). O módulo Coach (`src/app/coach/`) gerencia plano de 30 dias, currículo progressivo, avatar anatômico 3D, câmera ao vivo com feedback de reps, avaliação inicial e adaptação automática de carga. Câmera + MediaPipe têm dono único: `src/pose/runtime.ts` (`getPoseRuntime()`). Dados em `localStorage` (`mm2.coach`, `mm2.prefs`). Service Worker (`public/sw.js`) para offline. O módulo de jogos Phaser ainda existe em `src/game/` mas não é a rota principal.

**MoveMove 2.0 (legado ativo):** UI original em `src/app/` com abas Treino · Desafios · Jogos · Histórico, rotas `#/`, `#/montar`, `#/sessao`, `#/resumo`, `#/desafios`, `#/jogos`, `#/historico`. Phaser carrega via import dinâmico (`src/game/launch.ts`) apenas quando a aba Jogos abre um jogo.

Histórico anterior:

**Fase atual:** 2+ (cardio + missões + narrador) com Issue #14 WIP (catálogo de jogos lúdicos, assets Kenney, 2P, Rec) e Issue #15 adicionando NinjaFruit (cortar frutas com mão dominante, evitar bombas). Hub categorizado (Cardio / Ritmo / Mira — 4 jogos). Todo mini-jogo (incl. Runner) passa por `BodyCheck` antes de calibrar. Persistência via `localStorage` + IndexedDB (`idb-keyval`).

**Frontend-only por enquanto:** o `docker-compose.yml` só sobe o `frontend` (nginx servindo `dist/`). Backend e DB estão **comentados** no compose — quando entrarem, seguirão as portas-padrão da workspace (3301 / 55432).

## Stack

- **Bundler/dev:** Vite 6 (HTTPS local via `vite-plugin-mkcert`)
- **Linguagem:** TypeScript 5.6 (build via `tsc -b && vite build`)
- **Engine de jogo:** **Phaser 4.x** (ESM sem default — `import * as Phaser`) — ADR-4
- **Pose detection:** `@mediapipe/tasks-vision@^0.10` (Pose Landmarker, modelo `lite`, 33 keypoints)
- **i18n:** `@lingui/core@^4` (catalog `pt-BR.po` ainda vazio → identity fallback via `i18n._()`)
- **Persistência:** `localStorage` (recorde, settings, idade, volumes) + `idb-keyval@^6` (profile, runHistory, recordedExercises)
- **Áudio:** `Phaser.Sound` + Web Speech API (TTS pt-BR pro narrador) + `MidiPlayer` (sintetizador WebAudio próprio para `@tonejs/midi`)
- **Deploy:** Cloudflare Pages, projeto `movemove` (`scripts/deploy.sh`); container Docker com nginx só para uso local
- **E2E:** Playwright (HTTPS via mkcert; `--use-fake-device`)

## Estrutura

```
movemove/
├─ EXERGAME_PROJETO.md           # spec original do produto
├─ docker-compose.yml            # só frontend (nginx)
├─ Dockerfile                    # nginx:alpine servindo dist/
├─ docker/nginx.conf             # SPA fallback + cache + proxy /api comentado
├─ docs/
│  ├─ CODEMAP.md                 # ESTE arquivo
│  ├─ MODULES.md                 # tabela módulos × responsabilidades
│  ├─ GAMES.md                   # mini-games (mecânica, gestos, duração)
│  ├─ ARCHITECTURE.md            # camadas, comunicação, runtime
│  ├─ CHANGELOG.md
│  ├─ movimentos.md              # catálogo de movimentos detectáveis + pictogramas
│  ├─ design/IDENTIDADE.md       # identidade visual "Brasa": tokens, tipografia, palco × cards, regras de câmera
│  └─ sdd/ISSUE_{n}/             # specs SDD
├─ src/
│  ├─ main.ts                    # bootstrap do app (startMoveMove)
│  ├─ app/                       # App principal (TS/DOM, sem Phaser)
│  │  ├─ main.ts                 # shell Coach + roteador; ?games=1 abre jogos
│  │  ├─ app.css                 # tokens do app base (Sora, usado pelo módulo legado de jogos)
│  │  ├─ router.ts / state.ts    # rotas por hash; estado em memória entre telas
│  │  ├─ games.ts                # camada #game-layer que sobe/derruba o Phaser
│  │  ├─ coach/                  # MoveMove Coach — módulo de treino guiado
│  │  │  ├─ model.ts             # tipos (Plan, Routine, Day, Result), GOALS, LEVELS, validadores; PRESCRIPTION/PATTERN/SESSION e generatePlan (ver docs/coach/PESQUISA-SERIES.md)
│  │  │  ├─ catalog.ts           # 157+ exercícios Coach (superset do legado); COACH_ANIMATIONS; CAMERA_SUPPORT (id → detector, ver docs/coach/DETECTORES.md)
│  │  │  ├─ library-exercises.ts # exercícios avançados/intermediários (nível, categorias)
│  │  │  ├─ store.ts             # CoachStore — CRUD de plano, rotinas e resultados em localStorage
│  │  │  ├─ adaptive.ts          # proposeAdaptation() — algoritmo de ajuste de carga
│  │  │  ├─ school.ts            # FAMILIES (relações entre exercícios), breathing(), breathing
│  │  │  ├─ assessment.ts        # avaliação inicial (questionário + testes físicos opcionais)
│  │  │  ├─ avatar.ts            # AnatomicalAvatar — rig 3D WebGL (ombros, core, pernas, etc.)
│  │  │  ├─ anatomical-avatar.ts # renderizador do avatar anatômico (canvas WebGL)
│  │  │  ├─ avatar-assets.ts     # assets visuais do avatar (geometrias, cores por grupo muscular)
│  │  │  ├─ live-camera.ts       # LiveCamera — contador de reps por câmera em tempo real
│  │  │  ├─ lab.ts               # Testar detectores (#/coach/lab): câmera ao vivo, métricas, vereditos e exportação
│  │  │  ├─ beeps.ts             # bipes da contagem 3-2-1-Vai e do fim do tempo (Web Audio, sem arquivos)
│  │  │  ├─ chrome.ts            # coachHeading, coachIcon, layout shell Coach
│  │  │  ├─ screens.ts           # telas Coach: Hoje, Meu Plano, Rotinas, Exercícios, Evolução
│  │  │  ├─ offline-settings.ts  # configurações offline (modelo, qualidade, permissões)
│  │  │  └─ coach.css            # identidade "Brasa" (--mv-*; Barlow; shell, telas e palco de treino) → docs/design/IDENTIDADE.md
│  │  ├─ services/               # lógica agnóstica de plataforma (porta p/ React Native)
│  │  │  ├─ catalog.ts           # 18 exercícios legado (base do Coach)
│  │  │  ├─ generateWorkout.ts   # generateWorkout(options, seed) — regra local, trocável por IA
│  │  │  ├─ sessionRunner.ts     # máquina de estados treino/desafio (tempo via tick(now))
│  │  │  ├─ challenges.ts        # payload base64url, modos, marcas, wa.me
│  │  │  ├─ history.ts / prefs.ts / storage.ts (KV adapter) / coach.ts (voz) / format.ts
│  │  ├─ screens/                # home, builder, session (preparação+treino+descanso),
│  │  │                          # summary, challenges, challengeCreate/Receive/Result, history, games
│  │  └─ ui/                     # dom.ts (h/s/ícones/anel), figure.ts (boneco SVG), cameraView.ts
│  ├─ shared/
│  │  ├─ figurePoses.ts          # poses do boneco (frontal legado + keyframes + GUIDE_ANIMATIONS)
│  │  ├─ guideRig.ts             # rig de guias (skeleton helper compartilhado)
│  │  ├─ standingGuides.ts       # animações de exercícios em pé (standingGuideAnimations)
│  │  ├─ equipmentGuides.ts      # animações com equipamento (equipmentGuideAnimations)
│  │  └─ floorGuides.ts          # animações no chão (floorGuideAnimations)
│  ├─ tuning.ts                  # constantes ajustáveis (velocidade, FX, age groups)
│  ├─ styles.css
│  ├─ pose/                      # camada de pose (invariante entre cenas)
│  │  ├─ types.ts                # KP enum, Keypoint, PoseFrame, Baseline, GameEvent
│  │  ├─ config.ts               # POSE_CONFIG (emaAlpha, thresholds)
│  │  ├─ poseDetector.ts         # MediaPipe wrapper + getUserMedia (suporta 2 streams)
│  │  ├─ smoother.ts             # EMA α=0.5 (default)
│  │  ├─ oneEuroSmoother.ts      # One Euro Filter alternativo (não-default)
│  │  ├─ runtime.ts              # PoseRuntime: dono único de câmera+modelo (app e jogos)
│  │  ├─ bodyFraming.ts          # "corpo inteiro visível" puro (BodyCheck + Preparação)
│  │  ├─ calibration.ts          # 4 baselines em 2s contínuos
│  │  ├─ events.ts               # 6 heurísticas (jump/duck/lane/jack/arms_up/cadence)
│  │  └─ spatialQueries.ts       # handAt, trunkRotationAngle, bothHandsAbove, etc.
│  ├─ debug/
│  │  └─ keyboard.ts             # ?debug=1 keyboard fallback
│  ├─ i18n/
│  │  └─ strings.ts              # wrapper @lingui/core (identity até catalog compilar)
│  ├─ ui/                        # overlays HTML (acima do canvas)
│  │  ├─ debugPanel.ts
│  │  ├─ keypointOverlay.ts      # esqueleto + HandGlow opcional
│  │  └─ errorScreen.ts          # fallback fatal
│  └─ game/                      # camada Phaser
│     ├─ launch.ts               # launchGames(parent, {scene}) — entrada do módulo de jogos
│     ├─ orchestrator.ts         # boot Phaser.Game; AppRefs em registry; 2P stream
│     ├─ config.ts               # GAME_CONFIG (mundo pseudo-3D + zonas + falling mode)
│     ├─ scenes/                 # cenas Phaser (26 cenas ativas)
│     ├─ entities/               # objetos no mundo (Player, Obstacle, Coin, NPCs, etc.)
│     ├─ systems/                # gameplay systems (energia, missões, áudio, road, FX)
│     ├─ storage/                # ProfileStore, RunHistoryStore, RecordedExercisesStore
│     ├─ i18n/
│     │  └─ narratorLines.ts     # frases do narrador por evento
│     └─ ui/                     # overlays Phaser (HUD, EnergyBar, CameraBackdrop, FX)
├─ scripts/
│  ├─ deploy.sh                  # publica o dist/ no Cloudflare Pages (wrangler)
│  ├─ pose-assets.mjs            # copia WASM do @mediapipe/tasks-vision para public/wasm/
│  └─ coach-offline.mjs          # gera manifesto offline (sw.js precache list)
├─ public/
│  ├─ manifest.webmanifest       # PWA (display: browser — sem standalone por causa de iOS+câmera)
│  ├─ sw.js                      # Service Worker (gerado por coach-offline.mjs, precache 18 recursos)
│  ├─ _headers                   # cabeçalhos do Cloudflare Pages (câmera, cache)
│  ├─ icons/                     # 192/512
│  ├─ coach/                     # assets estáticos do Coach (imagens landing)
│  │  ├─ coach-hero.webp
│  │  └─ landing-training.webp
│  ├─ models/pose_landmarker_lite.task    # gitignored, baixado em `npm run setup`
│  ├─ wasm/vision_wasm_internal.{wasm,js} # copiados de @mediapipe/tasks-vision
│  ├─ data/missions.json         # 7 templates de missões diárias
│  └─ assets/
│     ├─ sprites/                # ~64 sprites (Kenney + custom): inimigos, animais,
│     │                          # power-ups, obstáculos, cenário, pictogramas
│     ├─ kenney_desert/          # background pack
│     ├─ bg/                     # backgrounds custom
│     ├─ audio/                  # MIDI tracks + SFX
│     ├─ fonts/                  # Barlow + Barlow Condensed (woff2, OFL) do Coach e da landing; VT323 dos jogos
│     └─ sounds/                 # SFX tradicionais
├─ e2e/                          # Playwright
│  ├─ mm2-app.spec.ts            # treino ponta a ponta + desafio entre 2 contextos
│  └─ issue-{3,4}-flow.spec.ts   # jogos (via ?games=1)
├─ load-tests/
└─ keys/                         # gitignored — certs locais
```

## Cenas Phaser registradas

Todas registradas no `orchestrator.ts` (`new Phaser.Game({ scene: [...] })`).

| Cena | Categoria | Função |
|------|-----------|--------|
| `Boot` | Infra | Carrega assets iniciais |
| `Welcome` | Menu | Tela inicial com botões "Jogar" / "Configurações" |
| `Loading` | Infra | Inicializa MediaPipe + abre câmera (idempotente) |
| `Tutorial` | Onboarding | 3 slides (1× por device) |
| `Calibration` | Pose | Captura 4 baselines |
| `BodyCheck` | Pose | Valida enquadramento antes de mini-jogo (1P/2P) |
| `Play` | Runner | Endless runner pseudo-3D (cardio principal) |
| `GameOver` | Runner | Fallback (Summary é o destino default) |
| `Demo` | Debug | `?demo=1` cenário sem câmera/colisão |
| `Settings` | Menu | Volumes, narrador, captions, idade |
| `Summary` | Runner | Pós-corrida: dist+coins+sparkline+missões |
| `WaterBreak` | Runner | Modal a cada 8min cumulativos |
| `MiniGamesHub` | Menu | Hub dos mini-games |
| `MiniGameResult` | Mini-game | Tela de resultado + "next" da Sessão Guiada |
| `CatchBicho` | Mini-game | Pega o bicho (60s) |
| `TrunkTwist` | Mini-game | Roda tronco (~60s) |
| `BellRinger` | Mini-game | Toca o sino (75s) |
| `ChickenGame` | Mini-game | Galinha — flap+scratch (70s) |
| `DanceDance` | Mini-game | DDR com pictogramas (~75s) |
| `HelicopterGame` | Mini-game | Helicóptero — pula pra subir (60s, gravidade progressiva) |
| `NinjaFruit` | Mini-game | Corta frutas, evita bombas — mão dominante auto-detectada, 3 vidas, combo |
| `CanoeGame` | Mini-game | Remo alternado top-down, avatar sprite, PIP camera, sem CameraBackdrop |
| `CastorGame` | Mini-game | Whack-a-mole 1P/2P (60s) |
| `CastorModePicker` | Mini-game | Picker 1P/2P → BodyCheck → Castor |
| `GuidedSession` | Sessão | Ciclos rest/exercise (5/7/10/15min) |
| `GuidedSessionPicker` | Sessão | Picker de duração |
| `Rec` | Ferramenta | Gravador de movimentos (15s) + replay |

> Detalhe de cada jogo (gestos, mecânica, duração, scoring): ver **`docs/GAMES.md`**.

## Padrões canônicos

- **Cenas Phaser nunca leem keypoints crus.** Subscrevem ao bus do `EventDetector` (`EventTarget`) ou usam helpers `spatialQueries.ts` (`handAt`, `trunkRotationAngle`, etc.). Garantia: pose layer é trocável.
- **Refs compartilhadas via `Phaser.Game.registry`** (chave `'refs'` → `AppRefs`). Helper `getRefs(scene)`.
- **Pose layer com RAF próprio**, independente do `Phaser.Game.loop` — calibração e eventos não param se cena pausa.
- **Suporte 2 jogadores:** detector emite `onFrame2`, smoother próprio (`smoother2`), e `AppRefs.onSmoothedFrameP2` permite inscrever segundo stream (usado em `CastorGame` 2P).
- **Thresholds proporcionais ao corpo detectado** (`H_corpo`, fração de altura), nunca em pixels.
- **Strings em PT-BR** centralizadas em `src/i18n/strings.ts` via `i18n._()` (Lingui).
- **Modo debug `?debug=1`:** keyboard fallback completo (Space/↑↓←→/J/R) + painel debug HTML por cima do canvas. `?seed=N` torna spawning determinístico. `?demo=1` ativa cena Demo. `?landscape=1` / `?portrait=1` força orientação. `?dance=check` modo curadoria do DanceDance.
- **Imports relativos com extensão explícita** (`./Player.ts`).
- **Phaser ESM:** `import * as Phaser from 'phaser'`.
- **Sons gated por `cache.audio.exists()`** — `play()` no-op se asset não carregou.
- **Texturas com fallback procedural:** `textureGen.ensureTexture()` gera placeholder se PNG não existe.
- **Sem `display: standalone` no manifest** (risco iOS PWA + getUserMedia).
- **Spawning seedável** via `?seed=N`.
- **Orientação responsiva:** `main.ts` ajusta `GAME_CONFIG.width/height` para casar com viewport real (retrato → 720×altura-proporcional).

## ADRs aplicáveis (do study #1)

- **ADR-1** ✅ — strings em `src/i18n/strings.ts`. **Fase 2 evoluiu** para wrapper `@lingui/core` (catalog vazio = identity fallback).
- **ADR-2** ⏳ parcial — system fonts (`VT323`, `ui-monospace`) com stroke como aproximação de bitmap font; bitmap font real continua follow-up.
- **ADR-4** ✅ — Phaser 4 adotado.
- **ADR-5** ⏳ — EMA α=0.5 default; `OneEuroSmoother` existe mas não-ativado.
- **ADR-6** ⏳ parcial — pseudo-3D Enduro/Out Run + paralax adotados; sprites Kenney **agora carregados** (Issue #14, ainda em refinamento) com fallback procedural via `textureGen`.

## Histórico SDD

| Issue | Tipo | Título | Status |
|-------|------|--------|--------|
| #1 | study | Viabilidade técnica e roadmap das Fases 0-3 | Aberta (pai conceitual) |
| #2 | feat | Fase 0 — PoC de detecção de pose | Encerrada |
| #3 | feat | Fase 1 — endless runner mínimo | Mergeada ✅ |
| #4 | feat | Fase 2 — exercício saudável + mini-jogos | Mergeada ✅ |
| #5 | feat | Fase 3 — conteúdo, progressão, 2P | Aberta (parcialmente coberta por #14) |
| #14 | improve | Catálogo de jogos lúdicos + assets Kenney + 2P + Rec | **WIP** |
| #15 | feat | Ninja Fruit — mini-jogo de cortar frutas com mão dominante | **WIP** |
| #16 | feat | CanoeGame — mini-jogo de remo top-down + PIP camera | **WIP** |

## Achados acumulados

- **Bundle ~10MB gzip** (Phaser 4 ~250KB + MediaPipe lite ~5.5MB + WASM ~11MB descompactado). RNF04 (`<5MB`) deprecado.
- **iOS PWA + getUserMedia** — não usar `display: standalone`.
- **Phaser 4 ESM sem default export** — sempre `import * as Phaser`.
- **Vite + mkcert obriga Playwright HTTPS** (baseURL `https://localhost:5173`, `ignoreHTTPSErrors: true`).
- **MidiPlayer caseiro tem qualidade limitada** (oscilador triangle + ruído branco para drums) — para produção, considerar fluidsynth offline.
- **2 streams de pose simultâneos** funcionam via `poseDetector.onFrame2` (jogador 2 = lado direito do frame, estimativa de bounding box).

## Polish pendente

- ADR-2 completo (bitmap font pixel art).
- Música real curada + voz neural pré-gravada (tornar narrador menos sintético).
- Sprites Kenney 100% (alguns ainda procedurais — coin, log, banner, etc.).
- Catalog `pt-BR.po` compilado (hoje strings rodam em identity fallback).

## Próximas fases

- **Fase 3 (#5)** — troca pose driver para MoveNet MultiPose (2P estável), mundos/temas plugáveis, múltiplos personagens, modo dois jogadores em todos os jogos.
- **Backend** — quando entrar, descomentar serviço no `docker-compose.yml` e proxy `/api/` no `nginx.conf` (porta 3301 conforme convenção da workspace).

## MoveMove Coach

- `src/app/coach/model.ts` mantém calendário, geração determinística e regras de validação.
- `src/app/coach/store.ts` normaliza backups e reconcilia as réplicas locais. O adaptador de preferências e o histórico do MoveMove permanecem em `src/app/services/`.
- `src/app/coach/catalog.ts` e `school.ts` expõem exercícios, famílias e links de estudo.
- `src/app/coach/avatar.ts` seleciona a demonstração. O carregador GLB reside em `anatomical-avatar.ts` e usa o registro `avatar-assets.ts`.
- `scripts/pose-assets.mjs` valida o modelo e copia os arquivos WASM. `scripts/coach-offline.mjs` gera o manifesto offline do build.
