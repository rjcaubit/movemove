# Pesquisa: séries, repetições, descanso e progressão (issue #21)

> 03/12/2026. Síntese das fontes indicadas pelo Rafael mais fontes de autoridade, feita para revisar o gerador
> de rotinas (`src/app/coach/model.ts`). Não é validação clínica nem prescrição individual.

## Fontes lidas

1. Calisteniapp — "Séries e repetições em calistenia" (artigo).
2. Fitloop — plano de calistenia de 12 semanas (PDF).
3. Calisthenics Family — "At Home Program, 3x Full Body" (PDF; só esse programa tem conteúdo no arquivo).
4. Muscle & Strength — "King of Calisthenics" (PDF).
5. Form Is Everything — programa de 8 semanas para iniciantes (PDF).
6. r/bodyweightfitness — Recommended Routine (espelho do wiki).
7. ACSM Position Stand 2009 — progressão em treino resistido (texto integral).
8. OMS 2020 — diretrizes de atividade física (Bull et al.; fact sheet).
9. Schoenfeld, Ogborn & Krieger 2017 — meta-análise volume semanal × hipertrofia.
10. Grgic et al. 2017 e Singer et al. 2024 — revisões sobre descanso entre séries.

## O que as fontes dizem

| Fonte | Séries | Reps / isométricos | Descanso | Exerc./sessão | Sessões/sem | Progressão | Estrutura |
|---|---|---|---|---|---|---|---|
| Calisteniapp | 3–5 | hipertrofia 10–20; força 4–8 | não especifica | 6–8 | não especifica | variação mais fácil/difícil | não especifica |
| Fitloop | 2 → 2–3 → 2–4 por fase | empurrar/puxar 6–10; agachar 8–12; ponte 10–15; prancha 15–30 s; RIR 2–3 | força 2–3 min; acessórios 60–90 s | 6 | 3 alternadas | +1 rep; topo da faixa em 2 sessões → próximo degrau; deload 20 % nas sem. 4/8/12 | full body, séries diretas |
| Calisthenics Family | 4 | empurrar/puxar 8–12; pernas/core 15–20; hollow 40–60 s | 90 s / 90 s | 6 | 3 (seg/qua/sex) | melhorar 1 exercício por treino | full body, séries diretas |
| M&S King of Calisthenics | 2–4 básico; 3–5 interm. | 10–20 / 10–16 | 60 s (superséries); 30 s (core) | 11–13 em super/trisets | 2–3 | não especifica (6 semanas) | full body em superséries |
| Form Is Everything | 2 (sem. 1–2) → 3 | máximo por série | não especifica | 3 | 2 → 3 (sem. 7) | superar o total da semana anterior; variação +1 na sem. 5 | full body, séries diretas |
| r/bwf RR | 3 | 5–8 (core 8–12); isométricos 10–30 s | 90 s nos pares; 60 s core | 9 (3 pares + triplet) | 3 | 3×8 limpo → progressão, volta a 3×5 | full body em pares |
| ACSM 2009 | novato 1–3 (3–4 dá mais efeito) | novato 8–12 RM; hipertrofia 6–12; força 1–6 | força ≥ 2–3 min; hipertrofia 1–2 min; resistência < 90 s | 8–10 (histórico) | novato 2–3; interm. 3–4 | +2–10 % quando faz 1–2 reps além da meta | full body novato; split avançado |
| OMS 2020 | — | — | — | — | fortalecimento ≥ 2 dias/sem, todos os grandes grupos | — | — |
| Schoenfeld 2017 | 10+ séries/músculo/sem > 5–9 > < 5 | — | — | — | — | — | — |
| Grgic 2017 / Singer 2024 | — | — | ≤ 60 s e > 60 s funcionam em destreinados; vantagem pequena > 60 s; platô acima de 90 s | — | — | — | — |

### Convergências

- Full body, 3 vezes por semana em dias alternados, com séries diretas ou pares. Nenhum programa usa circuito para
  ganho de força (Calisthenics Family reserva circuito a emagrecimento; ACSM: circuito com descanso mínimo dá ganho
  "modesto").
- Séries: iniciante absoluto começa com 2; iniciante/básico 3; intermediário 3–5.
- Reps: empurrar/puxar 5–12; pernas/core 10–20; isométricos 15–30 s para começar, 40–60 s avançado.
- Progressão em dupla rampa: +1 rep por sessão dentro da faixa; ao fechar o topo em todas as séries, trocar para a
  variação mais difícil e voltar ao piso.
- Esforço: parar 1–3 reps antes da falha (RIR 1–3). Form Is Everything é a exceção ("máximo").
- Aquecimento dinâmico de 5–10 min, específico. Volta à calma: nenhuma fonte especifica.
- Exercícios por sessão: 3 a 9, mediana 6.

### Divergências e leitura

1. **2 vs 3 séries no iniciante**: 2 nas primeiras 2–4 semanas (adesão, dor muscular), 3 depois. ACSM e Schoenfeld
   apoiam volume crescente.
2. **Descanso 30–60 s vs 90 s–3 min**: em destreinados tanto faz; 60–90 s cobre o iniciante; 90–120 s nos padrões
   difíceis do intermediário. Platô acima de 90 s.
3. **Isométricos**: 15–30 s iniciante; teto 45–60 s antes de trocar de variação (consenso de programa, não ensaio).
4. **Faixa de reps**: em peso corporal a faixa é regulada pela variação, não pela carga. O gerador deve escolher a
   variação que cai na faixa alvo, não só mudar o número.

## Recomendação consolidada para o gerador

| Variável | Iniciante absoluto | Iniciante/básico | Intermediário/avançado |
|---|---|---|---|
| Séries por exercício | 2 (sem. 1–3) → 3 | 3 | 3–4 (até 5 no prioritário) |
| Reps empurrar/puxar | 6–10, RIR 2–3 | 6–10, RIR 2 | 5–8 (força) ou 8–12 (hipertrofia) |
| Reps pernas/core dinâmico | 8–12 | 10–15 | 10–20; unilateral 6–12/lado |
| Isométricos | 15–20 s | 20–30 s | 30–45 s; 45–60 s ×3 → variação +1 |
| Descanso entre séries | 60–90 s | 90 s | 90–120 s; 60 s core |
| Descanso entre exercícios | 60 s | 90 s | 90–120 s |
| Exercícios por sessão | 15 min: 3 · 25: 4 · 35: 5 · 45: 6 | 3 · 4–5 · 5–6 · 6–7 | 3–4 · 4–5 · 6 · 7–9 |
| Sessões por semana | 2 (sem. 1–4) → 3 | 3 alternadas | 3 (+1 leve de mobilidade) |
| Aquecimento / volta à calma | 3–5 min dinâmico + 1 série fácil | 5 min + aproximação | 5–10 min + aproximação |
| Progressão | +1 rep/sessão; sem. 3: 2→3 séries; topo em todas as séries por 2 sessões → variação +1 | idem | idem; a cada 4ª semana deload −20 % |
| Orçamento | tempo ≈ exerc. × séries × (trabalho + descanso) + aquecimento; se estourar, cortar a última série antes de cortar o descanso | | |

Volume semanal resultante: iniciante 6–9 séries por padrão de movimento por semana; intermediário 9–12+.

## Revisão de 04/12/2026 (issue #32): tempo dos blocos e descanso

Relato do Rafael depois de treinar: os blocos por repetição acabam rápido demais e as pausas parecem longas;
alguns exercícios deveriam ser por repetição, não por tempo. Conferido contra as fontes:

- **Reps × tempo.** Os guias de circuito separam os dois formatos: trabalho por tempo (30–60 s) para movimentos
  contínuos e condicionamento; meta de repetições para exercícios com contagem clara, como agachamento e flexão
  ([Gymondo](https://blog.gymondo.com/en/post/training-by-time-or-repetitions-whats-best-for-you),
  [Peloton](https://www.onepeloton.com/blog/circuit-training-for-beginners)). Todos os programas de calistenia da
  tabela acima prescrevem **repetições** nos padrões de força e **segundos** só nos isométricos. O gerador já
  prescrevia reps, mas o treino rodava um cronômetro regressivo de `reps × ritmo × 1,15`, com o ritmo do catálogo
  (o de jogo, ~2 s por agachamento). Oito agachamentos viravam 20 s, e um iniciante controlado leva 3 s ou mais por
  repetição: o tempo acabava antes da meta. Procede.
- **Descanso.** ACSM 2009: < 60 s para resistência muscular, 1–2 min para hipertrofia; NASM: 0–90 s em
  estabilização e resistência ([NASM](https://blog.nasm.org/uncategorized/determining-best-rest-periods-resistance-exercise-training-goals));
  revisões de descanso: em destreinados ≤ 60 s e > 60 s dão resultado parecido, platô acima de 90 s (Grgic 2017,
  Singer 2024; [de Salles 2009](https://pubmed.ncbi.nlm.nih.gov/19691365/)); circuitos com grupos musculares
  diferentes aceitam 30 s ([Willardson 2006](https://pubmed.ncbi.nlm.nih.gov/17194236/)). Para blocos de 30–45 s
  de trabalho, 75 s de pausa no iniciante/básico dava proporção maior que 2:1. Procede em parte: baixar para
  45/60/60 s e manter 90 s no avançado (força); NSCA defende 2–5 min só para força máxima com carga
  ([NSCA](https://www.nsca.com/education/articles/ptq/manipulate-rest-intervals-to-maximize-strength-training/)).

Decisão: bloco por repetições **conta para cima** e termina pela meta (câmera) ou pela confirmação; `seconds`
vira teto de referência (`reps × ritmo × 1,6 + 5 s`), usado no orçamento e no aviso "passou do tempo". Isométricos,
aquecimento e volta à calma seguem por tempo. Descanso 45 / 60 / 60 / 90 s. Planos já gerados mantêm os valores
antigos até serem regenerados.

## Implementação (issues #21 e #32, `src/app/coach/model.ts`)

| Variável | Começando do zero | Iniciante | Intermediário | Avançado |
|---|---|---|---|---|
| Séries | 2; 3 a partir da 3ª semana | 3 | 3 | 4 |
| Descanso (séries e exercícios) | 45 s | 60 s | 60 s | 90 s |
| Reps empurrar / puxar | 6–10 / 5–8 | 6–10 / 5–8 | 8–12 / 6–10 | 8–12 / 6–10 |
| Reps pernas / quadril / core | 8–12 / 10–15 / 8–12 | 10–15 / 12–15 / 10–15 | 12–20 / 15–20 / 12–20 | 12–20 / 15–20 / 15–20 |
| Reps condicionamento | 10–15 | 12–20 | 15–20 | 15–25 |
| Isométricos | 15–20 s | 20–30 s | 30–45 s | 45–60 s |

- **Padrões** (`PATTERN`): cada exercício do plano pertence a empurrar, puxar, pernas, quadril, core, condicionamento
  ou mobilidade. A sessão segue a ordem de padrões do objetivo (`SESSION`); padrão sem exercício disponível (puxar sem
  barra) é pulado. Dentro do padrão vale a ordem de preferência por nível (`PREFERENCE`): o treino A usa a 1ª opção e o
  B a 2ª, quando ela ainda é uma variação principal.
- **Rampa** (`cycleWeek`): as reps e os segundos vão do piso ao topo da faixa em 4 semanas; a 5ª semana parcial mantém
  o topo. Os segundos do bloco saem das reps × ritmo do exercício com 15 % de folga, em múltiplos de 5.
- **Exercícios por sessão** (`mainBlocksFor`): 2 (≤ 10 min), 3 (≤ 15), 4 (≤ 20), 5 (≤ 30), 6 (≤ 40), 7 (mais).
- **Orçamento** (`fitBudget`): se a sessão não cabe nos minutos, corta exercícios até 3, depois séries, depois
  exercícios, depois descanso (45 s, 30 s), depois volta à calma e aquecimento.
- **Aquecimento e volta à calma**: um bloco cada (rotação de tronco 30–45 s; alongamento lateral 30 s). Dois blocos
  de aquecimento exigiriam descanso por bloco (`SetSpec.rest`), ainda não existente — próximo passo.
- **Esforço**: blocos principais por reps com mais de uma série mostram "Pare 1 ou 2 repetições antes do limite."
- **Fora do escopo desta rodada**: deload na 4ª semana para intermediário/avançado, troca automática de variação no
  ciclo seguinte (a escola `school.ts` já tem `progression`), pares/superséries, descanso por bloco.
- Rotinas livres predefinidas (`availablePresets`) usam a prescrição de iniciante com 2 séries.

## Comparação com o gerador anterior (antes do #21)

| Variável | Gerador | Referências | Leitura |
|---|---|---|---|
| Unidade do bloco | tempo fixo (20/25/35/40 s) e reps = 70 % do ritmo | reps alvo por padrão; isométricos em segundos | invertido: as reps saem do relógio (5 a 9 no iniciante), não da meta |
| Séries | 2 (iniciante/básico), 3 (interm./avançado), fixas no ciclo | 2 → 3 no iniciante; 3–4 no intermediário | próximo, mas sem a passagem 2 → 3 |
| Descanso | 45/40/35/35 s, igual entre séries e exercícios | 60–120 s | curto demais para força; aceitável só em sessão de 15 min |
| Exercícios por sessão | até 12, só limitado pelo tempo (20 min iniciante ≈ 8) | 3–6 | "um pouco de tudo" em vez de poucos padrões com volume |
| Cobertura | alterna grupos pernas/braços/core/corpo | padrões empurrar/puxar/agachar/dobradiça/core em toda sessão | falta garantir empurrar + pernas + core em cada treino |
| Progressão | nenhuma no ciclo; +1 rep só após 2 sessões fáceis (`adaptive.ts`) | +1 rep por sessão; topo → variação mais difícil | ciclo plano; a escola (`school.ts`) já tem as relações de variação |
| Esforço | sem orientação | RIR 1–3 | falta a frase "pare 1–2 antes do limite" |
| Aquecimento / volta | 30 s de rotação + 30 s de alongamento | 3–10 min dinâmico | simbólico |
