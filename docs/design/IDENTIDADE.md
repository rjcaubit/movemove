# Identidade visual "Brasa" — MoveMove Coach e landing

> Criada em 03/12/2026 (issue #18). Vale para `src/app/coach/` e para a landing (`index.html` + `src/landing/coach-landing.css`).
> O módulo legado de jogos (`src/app/screens/`, Phaser) continua com os tokens antigos de `src/app/app.css`.

## Ideia

Treino em casa, guiado pela câmera, para adultos. A tela que importa é a de treino: a câmera (ou a demonstração) **é** a
interface, e o que se lê de longe são números. Daí as três decisões:

1. **Grafite quente, não "nave espacial".** O fundo é o preto de borracha de academia (`#151311`), com superfícies que
   sobem por tom (`#1e1b18` → `#282420` → `#332e29`) e hairlines, sem sombras cinzas.
2. **Um acento, gasto na ação.** Laranja-brasa (`#ff6a3d`) só no botão principal, no progresso, na meta de reps e no
   estado "ligado". Verde (`#6fd39b`) e âmbar (`#f3b542`) ficam restritos ao feedback da câmera e do calendário.
3. **Uma família, duas larguras.** Barlow Condensed 600/700 para títulos e números (placar); Barlow 400–600 para texto.
   Self-hosted em `public/fonts/` (SIL OFL, licença junto), porque o CSP é `default-src 'self'`.

## Tokens

| Token | Valor | Uso |
|---|---|---|
| `--mv-bg` | `#151311` | fundo da aplicação |
| `--mv-surface` | `#1e1b18` | cards, trilho, barras |
| `--mv-raised` / `--mv-raised-2` | `#282420` / `#332e29` | campos, chips, estados hover |
| `--mv-line` / `--mv-line-2` | `#353029` / `#47403a` | hairlines e bordas de controle |
| `--mv-ink` / `--mv-ink-2` / `--mv-ink-3` | `#f4eee7` / `#b7ada2` / `#877d73` | texto, secundário, terciário |
| `--mv-ember` / `--mv-ember-deep` | `#ff6a3d` / `#e5532c` | acento e hover |
| `--mv-on-ember` | `#1c0d07` | texto sobre o acento |
| `--mv-ok` / `--mv-warn` / `--mv-danger` | `#6fd39b` / `#f3b542` / `#f07a6a` | enquadramento ok, ajuste, "senti dor" |
| `--mv-display` / `--mv-text` | Barlow Condensed / Barlow | tipografia |
| `--mv-r-s` / `--mv-r-m` / `--mv-r-l` | 10 / 16 / 24 px | controles / cards / palco e herói |

Na landing os mesmos valores aparecem sem o prefixo (`--bg`, `--ember`...). Os tokens antigos `--mm-*` continuam
existindo dentro de `.coach-shell`, remapeados para estes, para os componentes compartilhados (`.card`, `.btn`, `.body`).

## Regras de composição

- Metadados lado a lado usam espaçamento (`.coach-meta`), não ponto-médio ("·"). Cada parte deve se explicar sozinha
  ("30 s", "14 reps", "descanso 45 s").
- Rótulos em caixa alta só na linguagem de placar: "Bloco 3 de 14" no palco, "meta 12 reps", a palavra "Coach" da marca.
- Numeração (1, 2, 3) só quando o conteúdo é uma sequência de verdade — os passos da landing e os blocos da sessão.
- Movimento apenas como resposta a ação (abrir, confirmar). Nada de entrada animada por seção.
- Foco visível em brasa (`outline: 3px`), alvos de toque ≥ 44 px, `prefers-reduced-motion` respeitado.

## Tela de treino: palco × cards

`manualScreen` (`src/app/coach/screens.ts`) renderiza dois layouts a partir do mesmo estado:

- **Palco** (`.coach-workout-page.is-stage`): a mídia ocupa a tela (`.coach-stage-media`: câmera, demonstração ou
  "a seguir"), com barra superior (sair, bloco X de N, voz, câmera, layout), número gigante e um botão principal.
  Em retrato o painel inferior cobre ~52% e a demonstração se centra na metade de cima; em paisagem larga
  (≥ 900 px e proporção ≥ 5:4) vira duas colunas: mídia à esquerda, painel à direita. Com a câmera ligada, o guia
  2D aparece em miniatura (`.coach-stage-pip`).
- **Cards**: o layout anterior (demonstração + cronômetro em cards), restilizado.

A escolha fica em `localStorage['mm2.coach.stage']` (`stage` é o padrão; `cards` é o alternativo) e muda pelo botão de
layout dentro do treino. É um período de comparação: quando um modo vencer, o outro sai.

## Séries, modo automático e contagem (issue #19)

- `SetSpec.series` (1–6): o bloco repete `seconds`/`reps` com a pausa da rotina entre séries. `duration()` e
  `blockDuration()` contam tudo; as listas mostram "2× 20 s". O gerador dá 2 séries (Começando do zero/Iniciante) ou
  3 (Intermediário/Avançado) aos blocos principais, respeitando os minutos — por isso cabem menos exercícios por sessão.
- No treino: "Bloco 3 de 10" na barra, "Série 1 de 2" junto do nome, botão "Série feita" até a última série
  ("Confirmar bloco feito"), tela "Pausa" entre séries com "Próxima série". As reps somam por bloco no resultado.
- Modo automático (`localStorage['mm2.coach.auto']`, ligado por padrão; raio no topo): cada bloco começa pela contagem
  3-2-1-Vai (5-4-3-2-1 com câmera) com bipes (`beeps.ts`, Web Audio) e a voz diz "Vai!"; o descanso corre sozinho e
  avança; o bloco fecha sozinho 1,5 s após o tempo quando é por tempo ou já há reps informadas; reps em branco esperam.
  Com o automático desligado, **Iniciar** também faz a contagem. A voz local fica ligada por padrão
  (`localStorage['mm2.coach.voice']`).

## Câmera

- A opção **Com câmera** na tela do dia habilita se **ao menos um** bloco tem detector; a nota diz quantos
  ("Câmera em 12 de 14 blocos"). Blocos sem detector seguem manuais dentro da mesma sessão.
- Falhas de `getUserMedia` viram mensagens acionáveis (`cameraFailure` em `live-camera.ts`): permissão negada,
  nenhuma câmera, câmera em uso. Isso cobre o caso visto em desktop em que o Chrome não tinha câmera disponível.
- Esqueleto em osso claro quando o enquadramento serve; âmbar quando precisa de ajuste. A mensagem de estado é o
  balão `.coach-live-hint`.

## Laboratório de detectores (`#/coach/lab`)

Tela sem navegação (mesmo shell do treino) para validar cada movimento com detector: seletor do movimento (com o
detector, o tipo e a câmera indicada), câmera ao vivo o tempo todo, contador grande (reps ou segundos sustentados),
confiança, cobertura, amplitude, log de eventos (`LiveEvent` em `live-camera.ts`) e veredito "Funcionou/Falhou" com
nota. Os registros ficam em `localStorage['mm2.coach.lab']` e saem em `movemove-detectores.json` (Exportar JSON) para
investigação. Entradas: botão "Testar detectores" em Exercícios e em Configurações.

## Capturas de referência

As capturas usadas na revisão (celular 390×844 e desktop 1440×900, câmera falsa do Playwright) foram geradas com
um script fora do repositório; para repetir, use `playwright` com `--use-fake-device-for-media-stream`, crie um
plano pela interface e abra o dia de hoje com "Com câmera" marcado.
