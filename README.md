<div align="center">

<img src="public/og.png" alt="MoveMove" width="640" />

# MoveMove

**Treino em casa, com alguém contando as repetições.**
**Home workouts, with someone counting your reps.**

[**move.mundocapi.com**](https://move.mundocapi.com) · [Coach](#movemove-coach)

</div>

---

## MoveMove Coach

A página inicial em `/` apresenta o MoveMove Coach e oferece acesso ao plano de treino e à biblioteca. O aplicativo abre em `/app/#/coach`. A biblioteca reúne exercícios por nível e por tipo, com instruções em português. Os novos movimentos estão disponíveis na prática manual e nas rotinas livres. Os treinos, planos e preferências ficam no navegador. A câmera usa os arquivos de pose servidos pelo próprio site e a orientação por voz usa uma voz local do dispositivo, quando disponível.

Com Node.js 22.19+ ou 24 LTS, execute:

```sh
npm ci
npm run setup
npm run build
npm run preview
```

Abra `http://localhost:5173`. O comando `npm run setup` prepara os arquivos de pose e baixa o modelo do MediaPipe se ele ainda estiver ausente. Para desenvolvimento, use `npm run dev`. Em outro dispositivo da rede local, habilite `MOVEMOVE_LOCAL_HTTPS=1` para testar a câmera em HTTPS.

Execute `npm run lint` para checar os tipos e `npm run test:coach` para testar as regras do Coach. Para rodar os testes de navegador, execute `npx playwright install chromium` e `npm run e2e` depois de compilar. A porta 4174 precisa estar livre.

| Caminho | Conteúdo |
| --- | --- |
| `index.html`, `src/landing/coach-landing.css` | Página inicial do site |
| `app/index.html` | Entrada do Coach |
| `src/app/coach/` | Telas, catálogo, planos e armazenamento |
| `src/pose/` | Câmera e detecção de pose no navegador |
| `public/` | Ícones, imagens e arquivos offline |
| `tests/coach/` | Testes unitários do Coach |
| `e2e/coach.spec.ts` | Testes de navegador do Coach |

## 🇧🇷 Português — documentação histórica do MoveMove clássico

O MoveMove usa a câmera do celular ou do computador para contar suas repetições, medir a amplitude de cada movimento e corrigir na hora. Sem conta e sem baixar nada: abre no navegador e funciona.

### O que ele faz

- **Monta o treino para você.** Escolha grupo muscular, objetivo, duração, nível e o que tem em casa. O treino sai pronto, com tempo e descanso certos.
- **Conta direito, não só conta.** Cada repetição ganha uma nota de amplitude. Desceu até o fim, fica verde. Ficou no meio do caminho, a articulação acende em laranja e a voz avisa.
- **Mostra o movimento.** Um boneco guia faz o exercício no ritmo certo, e o treino começa sozinho quando você está bem enquadrado.
- **Desafios por link.** Faça sua marca e mande no WhatsApp. Quem recebe faz o mesmo exercício na frente da câmera e vê na hora quem ganhou.
- **Histórico da semana.** Treinos, minutos, repetições e dias seguidos.
- **Jogos para o dia da preguiça.** Mini-jogos que se jogam com o corpo inteiro.

### Sua câmera fica com você

O vídeo é processado no próprio navegador. Nada é gravado nem enviado para servidor nenhum, e o histórico fica guardado só no seu aparelho. O MoveMove não tem conta, cadastro nem banco de dados.

### Como funciona por dentro

| Camada | O que é |
| --- | --- |
| Pose | [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker), rodando no navegador em WebAssembly |
| App de treino | TypeScript e DOM puro, sem framework (`src/app/`) |
| Jogos | [Phaser 4](https://phaser.io/) (`src/game/`) |
| Voz | Frases pré-geradas em MP3, com a voz do navegador como reserva |
| Build | [Vite](https://vite.dev/) |

As cenas e as telas nunca leem os pontos do corpo diretamente: tudo passa por uma camada de eventos e consultas em `src/pose/`, o que permite trocar o detector sem mexer no resto. A arquitetura está descrita em [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) e o índice de módulos em [`docs/CODEMAP.md`](docs/CODEMAP.md).

### Rodando na sua máquina

Use Node.js 22.19+ ou Node.js 24 LTS.

```bash
npm ci
npm run setup
npm run build
npm run preview # http://localhost:5173
```

O servidor de desenvolvimento usa HTTPS porque o navegador só libera a câmera em endereço seguro. Com `?debug=1` no endereço dá para testar pelo teclado, sem câmera.

#### Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento em localhost |
| `npm run build` | Confere os tipos e gera a versão de produção em `dist/` |
| `npm run preview` | Serve a versão de produção na sua máquina |
| `npm run lint` | Só confere os tipos |
| `npm run e2e` | Testes de ponta a ponta no build com Playwright |
| `npm run setup` | Baixa o modelo de pose e copia o WebAssembly |
| `npm run voz` | Gera de novo os MP3 da voz (precisa de `edge-tts` e `ffmpeg`) |

#### Atalhos de teste

Com `?debug=1` no endereço do app, a tela de treino aceita o teclado:

| Tecla | Ação |
| --- | --- |
| `p` | Pula a etapa de enquadramento |
| `r` | Conta uma repetição boa |
| `s` | Registra uma repetição rasa |
| `h` | Liga e desliga a sustentação (prancha e parecidos) |
| `n` | Vai para a próxima fase |

`?games=1` abre direto o módulo de jogos.

### MoveMove Coach

Na versão compilada, abra `http://localhost:5173/app/#/coach`. Câmera e áudio são opcionais. Use **Configurações e backup** para baixar recursos offline e exportar os dados locais. A prescrição e as demonstrações são experimentais.

Em **Coach → Exercícios**, use o filtro de nível (Iniciante, Intermediário, Avançado e Expert) com as categorias Força, Cardio, Core, Mobilidade e Yoga. Os novos movimentos têm instruções de execução em português e estão disponíveis na prática manual e nas rotinas livres. O catálogo usa como referência as listas intermediária e avançada da FitCraft.

Para os testes, rode `npm run test:coach`, `npm run lint`, `npm run build` e `npx playwright install chromium` antes de `npm run e2e`. Feche qualquer processo que estiver usando a porta 4174, que é reservada pelo Playwright nesta configuração. Para testar câmera em outro aparelho na rede local, habilite `MOVEMOVE_LOCAL_HTTPS=1` e use o servidor de desenvolvimento em HTTPS.

### Onde fica cada coisa

```
app/                  Entrada HTML do app (/app/)
index.html            Página inicial
src/
  app/                O app de treino: TypeScript e DOM puro
    screens/          Uma tela por arquivo (início, montar, treino, resumo, desafios…)
    services/         Regras sem DOM: catálogo, gerador de treino, máquina de
                      estados da sessão, estatísticas, desafios, voz, armazenamento
    ui/               Peças de interface compartilhadas (câmera, boneco, cartões)
  pose/               Camada de pose: câmera, suavização, ângulos, consultas
  game/               Jogos em Phaser: cenas, entidades, sistemas e detectores
  landing/            Código da página inicial
public/               Arquivos estáticos: voz, sprites, áudio, ícones
docs/                 Arquitetura, índice de módulos, jogos e catálogo de movimentos
e2e/                  Testes do Playwright
docker/               Configuração do nginx
```

Regras que o código segue:

- **A câmera tem um dono só.** Tudo passa por `getPoseRuntime()`; ninguém abre a câmera por conta própria.
- **Regra fica fora da tela.** `src/app/services/` não toca no DOM, o que mantém possível levar o app para React Native.
- **Importação relativa com extensão** (`./player.ts`, não `./player`).

### Como a contagem funciona

1. O MediaPipe devolve 33 pontos do corpo por quadro, que são suavizados para tremer menos.
2. Antes de cada exercício, o app espera até que as partes do corpo necessárias estejam visíveis e paradas. Os limites são frações do tamanho do corpo, não pixels, então a distância da câmera pesa menos.
3. Cada exercício tem um detector que acompanha um sinal (um ângulo ou uma distância) num ciclo de ida e volta e informa a repetição com a amplitude.
4. O `SessionRunner`, uma máquina de estados sem interface, transforma repetições e sustentações no fluxo do treino: preparo, execução, descanso, próximo exercício, fim.
5. O `blockStats` calcula ritmo e fadiga a partir do instante e da amplitude de cada repetição.

No resumo de cada exercício aparecem repetições, amplitude média, melhor e pior, a curva do movimento, o tempo de cada repetição e a fadiga (quanto as últimas ficaram mais lentas que as primeiras).

### Limitações

- Funciona melhor com o corpo inteiro na imagem, boa luz e o aparelho parado, mais ou menos na altura do quadril.
- Exercícios de chão (flexão, prancha, ponte) pedem a câmera de lado.
- Os ângulos são calculados em 2D a partir da imagem, então são estimativas, não medidas clínicas.
- No treino, só uma pessoa é acompanhada por vez.
- O MoveMove não substitui orientação profissional. Converse com um profissional de saúde antes de começar uma rotina de exercícios.

### Créditos

- Detecção de pose: [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker), do Google.
- Motor dos jogos: [Phaser](https://phaser.io/).
- Arte e efeitos sonoros dos jogos: [Kenney](https://kenney.nl) (Desert Shooter Pack, CC0).

### Licença

O código é público para leitura, mas **não é software livre**: todos os direitos reservados.

Você pode ler, estudar e rodar na sua máquina para uso pessoal. Não pode copiar, redistribuir, publicar derivados, hospedar para terceiros nem usar comercialmente sem autorização por escrito. O texto completo está em [`LICENSE`](LICENSE).

### Contato

Dúvida, ideia ou algo travou? Escreva para **suporte@mundocapi.com**.

---

## 🇺🇸 English — historical documentation for classic MoveMove

MoveMove uses your phone or laptop camera to count your reps, measure the range of motion of every movement and correct you on the spot. No account and nothing to install: it opens in the browser and just works.

> The app interface is in Brazilian Portuguese.

### What it does

- **Builds the workout for you.** Pick muscle group, goal, duration, level and the equipment you have at home. You get a ready-made session with the right work and rest times.
- **Counts properly, not just counts.** Every rep gets a range-of-motion score. Go all the way down and it turns green. Stop halfway and the joint lights up orange while the voice coach tells you.
- **Shows the movement.** An animated figure performs the exercise at the right pace, and the workout starts by itself once you are well framed.
- **Challenges by link.** Set your mark and send it over WhatsApp. Your friend does the same exercise in front of the camera and sees right away who won.
- **Weekly history.** Workouts, minutes, reps and streak.
- **Games for lazy days.** Mini-games you play with your whole body.

### Your camera stays with you

Video is processed inside the browser. Nothing is recorded or sent to any server, and your history is stored only on your device. MoveMove has no accounts, no sign-up and no database.

### Under the hood

| Layer | What it is |
| --- | --- |
| Pose | [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker), running in the browser on WebAssembly |
| Workout app | TypeScript and plain DOM, no framework (`src/app/`) |
| Games | [Phaser 4](https://phaser.io/) (`src/game/`) |
| Voice | Pre-generated MP3 lines, falling back to the browser's speech synthesis |
| Build | [Vite](https://vite.dev/) |

Scenes and screens never read raw body keypoints: everything goes through an event and query layer in `src/pose/`, so the detector can be swapped without touching the rest. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`docs/CODEMAP.md`](docs/CODEMAP.md) (both in Portuguese).

### Running it locally

Requires Node.js 22.19+ or Node.js 24 LTS.

```bash
npm install
npm run setup   # downloads the pose model and copies the WebAssembly files
npm run dev     # https://localhost:5173
```

The dev server uses HTTPS because browsers only allow camera access on secure origins. Add `?debug=1` to the URL to test with the keyboard, without a camera.

#### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with HTTPS |
| `npm run build` | Type-checks and builds for production into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Type-check only |
| `npm run e2e` | Playwright end-to-end tests |
| `npm run setup` | Downloads the pose model and copies the WebAssembly files |
| `npm run voz` | Regenerates the voice MP3s (needs `edge-tts` and `ffmpeg`) |

#### Debug shortcuts

With `?debug=1` in the app URL, the workout screen accepts the keyboard:

| Key | Action |
| --- | --- |
| `p` | Skips the framing step |
| `r` | Counts a good rep |
| `s` | Registers a shallow rep |
| `h` | Toggles the hold (plank-style exercises) |
| `n` | Jumps to the next phase |

`?games=1` opens the games module directly.

### Project structure

```
app/                  HTML entry point of the app (/app/)
index.html            Landing page
src/
  app/                The workout app: TypeScript and plain DOM
    screens/          One file per screen (home, builder, session, summary, challenges…)
    services/         Logic with no DOM: catalog, workout generator, session
                      state machine, stats, challenges, voice, storage
    ui/               Shared UI pieces (camera view, stick figure, stat cards)
  pose/               Pose layer: camera, smoothing, joint angles, queries
  game/               Phaser games: scenes, entities, systems and detectors
  landing/            Landing page code
public/               Static assets: voice pack, sprites, audio, icons
docs/                 Architecture, module index, games and movement catalog
e2e/                  Playwright specs
docker/               nginx configuration
```

Rules the code follows:

- **One owner for the camera.** Everything goes through `getPoseRuntime()`; nothing opens the camera on its own.
- **Logic stays out of the UI.** `src/app/services/` never touches the DOM, which keeps a React Native port possible.
- **Explicit extensions in relative imports** (`./player.ts`, not `./player`).

### How rep counting works

1. MediaPipe returns 33 body landmarks per frame, which are smoothed to reduce jitter.
2. Before each exercise, the app waits until the body parts it needs are visible and steady. Thresholds are fractions of body size rather than pixels, so distance from the camera matters less.
3. Each exercise has a detector that follows one signal (an angle or a distance) through a down-and-up cycle and reports the rep with its range of motion.
4. `SessionRunner`, a state machine with no UI, turns reps and holds into the workout flow: prepare, active, rest, next exercise, finish.
5. `blockStats` derives pace and fatigue from the timestamp and range of motion of each rep.

The summary of each exercise shows reps, average, best and worst range of motion, the movement curve, the time of each rep and fatigue (how much slower the last reps were than the first ones).

### Limitations

- Works best with the whole body in frame, good lighting and the device standing still at about hip height.
- Floor exercises (push-up, plank, bridge) need the camera placed sideways.
- Angles are computed in 2D from the image, so they are estimates, not clinical measurements.
- Only one person is tracked during a workout.
- MoveMove is not a substitute for professional guidance. Talk to a health professional before starting an exercise routine.

### Credits

- Pose estimation: [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) by Google.
- Game engine: [Phaser](https://phaser.io/).
- Game art and sound effects: [Kenney](https://kenney.nl) (Desert Shooter Pack, CC0).

### License

The code is public for reading, but it is **not open source**: all rights reserved.

You may read it, study it and run it on your own machine for personal use. You may not copy, redistribute, publish derivative works, host it for others or use it commercially without prior written permission. The full text is in [`LICENSE`](LICENSE).

### Contact

Questions, ideas or something broke? Write to **suporte@mundocapi.com**.

---

<div align="center">

Feito por [MundoCapi](https://mundocapi.com) · Made by [MundoCapi](https://mundocapi.com)

</div>
