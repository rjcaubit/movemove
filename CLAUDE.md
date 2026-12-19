# Movemove — Instruções para Claude

> Herda de `/Users/rjcaubit/Dev/CLAUDE.md` (workspace global). Este arquivo só
> registra o que é específico do **movemove** — produção, deploy, gotchas.

## Produção

O site (https://move.mundocapi.com; `move.callbit.com.br` redireciona 301 pra cá, por regra da Cloudflare) é
servido pelo **Cloudflare Pages**, projeto `movemove` (`movemove-1nn.pages.dev`), desde 19/12/2026. Não há servidor
nem container em produção. Cabeçalhos (câmera em `/app/`, cache do service worker, do modelo e dos bundles) ficam em
`public/_headers`. O `Dockerfile` e o `docker/nginx.conf` servem só para rodar a imagem localmente.
**Este repositório é público: endereço de servidor, usuário e chave de acesso não entram aqui.**

### Deploy

```bash
npm run build && scripts/deploy.sh
```

O script publica o `dist/` com `wrangler pages deploy` (wrangler logado na conta). Cada publicação fica guardada no
Pages; para voltar atrás, use Rollback em Workers & Pages → movemove → Deployments. Depois, conferir:

```bash
curl -sI https://move.mundocapi.com/app/ | head -1
```

## Regras críticas — específicas do movemove

- **Deploy em produção exige confirmação explícita** do usuário, mesmo com a chave disponível. Não publicar sem um "vai" claro.
- **Não tem backend nem DB ainda.** O `docker-compose.yml` só sobe `frontend` (nginx). Os blocos de backend/db estão comentados — quando entrarem, seguirão portas 3301 / 55432 da workspace.
- **Nada de dado de acesso no repositório.** Chaves ficam só em `~/.ssh`; a pasta `keys/` está no `.gitignore` e deve continuar vazia de chave privada. Redobrar atenção em `git add -A`.

## Stack-específico

- **Phaser 4 ESM sem default export** — sempre `import * as Phaser from 'phaser'`.
- **Pose layer é invariante.** Cenas Phaser nunca leem `keypoints` crus — usam `EventDetector` (bus) ou helpers de `src/pose/spatialQueries.ts`. Trocar driver de pose (futuro: MoveNet) não deve tocar cenas.
- **Imports relativos com extensão explícita** (`./Player.ts`, não `./Player`).
- **App × jogos (MoveMove 2.0):** UI principal em `src/app/` (TS/DOM, sem Phaser); lógica de negócio em `src/app/services/` (sem DOM). Phaser só dentro da aba Jogos via `src/game/launch.ts`. Câmera tem dono único: `getPoseRuntime()` — nunca chamar `detector.openCamera` direto.
- **Voz do app = MP3 pré-gerado** (Francisca neural +25%, `public/voice/francisca-25/`). Frases vivem em `src/app/services/voiceLines.ts`; **mudou frase ou catálogo → rodar `npm run voz`** (precisa `edge-tts` + `ffmpeg`). Frase sem MP3 cai sozinha na voz do navegador.
- **`?debug=1` no app:** na tela de treino, `p` pula a preparação, `r` = rep boa, `s` = rep rasa, `h` = alterna prancha, `n` = próxima fase. `?games=1` abre o módulo de jogos direto.
- **`?debug=1`** ativa keyboard fallback + painel debug + `__movemoveDebug` no `window`. Suporte a `?seed=N`, `?demo=1`, `?landscape=1`/`?portrait=1`, `?dance=check`.
- **Identidade visual "Brasa"** (`docs/design/IDENTIDADE.md`): tokens `--mv-*` em `src/app/coach/coach.css`, fontes Barlow self-hosted em `public/fonts/` (CSP `default-src 'self'`: nada de Google Fonts). Landing usa os mesmos valores em `src/landing/coach-landing.css`. Treino guiado tem dois layouts (palco × cards) escolhidos por `localStorage['mm2.coach.stage']`; é período de comparação.
- **Prescrição do plano (issue #21):** `PRESCRIPTION` em `src/app/coach/model.ts` dá, por nível, séries (2→3 no iniciante a partir da 3ª semana; 3; 3; 4), descanso (45/60/60/90 s, issue #32), faixa de reps por padrão de movimento (`PATTERN`: empurrar, puxar, pernas, quadril, core, condicionamento, mobilidade) e segundos de isométrico. A sessão segue a ordem de padrões do objetivo (`SESSION`), as reps sobem do piso ao topo em 4 semanas (`cycleWeek`) e o orçamento de tempo corta exercícios até 3, depois séries, depois descanso (`fitBudget`). Bloco por reps conta para cima no treino e termina pela meta; `seconds` é só o teto de referência (`reps × ritmo × TEMPO[nível] + 5 s`). Base: `docs/coach/PESQUISA-SERIES.md`. Não é validação clínica.
- **Treinar fora do dia (issue #37):** `trainWindow(plan, day, today)` em `model.ts` diz se o dia é `today`, `late` (planejado que passou sem resultado) ou `early` (próximo planejado, sem pendência até hoje); a casa, a tela do dia e o treino seguem a mesma regra, e o resultado fica no dia planejado. Calendário mostra ponto colorido por estado (atrasado em vermelho). **Rotinas:** modelos em quatro níveis em `school.ts` (`presetsFor`, só tapete/cadeira) com "Treinar agora" (issue #38). **Evolução (issue #39):** dados puros em `progress-data.ts` (mapa do ciclo, semanas, recordes com data, sequência, medidas); a tela desenha SVG com `s()`.
- **Treino guiado:** séries por bloco (`SetSpec.series`, pausa = descanso da rotina), modo automático com contagem 3-2-1-Vai (`mm2.coach.auto`, ligado por padrão) e voz local (`mm2.coach.voice`). No palco, voz, automático e layout ficam no menu "Ajustes do treino" (issue #34). "Refazer série/bloco" volta para a série em andamento ou para a que acabou de fechar (o `rewind` do checkpoint guarda o que desfazer); "Refazer treino" no resumo recomeça do zero (issue #23). `#/coach/lab` testa cada detector e exporta `movemove-detectores.json`.
- **Modo personal (issue #33):** `mm2.coach.personal` = off | f | m. Frases em `src/app/coach/personal-lines.ts` (fonte única), fila e player em `personal.ts` (`VoicePack` por pasta `public/voice/personal-<voz>/`). **Mudou frase, dica de detector ou nome de exercício → rodar `scripts/personal-voice/gerar.py` nas duas vozes** (Higgs Audio v3 local, ~25 min por voz; receita em `docs/coach/VOZ-PERSONAL.md`). Frase sem MP3 cai na voz do navegador.
- **Câmera por exercício:** um exercício só ganha detector por `CAMERA_SUPPORT` em `src/app/coach/catalog.ts` (id → detector + lado da câmera), e só quando o sinal medido é o movimento principal; os ids de detector nomeiam o sinal (`hipHinge`, `curl`), não o exercício. Tabela e limites em `docs/coach/DETECTORES.md`. Esqueleto branco (procurando) → verde (enquadrado), plim por repetição completa, dica por detector em `src/app/coach/form-cues.ts` e `score` por bloco no resumo ("Execução pela câmera"). Vídeo sempre sem corte (`contain`); "Trocar câmera" usa `prefs.cameraId`. "Estimativa de movimento" (`mm2.coach.estimate`, em `camera-prefs.ts`) dispensa o enquadramento de corpo inteiro e avalia só pelas articulações do movimento, com boneco verde-limão. Palco tem "Tela cheia"; com a câmera ligada, manter a mão 1,5 s no alvo da direita pausa e retoma e no da esquerda fecha a série (`hand-dwell.ts`, issues #29 e #31); a contagem só começa depois de 3 s seguidos de boneco verde, com silhueta-guia tracejada no vídeo (`CameraView.setGuide`, issue #35), e a meta de reps batida pela câmera fecha a série no automático; no descanso a câmera fica aberta já no próximo exercício, com os anéis Pausar/Retomar e Pular e o boneco do próximo exercício (issue #36); girar o aparelho reabre a câmera na orientação nova (issue #30). **Espelho de academia (issue #42):** com a câmera contando, o palco (`.coach-stage.is-mirror`) mostra a repetição como número gigante, o relógio num chip de estado, ângulos das articulações lidas (`joint-angles.ts`, via `SkeletonStyle.badges`), cartão de correção sobre o vídeo (`showCue`) e o alvo "Finalizar série" como pílula (`DwellTarget.shape = 'pill'`); o aviso de enquadramento é desenhado no quadro pela `CameraView.setGuide(on, label)`. No catálogo, o boneco do card anima ao passar o mouse, focar ou tocar (issue #40). O lab desenha o boneco de referência sobre o vídeo (`setOverlay`: `ghost`, `focus`, `frozen`; `CameraView.setGhost`), escalado pela altura em pé e ancorado nos pés e no quadril, e colore as articulações do detector pelo acerto (issue #41).
- **Catalog Lingui ainda em identity fallback** (`{}`) — strings retornam o próprio msgid. Quando compilar `pt-BR.po`, atualizar `src/i18n/strings.ts`.

## Documentação canônica do projeto

| Doc | Conteúdo |
|-----|----------|
| `docs/CODEMAP.md` | Estrutura, módulos, padrões, ADRs |
| `docs/MODULES.md` | Tabela módulos × responsabilidades × arquivos × deps |
| `docs/GAMES.md` | Mecânica/gestos/duração de cada mini-jogo |
| `docs/ARCHITECTURE.md` | Camadas, comunicação, deploy, runtime |
| `docs/movimentos.md` | Catálogo de movimentos detectáveis + pictogramas |
| `docs/ANDROID.md` | Plano para virar app Android (TWA primeiro, Capacitor depois, Play Store); issue #28 |

## Handoff MoveMove Coach

Para concluir o Coach, leia `docs/coach/BACKLOG-FINAL.md` e `docs/coach/PROMPT-CLAUDE-CODE.md` antes de editar. As evidencias anteriores estao em `docs/coach/ENTREGA-CONSOLIDADA.md` e `docs/coach/TESTES-*.txt`. A missao e fechar o escopo completo incrementalmente e entregar um candidato testavel, preservando o legado. Nao publicar sem autorizacao e nao declarar validacao fisica/profissional inexistente.

## Estado da continuação local

Confira [o estado por ID](docs/coach/STATUS-IMPLEMENTACAO.md), [os testes da build](docs/coach/RELATORIO-LOCAL.md) e [as licenças e a homologação](docs/coach/LICENCAS-E-HOMOLOGACAO.md). Os testes de navegador usam o preview da build. `npm run setup` valida ou baixa o modelo e copia as variantes WASM do pacote instalado.
