# Detectores de movimento do Coach

> Issue #20 (03/12/2026). Fonte: `src/game/systems/exerciseRepDetectors.ts` (detectores) e
> `CAMERA_SUPPORT` em `src/app/coach/catalog.ts` (quem usa qual). Validação real: `#/coach/lab`.

Um exercício tem "câmera opcional" quando `cameraReady(id)` é verdadeiro: ele não é `manualOnly` e o seu
`detector` existe no registro do seu tipo (`DETECTORS` para reps, `HOLD_DETECTORS` para tempo). Os 31
exercícios do catálogo legado já nascem com detector. Os 10 extras do Coach e os 116 da biblioteca de
referência nascem manuais; `CAMERA_SUPPORT` liga 83 deles a um detector cujo sinal é o movimento principal.

A regra para entrar no mapa: **o que o detector mede tem de ser o que o exercício faz**. Variações que
mudam só a pegada, o implemento ou o ritmo (rosca Zottman, supino Tate, flexão diamante) compartilham o
detector do movimento-base. Exercícios cujo sinal não aparece numa câmera 2D (torções deitadas, posturas
de yoga, movimentos de um braço só vistos de frente) seguem manuais.

## Detectores por sinal

| Detector | Classe | Câmera | Sinal | Usado por |
|---|---|---|---|---|
| `squat`, `sumoSquat`, `jumpSquat`, `squatCycle` | `SquatCycleRep` | frente | queda do quadril em coxas | agachamentos, agachamento parcial, agachamento com queda |
| `lunge` | `SquatCycleRep(0.7)` | frente | queda do quadril (menor) | afundos, búlgaro, base dividida, afundo com salto |
| `lateralLunge`, `skater`, `sideStep` | `HipShiftRep` | frente | quadril sai do centro, alternado | afundo lateral, patinador, passos laterais |
| `highKnee`, `elbowToKnee`, `march` | `HighKneeRep` | frente | joelho sobe em relação ao quadril, alternado | joelho alto, corrida, marcha controlada |
| `buttKick` | `ButtKickRep` | frente | calcanhar sobe atrás | chute no glúteo |
| `crossKick`, `twistKneePull` | `CrossBodyRep` | frente | mão perto do joelho oposto | chute cruzado, toque cruzado no pé, chute com toque |
| `calfRaise` | `CalfRaiseRep` | frente | cabeça sobe ~2 % da altura | panturrilha, elevação dos calcanhares, saltitos |
| `jumpingJack` | `JumpingJackRep` | frente | pernas abrem e braços sobem | polichinelo, polichinelo frontal |
| `burpee` | `BurpeeRep` | frente | quadril vai ao chão e volta | burpee |
| `armsUp`, `shoulderCircle` | `ArmsUpCycleRep` | frente | os dois pulsos acima dos ombros e voltam | passada com braços, push press, Arnold, mobilidade de ombros |
| `lateralRaise` | `LateralRaiseRep` | frente | pulsos do quadril à altura do ombro | elevação lateral, frontal, remada alta |
| `trunkRotation` | `TrunkRotationRep` | frente | rotação da linha dos ombros | rotação de tronco, rotação russa |
| `lateralLean`, `lateralHop` | `LateralLeanRep` | frente | ombros deslocam em relação ao quadril | alongamento lateral, saltito lateral, inclinação sentada |
| `pullup` | `PullupRep` | frente | pendurado, nariz sobe até a linha dos pulsos | barra fixa, supinada, negativa |
| `scapularPull` | `ScapularPullRep` | frente | pendurado, ombros sobem ~12 % do torso em relação aos pulsos | barra escapular |
| `pushup`, `dip`, `inclinePushup`, `wallPushup` | `PushupRep` | lateral | ângulo do cotovelo até 90° | flexões, supinos, mergulho, flexão na parede, tríceps |
| `row` | `PushupRep(80)` | lateral | ângulo do cotovelo até 80° | remadas (elástico, Pendlay, curvada, pegada inversa) |
| `curl` | `PushupRep(60)` | lateral | ângulo do cotovelo até 60° | roscas, tríceps testa |
| `hipHinge` | `HipHingeRep` | lateral | tronco inclina até 60° da vertical a partir do quadril | terra romeno, terra com encolhimento, unilateral, bom dia, balanço |
| `crunch` | `CrunchRep` | lateral | tronco sobe acima da horizontal | abdominal, alcance vertical, com torção |
| `gluteBridge` | `GluteBridgeRep` | lateral | extensão ombro–quadril–joelho | ponte, pontes com calcanhar no banco |
| `legRaise` | `LegRaiseRep` | lateral | pernas sobem até ~70° | elevação de pernas |
| `legExtension` | `LegExtensionRep` | lateral | joelho estende (perna mais estendida) e volta | dead bug, abdominal encolhe e estende |
| `mountainClimber` | `MountainClimberRep` | lateral | joelho vai ao ombro em prancha alta | escalador, prancha aranha |
| `superman` | `SupermanRep` | lateral | mão e pé saem do chão | super-homem |
| `plank`, `sidePlank` (tempo) | `PlankHold` | lateral | corpo reto e horizontal | prancha, prancha lateral, prancha alta |
| `wallSit` (tempo) | `WallSitHold` | frente | quadril na altura do joelho | cadeira isométrica |
| `squatHold` (tempo) | `WallSitHold(0.7)` | frente | agachamento parcial sustentado | postura da cadeira |
| `crunchHold` (tempo) | `CrunchHold` | lateral | deitado, tronco 10°–55° acima do chão | cem do Pilates, hollow hold |
| `vSit` (tempo) | `VSitHold` | lateral | tronco inclinado 25°–80° e pés acima do quadril | postura do barco, teaser |
| `downDog` (tempo) | `DownDogHold` | lateral | quadril no ponto mais alto, ângulo ombro–quadril–pé 50°–125° | cachorro olhando para baixo |
| `hang` (tempo) | `HangHold` | frente | pulsos acima da cabeça, braços esticados | sustentação na barra |
| `armsOut` (tempo) | `ArmsOutHold` | frente | pulsos na linha dos ombros, cotovelos esticados | mobilidade de braços e punhos |

Câmera **lateral** usa o checador de enquadramento de chão (`detectFloorFramingIssue`): exige ombro,
quadril e tornozelo de um lado visíveis; serve tanto deitado quanto em pé de perfil.

## O laboratório (`#/coach/lab`, issue #22)

Carrossel com um cartão por movimento com câmera; a figura 2D do movimento esperado fica sobreposta à
imagem. "Acerto agora" é o `liveAmplitude` do detector (0–1); o acerto acumulado é repetições completas
(amplitude ≥ 0,75) sobre contadas ou, nos isométricos, tempo em posição sobre tempo avaliado. Os dois
entram no `movemove-detectores.json` (`score`).

## Sinais para a pessoa (issues #24, #25 e #26)

- **Esqueleto**: branco enquanto a câmera procura o corpo ou calibra (700 ms parada); verde quando o
  enquadramento serve e a avaliação está rodando. O texto de status diz o que fazer por problema de
  enquadramento (`framingHint`: chegue mais perto, afaste-se, centralize, cabeça/pés cortados).
- **Som**: "plim" (dois toques subindo) a cada repetição com amplitude ≥ 0,75; um toque grave quando a
  repetição conta mas sai rasa (`repBeep`/`shallowBeep` em `beeps.ts`).
- **Dicas de execução** (`form-cues.ts`): uma por id de detector, com a frase curta dita ao vivo numa
  repetição rasa e a frase do relatório. O bloco guarda `score` (repetições completas sobre contadas, ou
  tempo em posição sobre tempo avaliado) e o resumo do treino lista "Execução pela câmera" com a dica
  quando o acerto fica abaixo de 75 %. É estimativa por câmera 2D, não avaliação profissional.
- **Estimativa de movimento** (issue #27, Configurações → Câmera, `mm2.coach.estimate`, desligada por
  padrão): com ela ligada, a avaliação começa assim que as articulações do movimento (`focusJoints`) estão
  visíveis com confiança, mesmo que o enquadramento de corpo inteiro falhe. Esqueleto verde-limão e status
  "Estimando com o corpo parcial" marcam a medida como menos confiável.
- **Quadro inteiro**: o treino mostra o vídeo sem corte (`contain`); o que a câmera vê é o que o
  enquadramento exige. A câmera já abre com 4:3 e zoom mínimo; "Trocar câmera" (quando há mais de
  uma) percorre as câmeras do aparelho e guarda a escolha em `prefs.cameraId`, a mesma dos jogos.

## Tela cheia, gesto de pausa e rotação (issues #29 e #30)

- **Tela cheia**: botão nas ferramentas do palco (Fullscreen API em `document.documentElement`); não aparece
  onde o navegador não oferece (iPhone). Sai sozinha ao encerrar o treino ou ao sair da tela.
- **Gesto de pausa** (`hand-dwell.ts`): um alvo redondo fica desenhado no canto superior direito da imagem
  (`PAUSE_TARGET`, do lado em que a mão direita aparece com a câmera espelhada) com o rótulo da ação atual
  (Iniciar / Pausar / Cancelar). Manter um pulso dentro dele por 1,5 s (`DWELL_MS`) preenche o anel, toca um
  bipe e executa o mesmo que o botão. Para disparar de novo é preciso tirar a mão e esperar 1,5 s
  (`COOLDOWN_MS`). A outra mão precisa estar abaixo do ombro, senão barra, polichinelo e sustentações
  disparariam a pausa. O gesto roda antes das checagens de enquadramento, porque quem está pausado pode estar
  fora da posição. Só o treino passa o `GestureControl`; o laboratório não tem alvo.
- **Quiosque** (issue #31): com a câmera ligada, "Iniciar" (botão, gesto ou modo automático) espera o
  esqueleto ficar verde: o palco mostra "Entre no quadro para começar" e a contagem 3-2-1 só começa no evento
  `framed`; se a câmera falha (`failed`), segue como manual. Um segundo alvo, no canto superior esquerdo
  (`NEXT_TARGET`, mão esquerda), faz "Próximo": fecha a série ou o bloco como o botão principal e, num bloco
  por repetições sem nenhuma contada, pula o bloco. Num bloco por repetições, bater a meta pela câmera toca o
  aviso de fim e, no modo automático, fecha a série 1,5 s depois. Com o descanso automático, a sessão inteira
  anda sem tocar no aparelho.
- **Rotação**: `liveCamera` escuta `(orientation: portrait)` e, 400 ms depois de a orientação mudar, reabre a
  câmera na resolução nova (480×640 ou 640×480), religa o vídeo e zera a calibração. Em retrato o quadro é mais
  alto, o que ajuda nos movimentos em pé. A reabertura e "Trocar câmera" compartilham o mesmo `reopen`, um
  por vez. Nada trava a orientação: quem decide é a pessoa girando o aparelho.

## Enquadramento guiado, descanso com câmera e sobreposição (issues #35, #36 e #41)

- **Silhueta-guia (#35):** enquanto o treino espera o enquadramento, `CameraView.setGuide(true)` desenha uma
  silhueta tracejada em pé (cabeça a um terço da altura, pés a 97%) centrada no quadro; a faixa de cima fica
  livre para os alvos de gesto e o aviso. A contagem só dispara depois de **3 s seguidos** com o evento
  `framed` ativo (`holdForStart` em `screens.ts`), com o aviso "Segure a posição · 3/2/1"; `unframed` zera.
- **Descanso com câmera (#36):** no descanso e na pausa entre séries o `workoutCamera` abre já com o
  exercício seguinte (`restExercise`), com `active` falso (nada é contado) e os gestos "Pular" (fecha a espera)
  e "Pausar/Retomar" (relógio). O boneco do próximo exercício fica na janelinha (`.coach-stage-pip.is-rest`).
- **Sobreposição no lab (#41):** `LiveCameraHandle.setOverlay({ ghost, focus, frozen })`. `ghost` desenha
  o boneco de referência (`COACH_ANIMATIONS[poseKeyframes]`) sobre o vídeo via `CameraView.setGhost`: a
  escala é a altura em pé da pessoa (nariz → tornozelos, suavizada e sem encolher) sobre a altura do boneco
  (`FIG.GROUND` − topo da cabeça), ancorado nos pés e no centro do quadril (EMA 5 %), com o x corrigido pela
  proporção do vídeo. Só aparece com nariz, quadril e tornozelos visíveis, ou seja, movimentos em pé; no chão
  a janelinha continua sendo a referência. `focus` destaca `detector.focusJoints` em verde (amplitude ao vivo
  ≥ 0,75) ou laranja. `frozen` congela o quadro e a leitura.

## Espelho de academia (issue #42)

Referência: Shadow Station (mealing.labs). Com a câmera contando (`showCamera && !rest`), o palco muda a hierarquia:

- Número gigante = repetições (`pendingReps`, atualizado pela câmera e pelo stepper) ou os segundos no isométrico;
  o relógio vira o chip `.coach-mirror-state` (Esperando / Preparando / Contando / Pausado), sincronizado em
  `syncState()`. O chip do topo diz "Série 1 de 2 · Agachamento".
- **Ângulos:** `joint-angles.ts` calcula o ângulo interno nas articulações lidas pelo detector (`focusJoints`
  que têm cadeia: cotovelo, joelho, quadril, ombro), corrigido pela proporção do quadro, e `live-camera` passa
  até duas etiquetas por quadro (`badges`); a cor segue o `highlight` (verde ≥ 0,75 de amplitude, laranja abaixo).
- **Cartão de correção:** `showCue(título, texto)` sobre o vídeo por 3 s na repetição rasa (texto = dica do
  detector, o mesmo que o personal fala) e na meta batida.
- **Pílula:** `NEXT_TARGET` tem `shape: 'pill'` (centro u .5, v .11, largura .4, altura .09); a detecção da mão
  usa o retângulo e o desenho preenche da esquerda. `PAUSE_TARGET` é um anel menor no canto (r .085).
- **Aviso no quadro:** `CameraView.setGuide(on, label)` desenha "Entre no quadro para começar" / "Segure a
  posição · 3" a 23,5 % da altura do quadro, entre a pílula e a cabeça da silhueta; o `.coach-countdown.is-wait`
  fica invisível no palco (só leitores de tela).

## Limites conhecidos (para o laboratório)

- `calfRaise` e `scapularPull` medem deslocamentos pequenos (2 % da altura, 12 % do torso); exigem câmera
  parada e corpo inteiro no quadro.
- `hang` não distingue "pendurado" de "em pé com os braços para cima": mede a posição, não a carga.
- `legExtension` conta cada perna como uma repetição (de lado as duas se sobrepõem) — no dead bug isso é o
  esperado ("alterne"); na contagem o app soma as duas.
- `sideStep` depende de um centro que se adapta devagar; passos muito lentos ou sempre para o mesmo lado
  deixam de contar.
- `crunchHold` mede só a elevação do tronco: no cem do Pilates os pulsos dos braços e, no hollow hold, as
  pernas estendidas não entram na medida. `vSit` aceita joelhos dobrados (barco com apoio) e estendidos.
- Exercícios de um braço só (remada apoiada, elevação diagonal) e giros deitados (limpador de para-brisa,
  torção espinhal) seguem manuais por falta de sinal confiável em 2D. Posturas de equilíbrio em pé
  (árvore, águia, dançarino, guerreiro 3) e as que dependem de amplitude articular (camelo, roda, vela,
  pombo, sereia, Z) também.

## Como adicionar um exercício ao mapa

1. Confira se um detector existente mede o movimento principal; se não, crie um na família certa
   (`CycleDetector` para "sai e volta", `AlternatingDetector` para L/R, `HoldDetector` para isométricos).
2. Registre em `DETECTORS`/`HOLD_DETECTORS` com um id de sinal (não de exercício).
3. Adicione `'<id>': front('<detector>')` ou `side(...)` em `CAMERA_SUPPORT`.
4. Rode `npm run test:coach` (o teste em `tests/coach/detectors.test.mjs` valida o mapa) e valide no
   `#/coach/lab` com a câmera real.
