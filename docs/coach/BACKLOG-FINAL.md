# MoveMove Coach — Backlog de conclusao e homologacao

**Base:** pacote `movemove-coach-consolidado.zip`, 479 arquivos originais. Este documento acompanha o mesmo codigo, sem reescrita. **Estado:** handoff para Claude Code; nenhuma publicacao em producao autorizada.

## 1. Objetivo e decisoes que nao devem ser rediscutidas

Entregar um personal trainer de fitness e calistenia, do sedentario ao avancado, gratuito, sem login, sem backend obrigatorio, com dados locais, PWA, plano de 30 dias personalizado, rotinas editaveis, biblioteca didatica, avatar anatomico 3D novo, camera opcional, feedback e progressao adaptativa. Preservar jogos, desafios e historico do MoveMove. Referencias de produto: https://move.mundocapi.com/app/#/, https://kata.mundocapi.com/ e https://opengym.ch/routines/. A primeira versao de prescricao automatizada esta limitada a adultos por decisao tecnica conservadora; ampliar faixa etaria somente apos revisao profissional. Nao prometer perda localizada de gordura, diagnostico ou seguranca clinica.

**Restricoes:** TypeScript/Vite/DOM, Phaser apenas nos jogos, `getPoseRuntime()` como dono unico da camera, sem enviar frames pessoais, sem API paga obrigatoria, sem credenciais no repositorio, preservar licenca atual e licencas de assets. Nao executar deploy. Novo avatar profissional pode usar Three.js/GLB/Blender se ambiente permitir; manter fallback. Nao substituir a arquitetura inteira por conveniencia.

**Prioridades:** P0 = requisito essencial ou risco de integridade/seguranca; P1 = requisito funcional restante; P2 = acabamento e expansao. Para concluir o escopo, P0 e P1 precisam ser fechados e P2 avaliado explicitamente, nao descartado em silencio. Os IDs abaixo devem ser usados nos commits, testes e relatorio final. Todas as tarefas estao abertas, salvo revalidacao demonstrada no codigo e em testes.

## 2. Inventario real do ponto de partida

| Area | Codigo atual | Situacao |
|---|---|---|
| Perfil, plano, calendario | `src/app/coach/model.ts`, `screens.ts` | Implementacao inicial funcional em codigo; restricoes e divisao simples |
| Catálogo | `src/app/coach/catalog.ts`, `src/app/services/catalog.ts` | 41 exercicios, 31 legados + 10 novos; novos manuais |
| Escola e presets | `src/app/coach/school.ts`, `screens.ts` | Familias lineares, respiracao generica, cinco presets |
| Avatar | `src/app/coach/avatar.ts`, `webgl-avatar.ts`, `src/shared/figurePoses.ts` | Geometria WebGL procedural baseada em poses 2D; nao e rig anatomico |
| Camera | `src/app/coach/live-camera.ts`, `assessment.ts`, `src/pose/`, `src/game/systems/exerciseRepDetectors.ts` | Reaproveitamento de detectores, contagem, amplitude e visibilidade; sem nova avaliacao biomecanica completa |
| Executor | `src/app/coach/screens.ts`, `src/app/screens/session.ts`, `summary.ts`, `src/app/services/sessionRunner.ts` | Fluxos Coach e legado coexistem; checkpoint Coach programado, camera opcional por bloco |
| Adaptacao | `src/app/coach/adaptive.ts`, `store.ts` | Propostas para ate duas sessoes futuras, regra simples por esforco, sem analise individual completa |
| Evolucao e dados | `src/app/coach/screens.ts`, `store.ts`, `src/app/services/history.ts` | Ciclos arquivados, recordes simples, medidas, exportacao Coach, replica IndexedDB |
| PWA | `public/sw.js`, `public/manifest.webmanifest`, `scripts/coach-offline.mjs`, `docker/nginx.conf`, `public/_headers` | Precache integral no build, sem gerenciador de downloads ou homologacao |
| Testes | `tests/coach/*.test.mjs`, `e2e/coach.spec.ts` | 15 testes de dominio aprovados nesta revisao; quatro E2E Coach existentes, ainda nao executados |

### Evidencia e limites

- `npm run test:coach`: 15/15 aprovados novamente em Node 22.16.0; suite inclui 2.592 combinacoes de planejamento. Consultar `TESTES-HANDOFF.txt` nesta pasta.
- Relatorio anterior preservado em `TESTES-CONSOLIDADOS.txt`; informa indisponibilidade de dependencias npm e navegador no ambiente anterior. Nao confundir testes de dominio com build, E2E ou validacao fisica.
- Nesta entrega foi revisado o codigo do pacote e criada documentacao adicional. Nenhuma funcionalidade de runtime foi alterada; nao foi executado novo build integral nem testes de navegador. Nenhum commit remoto ou deploy.
- Os arquivos a seguir indicam propostas de arquitetura; adaptar nomes ao repositorio existente. Os testes aprovados nao garantem que todos os comportamentos descritos funcionam no dispositivo real.

## 3. Ordem obrigatoria de execucao

1. B01 a B06: baseline, integridade, arquitetura e seguranca de dados.
2. C01 a C06 e P01 a P08: contrato de exercicio, conteudo, perfil e motor de planejamento. Em paralelo, A01 a A05: pipeline 3D.
3. W01 a W06 e V01 a V08: executor e visao computacional, com dependencias do catalogo/animacoes.
4. D01 a D05 e E01 a E04: adaptacao e evolucao.
5. S01 a S05 e O01 a O04: persistencia, seguranca, PWA e offline.
6. Q01 a Q07: QA transversal e homologacao. Testar a cada incremento; nao deixar tudo para o final.

## 4. Backlog detalhado por epica

Cada item possui prioridade, estado verificavel, trabalho e aceite. `Pendente` nao implica que nada exista; o estado descreve a lacuna restante.

### B — Baseline, regressao e fundacao

#### B01 | P0 | Build reproduzivel
- Base: `package.json`, lockfile, `vite.config.ts`, `playwright.config.ts`. O build integral nunca foi confirmado na entrega consolidada.
- [ ] Criar branch `feature/movemove-coach-final`, commit inicial do pacote, inventario de versoes, instalar Node compativel (sugestao 22.19+ ou LTS suportada), `npm ci`, validar WASM/modelo e certificados mkcert. Corrigir erros de TypeScript e dependencias sem mascarar com `any`, `skip` ou desativacao de testes.
- [ ] Executar `npm run test:coach`, `npm run lint`, `npm run build`, `npx playwright install chromium`, `npm run e2e`; registrar logs, versoes, falhas e correcoes.
- Aceite: build limpo com lockfile, todos os testes aplicaveis verdes ou bloqueios explicitamente rastreados; app abre em dev e preview.

#### B02 | P0 | Regressao dos modulos originais
- [ ] Testar home, jogos Phaser, desafios, treino original, voz, historico, rotas, camera, encerramento e retorno. Mapear testes legados ignorados e motivo. Garantir que Coach nao monopolize camera nem altere contratos do bus de pose.
- Aceite: fluxos originais passam na matriz de regressao e nao ha recurso removido sem aprovacao.

#### B03 | P1 | Separacao de responsabilidades
- Base: `screens.ts` concentra onboarding, biblioteca, executor, evolucao, exportacao e regras de UI em um arquivo grande.
- [ ] Separar telas, use cases, dominio puro, adapters de persistencia, camera e avatar. Criar ADRs e contratos tipados; extrair estado do executor e servico de validacao.
- Aceite: dominio testavel sem DOM, WebGL ou camera; rotas existentes preservadas; docs/CODEMAP e MODULES atualizados.

#### B04 | P0 | Identidade e versionamento
- Base: `generatePlan()` cria ID deterministico por inicio/objetivo/nivel, mas a ativacao na UI ja usa UUID. IDs de dias se repetem por ciclo (`day-1` etc.). Nao afirmar que ja houve colisao no fluxo normal.
- [ ] Separar identidade unica de plano, sessao, rotina, bloco e execucao da seed deterministica; escopar IDs de dias por plano, manter migracao de IDs antigos. Persistir revisao de plano, catalogo, regras e avaliador.
- Aceite: ciclos identicos podem coexistir; resultados vinculados ao plano correto; determinismo do conteudo nao implica ID igual.

#### B05 | P0 | Estados e snapshots confiaveis
- Base: `Day.status` possui somente planned/rest/completed/partial; `paused` e boolean externo. `validPlan` aplica elegibilidade atual a todos os dias inclusive historicos.
- [ ] Modelar rascunho, ativo, pausado, concluido, cancelado; sessao programada, iniciada, concluida, parcial, perdida, reagendada, descanso, recuperacao ativa. Salvar snapshots imutaveis de rotinas/exercicios e resultados. Alteracoes em perfil/catalogo nao invalidam historico.
- Aceite: sessao concluida permanece legivel e inalterada apos alteracao de perfil, catalogo, plano ou backup.

#### B06 | P0 | Auditoria de inconsistencias concretas
- [ ] `model.ts`: `previousTraining` proibe dias consecutivos mesmo em Upper/Lower; `validPlan` e `reschedule` repetem essa restricao. Corrigir em conjunto (P04), nao simplesmente retirar protecao.
- [ ] `screens.ts`: checkpoint nao guarda valor atual de reps, acumuladores da camera ou origem completa do bloco; `summary()` marca `inSummary` e impede persistencia. Verificar perda de dados ao fechar antes de salvar (W03).
- [ ] `store.ts`: `saveCoach` escreve localStorage e replica IDB sem aguardar commit; `initCoachStorage` prioriza copia local, sem reconciliacao por revisao. Corrigir risco de divergencia/ressurreicao (S01/S02).
- [ ] `adaptive.ts`: usa duas sessoes faceis de qualquer exercicio e aumenta reps e segundos juntos; faltam evidencias especificas por movimento e regra de recuperacao (D01).
- [ ] `catalog.ts`: `cameraReady` testa existencia legada, nao confirma detector disponivel e validado. Corrigir registro de capacidades (V01).
- Aceite: cada achado tem teste de regressao reproduzivel antes/depois, ou justificativa documentada apos verificacao. Nao declarar incidentes de producao a partir de inspeção estatica.

### C — Catalogo e escola de calistenia

#### C01 | P0 | Contrato de exercicio versionado
- [ ] Migrar catalogo legado + extras a um schema unico (ID estavel, versao, nomes PT/EN, descricao, musculos primarios/secundarios, padrao de movimento, nivel minimo, prerequisitos, equipamentos multiplos, impacto, restricoes, respiracao, fases, tempo, tipo de contagem, erros, progressao/regressao, asset 3D, detector, angulo, status de revisao, licenca).
- [ ] Separar disponibilidade para aprender, treino manual, prescricao automatica e camera. Validar schema e referencias no build. Evitar mutacao global de `GUIDE_ANIMATIONS` ao importar catalogo.
- Aceite: todos os exercicios tem contrato valido; nenhum ID duplicado; exercicio experimental nao entra automaticamente na prescricao/camera.

#### C02 | P1 | Expandir catalogo para 40–60 exercicios completos
- [ ] Revisar 41 existentes; acrescentar lacunas reais de empurrar, puxar, pernas, posterior, core, mobilidade, cardio, habilidades. Candidatos: remada invertida com equipamento adequado, barra assistida, barra negativa, flexao diamante/declinada/arqueiro, split squat, ponte unilateral, bird dog, hollow hold, L-sit, pistol assistido, handstand assistido. Muscle-up/front lever/planche somente com prerequisitos e revisao.
- [ ] Revisar etiquetas de impacto (ex.: variantes de marcha vs salto), musculos, nivel e equipamento. Exercicio com barra/ancoragem exige suporte apropriado; nao sugerir improvisos instaveis.
- Aceite: >=40 entradas pedagogicamente completas, meta de 40–60 apos revisao; contagem nao substitui qualidade. Cada uma possui demo correta, texto e status de avaliador.

#### C03 | P0 | Conteudo de cada exercicio
- [ ] Criar passos de preparacao, execucao, retorno e respiracao; cuidados, erros comuns, como ajustar, alternativas. Classificar erros detectaveis/nao detectaveis, angulo exigido e fontes/revisores. Nao tratar amplitude menor como erro universal.
- Aceite: tela de detalhes exibe fases, musculos, instrucoes, restricoes e praticar; conteudo revisado por profissional para liberação.

#### C04 | P1 | Grafo de progressao real
- Base: `school.ts` usa arrays de familias, nao dependencias verificadas.
- [ ] Criar grafo com prerequisitos, niveis por familia, alternativas (nao caminho linear obrigatorio), regressoes, criterios de prontidao e equipamentos. Exibir progresso por habilidade, relacionar ao motor de adaptacao. Validar ciclos/referencias.
- Aceite: flexao, puxada, agachamento e core possuem caminhos uteis; usuario sem barra nao recebe progressao dependente de barra; dificuldade nao aumenta so por terminar um ciclo.

#### C05 | P1 | Biblioteca e navegacao didatica
- [ ] Filtros por objetivo, musculo, padrao, equipamento, nivel, impacto, camera e revisao; busca acentuada e internacional, favoritos, detalhes compartilhando o mesmo catalogo. Modos assistir, passo a passo, certo/errado, praticar manual/camera. Mostrar indisponibilidade em vez de botao quebrado.
- Aceite: pesquisar e filtrar sem recarregar; todas as rotas/links funcionam; camera nao abre ao consultar exercicio.

#### C06 | P0 | Governanca de conteudo e licencas
- [ ] Inventariar autoria e licenca dos modelos, animacoes, imagens, audio e conteudo; nao copiar biblioteca de terceiros sem permissao. Criar `reviewStatus` por prescricao, demonstracao e detector, checklist e registro de versao/revisor. Preservar a licenca do MoveMove.
- Aceite: assets distribuiveis conforme licenca; itens nao validados identificados como experimentais e excluidos da prescricao/correcao automatica quando necessario.

### A — Avatar anatomico 3D profissional

#### A01 | P0 | Modelo humanoide e rig
- Base: `avatar.ts` converte keyframes 2D em partes espaciais; `webgl-avatar.ts` desenha geometria real, mas sem malha anatomica, ossos e pesos de skinning.
- [ ] Escolher ou criar modelo licenciado, neutro e anatomicamente coerente, malha compartilhada, rig humanoide com nomes estaveis, joint limits, escala e orientacao documentadas. Modelar no Blender ou ferramenta equivalente, exportar GLB/glTF. Entregar fonte editavel se a licenca permitir.
- Aceite: asset 3D real inspecionavel, articulado em todas as vistas; sem deformacoes grotescas ou partes desconectadas; inventario de licencas. Se asset profissional indisponivel, manter status PENDENTE, nao declarar avatar procedural como equivalente.

#### A02 | P0 | Motor de visualizacao
- [ ] Integrar Three.js (ou justificar renderer equivalente) com GLTFLoader/AnimationMixer, cache de assets, loading/error/fallback, dispose, context loss, camera orbital e enquadramento. Adaptar interface de `avatar()` para reutilizar em biblioteca e treino sem duplicar instancias.
- Aceite: reproduzir/pausar/reiniciar, seek, 0.25x/0.5x/1x, vistas frente/lado/costas/diagonal, giro 360 e zoom funcionam em GLB, e alternativa 2D acessivel sem WebGL.

#### A03 | P0 | Anatomia e visualizacao muscular
- [ ] Separar meshes/materiais ou mascaras por musculo (peitoral, dorsal, deltoides, biceps, triceps, quadriceps, gluteos, posteriores, panturrilhas, core etc.). Destaque primario/secundario, legenda, modo esqueleto/articulacoes, trajetoria quando util. Suportar equipamentos com contatos coerentes.
- Aceite: ao trocar exercicio, so grupos corretos destacados; usuario distingue musculo de articulacao; cores nao sao unico indicador.

#### A04 | P0 | Animacoes corretas de todos os exercicios publicados
- [ ] Produzir clips independentes para rig unico, nao um boneco por exercicio. Definir preparacao, fase concent./exc., retorno, pausa/isometria, lado, cadencia, contatos com solo/parede/barra e metadados por exercicio. Corrigir profundidade estimada das animacoes 2D, fazer review por profissional.
- Aceite: cada exercicio publicado como 3D validado tem clip correto, sem atravessar equipamentos, com movimento consistente em todos os angulos. Nao usar poses genericas como substituto silencioso.

#### A05 | P0 | Erros especificos e comparacao
- Base: existe apenas amplitude reduzida ilustrativa em agachamento e flexoes.
- [ ] Criar clips de erros reais por exercicio quando pedagogicamente pertinentes (por exemplo, perda observavel de alinhamento), explicacoes e ajustes. Comparar lado a lado ou alternar mantendo sincronismo; permitir passo a passo e destaque da regiao. Nao incentivar movimentos dolorosos nem classificar variacoes naturais como erro.
- Aceite: cada erro publicado tem clip, descricao, correcao e tag de detectabilidade; avaliacao profissional obrigatoria. Sem erro generico reaproveitado como se fosse especifico.

### P — Perfil, prescricao, rotinas e calendario

#### P01 | P0 | Perfil completo e triagem
- [ ] Separar perfil de plano. Manter adulto como escopo de prescricao inicial; coletar faixa etaria, experiencia, limitacoes de movimento, lesoes/dor relevantes, impacto, exercicios evitados, horario, duracao, preferencias de solo/pe, voz e camera (minimizar dados). Peso/altura opcionais. Permitir editar preferencias sem apagar historico. Evitar coleta de dado medico detalhado desnecessario.
- Aceite: sem login; sem dados opcionais obrigatorios; restricao clinica relevante impede prescricao automatica ate orientacao adequada; biblioteca/manual seguem conforme seguranca.

#### P02 | P1 | Avaliacao inicial opcional
- [ ] Avaliacao submaxima de capacidade, esforco e controle por familia, com camera opcional e alternativas simples. Registrar resultados e data, permitir pular.
- Aceite: gerar plano com ou sem avaliacao; jamais exigir teste maximo ou camera; capacidade de flexao nao determina capacidade de barra.

#### P03 | P0 | Prescricao por objetivo e fases
- [ ] Evoluir `generatePlan` de selecao alternada de blocos para motor versionado de 30 dias com adaptacao/desenvolvimento/progressao condicional/consolidacao/revisao; distinguir objetivo principal e varios secundarios, forca/hipertrofia/resistencia/mobilidade/condicionamento. Selecionar por elegibilidade, prioridades e equilibrio. Garantir aquecimento, transicoes, intervalos, volta a calma e duracao realista, inclusive unilateral. Se nao houver solucao, explicar restricao e oferecer ajuste ao usuario.
- Aceite: determinismo por seed, perfil, catalogo e versao de regras; 30 datas locais contiguas; nao inventar volume ou intensidade clinicamente validados; cada plano explicavel.

#### P04 | P0 | RecoveryEngine e divisoes
- Base: proibicao global de sessoes consecutivas limita 4–7 dias e Push/Pull/Legs.
- [ ] Implementar Full Body, Upper/Lower, PPL, circuitos, habilidade, mobilidade/recuperacao ativa; escolher por nivel e equipamentos. Avaliar carga por padrao/grupo e dias adjacentes, alternar intensidade, permitir dias consecutivos somente quando apropriado. Usar a mesma regra em geracao, edicao, reagendamento e importacao. Corrigir `validPlan` para historico separado.
- Aceite: testes de 1 a 7 dias, inclusive quatro dias Upper/Lower e rotinas leves; sem excesso de volume nem duplicacao compensatoria; informar quando dias disponiveis viram descanso. Regras aprovadas por profissional.

#### P05 | P1 | Rotinas e editor avancado
- [ ] Ampliar cinco presets: zero, baixo impacto, 10 min, apartamento, flexao, barra, forca, mobilidade, intermediario, avancado. Criar/duplicar/remover/reordenar, series/reps/tempo/cadencia, descanso por bloco/serie, unilateral, circuitos, observacoes, aquecimento/volta a calma. Validar rotina antes de usar em plano.
- Aceite: editor completo sem perder alteracoes; duracao estimada considera todos os componentes; export/import validos; rotinas livres nao alteram plano sem acao.

#### P06 | P1 | Edicao de calendario e sessoes
- [ ] Visao dia/semana/mes/ciclo; reagendar sessoes perdidas, editar apenas uma ou futuras do mesmo modelo, mudar dias, pausar/retomar, cancelar, substituir, versao curta. Recalcular so sessoes futuras, historico e origem do reagendamento preservados. Alertar restricoes e apresentar diff antes de aprovar.
- Aceite: nenhuma sessao concluida alterada; sem duplicar treino ou comprometer recuperacao; datas corretas em fuso e horario de verao.

#### P07 | P1 | Dashboard Hoje
- [ ] Dia do plano, progresso, duracao, rotina, proxima sessao, descanso/recuperacao, iniciar, versao curta, reagendar, substituicao, treino livre, estado sem plano e ciclo concluido. Navegacao principal Hoje/Plano/Rotinas/Exercicios/Evolucao; jogos continuam acessiveis.
- Aceite: CTA contextual para todos os estados; nenhuma rota morta; layout mobile e desktop.

#### P08 | P0 | Validadores e testes de prescricao
- [ ] Centralizar regras obrigatorias vs preferencias; separar validacao de estrutura, sessao futura e historico. Testar perfil impossivel, sem equipamento, exclusoes, baixo impacto, 5–60min, objetivos secundarios, niveis individuais, entradas malformadas, mudanca de catalogo, substituicoes, datas/fusos. Manter e expandir property tests de 2.592 combinacoes.
- Aceite: zero violacao de restricao obrigatoria nas combinacoes; resultados explicaveis e revisados; sem enfraquecer assertions para passar.

### W — Executor unificado e experiencia de treino

#### W01 | P0 | Maquina de estados unica
- [ ] Consolidar treino manual, guiado, camera e adaptador legado em estados explicitos (preparacao, aquecimento, serie, descanso, transicao, volta a calma, resumo, pausa, interrompido, concluido). Extrair controlador de `manualScreen` e reutilizar o que funciona em `sessionRunner.ts` sem quebrar jogos.
- Aceite: uma sessao possui ID unico e eventos idempotentes; terminar/voltar/atualizar nao duplica resultado; sem camera continua funcional.

#### W02 | P0 | Alternancia camera/manual por serie
- [ ] Preservar contagem, timer e metricas na troca de modalidade; distinguir contagem medida, corrigida e manual. Tratar autorizacao negada, troca de camera, desconexao, encerramento e erro durante inicializacao assincrona. Nao reabrir camera apos navegar; garantir dono unico e cancelar callbacks atrasados.
- Aceite: alternar varias vezes nao duplica reps; camera fecha ao sair, pausar quando apropriado, terminar ou perder autorizacao; nenhuma captura em modo manual.

#### W03 | P0 | Checkpoint e recuperacao integral
- [ ] Persistir sessao livre e programada, legado e Coach, bloco/serie atual, valor manual atual, dados acumulados de camera, timer, pausa, modo, descanso, resultados e resumo pendente. Validar revisao da rotina e consistencia do checkpoint. Restaurar sem iniciar camera/timer automaticamente. Tratar fechamento durante resumo e gravacao atomica de resultado + limpeza do checkpoint.
- Aceite: reload em cada estado (incluindo resumo antes de salvar) retoma sem perder ou duplicar progresso; checkpoint invalido nao corrompe historico.

#### W04 | P1 | Controles e treinamento guiado
- [ ] Exibir exercicio/serie atual e total, meta, reps, cadencia, sustentacao, tempo, descanso, proximo exercicio, avatar e passos, pular/ajustar/substituir. Implementar ajuste de repouso, versao curta e ajuste de repeticoes com validacao. Usar voz existente/MP3 e fallback do navegador, controles persistentes de audio e acessibilidade.
- Aceite: nao ha botao sem funcao; suporte a treinos por reps, tempo, isometria, alternados, unilateral e circuito; treino segue sem audio ou WebGL.

#### W05 | P0 | Resumo, esforco e dor
- [ ] Mesmo questionario em todos os modos, esforco por sessao e opcional por exercicio/serie; resultado por bloco, duracao ativa, fonte, amplitude/tecnica/confianca quando mensuraveis. Dor interrompe exercicio, suspende progressao e pede orientacao profissional; nao sugerir retomar apenas por clique. Implementar fluxo de reavaliacao com orientacao adequada sem diagnosticar.
- Aceite: dor nunca aumenta dificuldade; ausencia de camera nao vira tecnica zero; sessao parcial e resultado inconclusivo sao distintos.

#### W06 | P1 | Historico de sessoes avulsas
- [ ] Integrar treinos livres, pratica de exercicio, legado e plano em historico unificado com origem explicita e ID; incluir detalhes por serie e versoes; evitar duplicidade com `addHistory`. Permitir consultar/retomar sessao parcial conforme regras.
- Aceite: treino livre aparece em evolucao sem contar como sessao planejada; totais consistentes e exportaveis.

### V — Visao computacional, avaliadores e feedback

#### V01 | P0 | Registro de capacidades reais
- [ ] Trocar `cameraReady` baseado em existencia de exercicio legado por registro de avaliadores com detector, tipo, versao, angulos, landmarks exigidos, criterios observaveis, limites conhecidos e status de validacao. Auditar os 31 detectores legados e os 10 novos manuais.
- Aceite: nenhum botao de camera para avaliador ausente/nao suportado; suporte parcial claramente indicado; modo guiado sempre disponivel.

#### V02 | P0 | Calibracao e geometria
- [ ] Revisar `bodyFraming.ts`, `calibration.ts`, `jointAngles.ts`, smoothing e `live-camera.ts`; usar enquadramento adequado ao exercicio (em pe/no chao/barra), angulo recomendado, espelhamento, escala e proporcoes, visibilidade, estabilidade da camera. Nao inferir iluminacao apenas de landmarks nem alegar profundidade exata de video monocular.
- Aceite: oclusao, fora do quadro, pessoa virada, camera baixa ou angulo incorreto geram orientacao/inconclusivo, nao penalidade automatica.

#### V03 | P0 | Maquina de estados de movimento
- [ ] Definir fases por familia, histerese, suavizacao, debounce, tempo minimo, pausa, tracking lost e recalibracao. Contagem exige ciclo suficiente, respeitando amplitude individualizada e diferenciando tentativa parcial. Isometria acumula apenas tempo observado com confianca. Testar timestamps irregulares, zero FPS e perda de pose.
- Aceite: fixtures anotadas demonstram contagem sem duplicidade, sem soma enquanto camera perde rastreamento ou timer pausado; ajuste manual possivel.

#### V04 | P0 | Tecnica, confianca e cobertura separadas
- Base: `assessFrame` mede visibilidade de landmarks; nao mede cobertura de criterios tecnicos. Media de visibilidade nao e nota de postura.
- [ ] Modelar `TechniqueScore`, `DetectionConfidence`, `AssessmentCoverage` com pesos e criterios observaveis por angulo; cobertura = criterios avaliados/criterios aplicaveis, nao apenas pontos visiveis. Se baixa confianca/cobertura, tecnica nula, mostrar motivo. Versionar algoritmo; persistir origem e amostras agregadas, sem armazenar frames pessoais.
- Aceite: teste distingue movimento incompleto, rastreamento ruim e tecnica adequada; nao usa percentual arbitrario como seguranca clinica; metricas de versoes/exercicios distintos nao comparadas diretamente.

#### V05 | P1 | Novos detectores por exercicio
- [ ] Planejar implementacao dos 10 atuais: flexao na parede, marcha controlada, mobilidade de ombros, mobilidade de bracos/punhos, dead bug, sustentacao na barra, barra escapular, barra fixa, remada com elastico e elevacao dos calcanhares; adicionar detectores dos novos exercicios elegiveis por fases. Avaliar quais criterios sao realmente observaveis pelo modelo (por exemplo, punho/escapula/ancoragem podem nao ser confiaveis); manter manual quando impossivel.
- [ ] Reutilizar detectores por familia somente quando a semantica do movimento permitir; implementar testes especificos de rep/isometria/alternancia por avaliador.
- Aceite: cada exercicio tem avaliador validado OU justificativa explicita de manual-only; nao prometer deteccao universal nem inventar sinais. Priorizar movimentos basicos de maior uso.

#### V06 | P1 | Criterios avancados
- [ ] Implementar criterios observaveis de amplitude, cadencia, estabilidade, alinhamento e simetria, com angulo e landmarks exigidos por exercicio. Relacionar criterios a erros da escola. Parametros experimentais sujeitos a validacao; tolerancias individualizadas e sem prescricao universal de angulos.
- Aceite: casos positivos, negativos e inconclusivos por criterio; feedback nao atribui causa clinica nem detecta forca interna, dor ou lesao pela camera.

#### V07 | P1 | Feedback em tempo real
- [ ] Feedback textual/visual/voz com prioridade (perda de rastreamento, pausa, instrucoes tecnicas), cooldown, nao repetir continuamente, destaque de articulacao/erro e comparacao com avatar quando pertinente. Modo silencioso e legendas; feedback nao deve distrair em movimento complexo.
- Aceite: orientacoes especificas, acionadas por evidencia suficiente; sem feedback contraditorio ou excessivo; latencia medida em dispositivos de referencia.

#### V08 | P0 | Validacao com dados anotados
- [ ] Criar fixtures sinteticas e gravacoes consentidas para avaliacao offline, sem adicionar dados pessoais ao repositorio. Casos de corpos diversos, angulos, oclusao, iluminacao, movimentos corretos/parciais, erros, pausas. Medir erro de contagem, precisao/recall por criterio, falsos alertas e taxa de inconclusivos; definir metas antes de aprovar.
- Aceite: relatorio por avaliador e versao, revisao de profissional qualificado, desativar avaliador nao aprovado. Teste de navegador com camera falsa nao substitui esta etapa.

### D — Treinador adaptativo e ciclos seguintes

#### D01 | P0 | Motor de progressao granular
- [ ] Substituir proposta baseada no resultado geral da sessao por historico de cada exercicio/familia: reps/tempo cumpridos, esforco, consistencia, tecnica quando confiavel, restricoes e recuperacao. Propor aumentar UMA variavel por vez, manter, reduzir, regredir/substituir; sem progressao baseada apenas em porcentagem da camera. Considerar ausencia de camera normalmente.
- Aceite: duas sessoes faceis de exercicios distintos nao liberam progressao de outro movimento; resultado ruim ou dor nao aumenta carga; propostas respeitam duracao e equipamento.

#### D02 | P0 | Recuperacao e seguranca adaptativa
- [ ] Integrar `RecoveryEngine` (P04), fadiga/esforco relatado, sessoes perdidas, descanso, duracao e limitacoes. Nao compensar faltas em dobro. Dor suspende atividade afetada e impede progressao ate reavaliacao apropriada. Revisar politica atual que bloqueia todo plano se qualquer dia historico tem dor; manter historico intacto e permitir retomada segura por fluxo explicito.
- Aceite: dor bloqueia progressao, inclusive apos importacao e criacao de novo ciclo sem reavaliacao; replanejamento preserva descanso; decisao explicavel.

#### D03 | P1 | Aplicacao e auditoria de propostas
- [ ] Mostrar antes/depois por sessao/serie, motivo, dados usados, regra e versao; aceitar/rejeitar individualmente, recalcular e desfazer alteracoes futuras. Evitar propostas obsoletas usando revisao e ID de origem. Validar lote atomico e nao aplicar parcialmente se invalido.
- Aceite: aprovar/rejeitar tem efeito real; proposta vencida nao sobrescreve edicao posterior; historico concluido invariavel.

#### D04 | P1 | Novo ciclo de 30 dias
- [ ] Avaliacao de fim de ciclo (nao teste maximo), comparacao com inicio, capacidade por familia e preferencias; gerar proposta com base em historico completo, nao apenas perfil atual. Arquivar ciclo anterior com metadados; considerar dias ausentes e resultado parcial. Permitir iniciar novo ciclo sem apagar anterior.
- Aceite: segundo ciclo usa evidencias justificaveis; usuario pode ajustar disponibilidade; ciclo anterior continua consultavel/exportavel.

#### D05 | P0 | Revisao profissional e regras versionadas
- [ ] Transformar limiares, progressao, volume e descansos em configuracoes versionadas revisaveis; documentar origem, pressupostos e contraindicacoes. Regra preliminar nao deve receber status de prescricao validada.
- Aceite: aprovacao profissional registrada, casos de teste manuais e automatizados; sem promessa de emagrecimento localizado ou resultado garantido.

### E — Evolucao e gamificacao

#### E01 | P1 | Dashboard completo
- [ ] Adesao (descanso planejado respeitado), minutos ativos, series/reps, graficos por exercicio/familia, recordes, tendencias de tecnica apenas quando comparaveis, distribuicao muscular, esforco, comparacao entre ciclos. Filtros por periodo/origem; estado sem dados.
- Aceite: valores calculados a partir de resultados reais, nao valores mock; camera e manual distinguiveis; tecnicas de diferentes avaliadores nao misturadas.

#### E02 | P1 | Historico e detalhes de ciclos
- [ ] Navegar em ciclos arquivados, sessoes, series e alteracoes; exportar periodo; separar treino planejado, avulso e jogos. Permitir correcoes manuais auditaveis sem reescrever resultado original.
- Aceite: totais conferem com dados de origem; historico sobrevive a atualizacao/catalogo/backup.

#### E03 | P1 | Medidas corporais e privacidade
- [ ] Aprimorar peso/cintura opcionais, data, edicao/exclusao, graficos e unidade, validacao de valores. Nao estimar gordura corporal ou calorias como medida precisa sem dados/metodo. Nao exigir fotos; se adicionar fotos, consentimento, local e exclusao individual.
- Aceite: sem dado obrigatorio; medida nao vira condicao para treinar; exclusao respeitada em backups futuros.

#### E04 | P1 | Gamificacao integrada
- [ ] Substituir duas conquistas basicas por catalogo versionado: primeira semana/ciclo, consistencia, primeira habilidade, tecnica, descanso. Desafios semanais proporcionais, integrar jogos existentes como cardio complementar sem confundir rep/metricas. Sem punir dia de descanso nem incentivar sobrecarga.
- Aceite: conquistas persistentes, idempotentes, recalculaveis e sem contagem duplicada; jogos seguem disponiveis.

### S — Dados locais, backup e seguranca

#### S01 | P0 | IndexedDB como fonte de verdade
- Base: replica IDB secundaria do localStorage; risco de divergencia, perda de gravacao ou reimportacao de estado antigo.
- [ ] Repositorio assincrono transacional, stores por entidade ou desenho equivalente, schema versionado, migracao unica/validada do `mm2` existente, revisoes e protecao contra concorrencia entre abas. Aguardar commit e mostrar erro de quota/indisponibilidade; fallback explicito sem conflito entre fontes. Tratar `onblocked`, `versionchange`, abort e persistencia do navegador.
- Aceite: testes de migracao, reload, duas abas, falha de transacao e quota; nenhum resultado perdido/duplicado; sem restaurar dados apagados.

#### S02 | P0 | Integridade e exclusao
- [ ] Validacao estrita e limites de todos os campos importados (incluindo proposals, archives, metrics e blocks), IDs unicos, referencias consistentes, schema/versionamento. Separar validacao de historico e elegibilidade atual. Garantir exclusao atomica de todas as copias Coach, checkpoints, cache de dados e historico pessoal associado conforme escopo escolhido.
- Aceite: JSON malformado, campos arbitrarios, arrays enormes, tipos errados e referencias inexistentes rejeitados sem alterar estado; exclusao seguida de reload nao recupera dados; confirmar o que sera mantido no MoveMove legado.

#### S03 | P1 | Backup e compartilhamento
- [ ] Backup integral opcional do app (Coach + historico/preferencias/jogos existentes conforme escopo), manifest/schema, preview de importacao, substituicao ou merge explicito, rollback. CSV por periodo/exercicio, escape de formulas/valores; rotinas/planos portaveis sem dados pessoais ou resultados; exportacao/importacao simetrica, validacao de equipamentos e revisoes.
- Aceite: roundtrip recupera dados com fidelidade; backup de versao anterior migra; arquivo danificado nao corrompe dados; exportacao compartilhavel nao inclui perfil/medidas/dor.

#### S04 | P0 | Seguranca de aplicacao
- [ ] Auditar `public/_headers`, `docker/nginx.conf`, hosting real, CSP (WASM/Workers/WebGL sem excecoes amplas), Permissions-Policy de camera/microfone, HTTPS, origem de assets, XSS, importacao, dependencias, lockfile, secret scanning, licencas. Confirmar configuracao real do Cloudflare Tunnel sem assumir modo TLS a partir do codigo; manter dados de acesso fora do repo.
- Aceite: relatorio de headers testados no preview/staging, vulnerabilidades relevantes tratadas ou aceitas justificadamente, sem segredos no ZIP/logs, sem publicar em producao.

#### S05 | P0 | Privacidade verificavel
- [ ] Revisar captura, streams, workers, chamadas de rede e armazenamento; nenhum frame/video enviado ou gravado por padrao. Recursos essenciais self-hosted, analytics nao obrigatoria e sem rastreio pessoal. Camera somente por acao explicita. Aviso de perda de dados, backup potencialmente sensivel, preferencia de voz. Verificar se voz do navegador depende de servico remoto e oferecer modo offline/texto.
- Aceite: inspeção de rede e storage confirma ausencia de envio de imagem/dados pessoais; permissao negada nao impede treino; exclusao efetiva.

### O — PWA e offline

#### O01 | P0 | Ciclo de vida do Service Worker
- [ ] Revisar registro, escopo, navegacao por hash, `current` em reinicio do worker, selecao da versao de cache (nao confiar na ordem de `caches.keys()`), atualizacao atomica, falha de precache, cache antigo, isolamento de origens e rollback. Nao ativar atualizacao no meio de treino.
- Aceite: install/activate/restart/update/offline funcionam em preview HTTPS/localhost; falha no download nao inutiliza versao anterior; sessao em andamento preservada.

#### O02 | P1 | Download seletivo e status
- Base: `scripts/coach-offline.mjs` percorre o dist inteiro e `sw.js` usa `addAll` de todos os recursos.
- [ ] Separar shell/catalogo/modelo/wasm dos pacotes de avatar/animacoes/voz/jogos, permitir baixar plano, biblioteca ou recursos por demanda, mostrar progresso/tamanho/espaco e remover cache de assets sem apagar dados pessoais. Tratar rede lenta, interrupcao, quota e recursos ainda nao baixados.
- Aceite: usuario consegue preparar plano especifico offline, nao precisa baixar tudo; erro tem retry; cache de recursos nao se mistura com dados do usuario.

#### O03 | P1 | Instalabilidade e multiplataforma
- [ ] Validar manifest, icons, start_url, scope, standalone, tela inicial, install prompt quando suportado e instrucoes iOS. Testar rotas diretas, reload, orientacao, permissao de camera em PWA, navegacao sem rede.
- Aceite: instalar e abrir no Android e iOS suportados; desktop tambem funciona; sem conexao apos preparacao permite treino manual e guiado com assets baixados.

#### O04 | P0 | Atualizacao sem perda de dados
- [ ] Versionar cache, catalogo, regras e avaliadores separadamente; coordenar migracoes IndexedDB e sessao em andamento. Manter assets/referencias historicas ou fallback de versao; rollback e limpeza segura.
- Aceite: upgrade de fixture v1 para nova versao preserva planos/historico; recusa de atualizar durante treino respeitada; teste com rede interrompida.

### Q — Qualidade, performance e homologacao final

#### Q01 | P0 | Testes unitarios e de propriedades
- [ ] Cobertura dos novos contratos, regras, grafo, prescricao, recuperacao, datas, adaptacao, importacao, migracoes e estados. Expandir 15 testes existentes; adicionar casos de invariantes e falhas B06.
- Aceite: suite deterministica, sem depender de rede/camera real; cenarios negativos incluidos; logs versionados.

#### Q02 | P0 | E2E e integracao
- [ ] Expandir quatro testes em `e2e/coach.spec.ts`: onboarding, plano, calendario, editar rotina, 3D/fallback, treino manual/camera, negacao, alternancia, perda de enquadramento, checkpoint, resumo, dor, adaptacao, novo ciclo, export/import, delete, offline/update e regressao dos jogos. Usar fixtures de camera ou driver de pose controlado; nao marcar como real-camera validado.
- Aceite: E2E executados em CI e relatorio; testes com dados limpos e persistidos; substituir asserts fixos de '41 exercicios' por contrato de catalogo atualizado.

#### Q03 | P0 | Matriz de dispositivos e camera real
- [ ] Desktop Chrome/Edge/Firefox/Safari; Android/iOS em tamanhos e orientacoes reais, dispositivos de baixa/intermediaria capacidade; camera frontal/traseira quando suportado, autorizacao negada, pouca luz, background e retorno. Documentar versao e resultado por dispositivo.
- Aceite: sem blocker nos dispositivos declarados suportados; limitacoes transparentes e fallback manual; ensaio fisico com pessoas consentidas.

#### Q04 | P1 | Performance e gerenciamento de recursos
- [ ] Medir TTI/tempo ate interface util (meta preliminar <=3 s em condicoes definidas), FPS 3D (meta 30 em referencia), latencia p95 de feedback (meta 300 ms), memoria, bateria e tamanho dos downloads. Lazy-load, compactacao de GLB/texturas, reduzir qualidade adaptativamente, parar rAF/inferencia ao ocultar e dispose ao sair. Evitar alocacoes por frame e instancias duplicadas.
- Aceite: benchmarks reproduziveis com dispositivo/condicao, metas aprovadas ou limitacoes explicadas; sessao longa sem vazamento observado.

#### Q05 | P0 | UX, i18n e acessibilidade
- [ ] Revisar fluxo mobile-first, navegacao por teclado, foco, leitor de tela, labels, contraste, targets de toque, reduced motion, fallback textual do avatar, aria-live com moderacao, linguagem clara. Integrar novas strings ao Lingui em vez de textos hardcoded; testar PT-BR. Revisar feedback sem estigma e estados vazios/erros.
- Aceite: meta WCAG 2.2 AA, auditoria automatizada + manual documentada; app usavel sem mouse, sem som, sem camera e sem 3D.

#### Q06 | P0 | Homologacao pedagogica e biomecanica
- [ ] Revisao por profissional de educacao fisica dos exercicios, animacoes, instrucoes, erros, volume, recuperacao, progressao, limitacoes e avaliadores. Registrar aprovador, data, versao, observacoes. Exercicios nao validados nao devem ser habilitados para prescricao/correcao automatica de producao.
- Aceite: evidencias reais de revisao, nao uma afirmacao do agente; bloqueio de release quando pendente criterio de seguranca relevante.

#### Q07 | P0 | Release candidate e entrega
- [ ] Atualizar README, CLAUDE.md, docs de arquitetura/catalogo/regras/privacidade, changelog, backlog com status e evidencias. Executar instalacao limpa, build, testes, preview, staging se autorizado; gerar ZIP fonte sem node_modules, .git, .env ou chaves e opcional dist separado. Relatar riscos residuais, resultados, licencas e rollback.
- Aceite: candidato reproduzivel; nao declarar 100% concluido com gates pendentes; nao executar `scripts/deploy.sh` sem autorizacao explicita.

## 5. Matriz de rastreabilidade da especificacao original

| Requisito original | Tarefas que fecham a lacuna |
|---|---|
| RF-01 Perfil/onboarding | P01–P02, B04, S01 |
| RF-02 Hoje | P07 |
| RF-03 Plano 30 dias | P03–P04, P08, D04 |
| RF-04 Calendario | B05, P06 |
| RF-05 Biblioteca de rotinas | P05, C05 |
| RF-06 Editor | P05, P08 |
| RF-07 Biblioteca de exercicios | C01–C03, C05–C06 |
| RF-08 Progressao de calistenia | C04, D01–D05 |
| RF-09 Escola | C03, C05, A02–A05 |
| RF-10 Avatar 3D | A01–A05 |
| RF-11 Executor | W01–W06 |
| RF-12 Camera | V01–V06, V08, W02 |
| RF-13 Feedback | V07, W05 |
| RF-14 Adaptacao | D01–D05 |
| RF-15 Evolucao | E01–E03, W06 |
| RF-16 Gamificacao | E04, B02 |
| RF-17 Backup | S01–S03, S05 |
| RNF Offline/local-first/privacidade | S01–S05, O01–O04 |
| RNF Acessibilidade, performance, qualidade | B01–B03, Q01–Q07 |

## 6. Gates para considerar o projeto concluido

- Gate G1 — Baseline: instalacao limpa, lint/build e suite original e Coach executados.
- Gate G2 — Produto: onboarding, plano de 30 dias, rotinas, calendario, escola, avatar 3D, treino sem/com camera, adaptacao e evolucao demonstrados de ponta a ponta. Sem placeholder disfarcado de funcionalidade.
- Gate G3 — Dados: migracao, backup, importacao, exclusao e recuperacao de sessao em testes, sem perda ou duplicacao.
- Gate G4 — Privacidade e seguranca: camera opcional, sem transmissao de frames, headers/licencas/dependencias revisados.
- Gate G5 — Offline e compatibilidade: preview/PWA, atualizacao e matriz de dispositivos, fallback manual/2D.
- Gate G6 — Evidencia fisica: validacao independente de animacoes, prescricao e avaliadores. Sem evidencias, manter status experimental/bloqueado.
- Gate G7 — Entrega: relatorio com cada ID, arquivos alterados, comandos, resultados e bloqueios. Deploy somente com autorizacao.

## 7. Comandos de partida

```sh
# Na raiz do pacote extraido, em uma branch separada do projeto real
npm ci
npm run test:coach
npm run lint
npm run build
npx playwright install chromium
npm run e2e
npm run preview
```

O Vite informa o endereco/porta. O dev server pode usar HTTPS/mkcert; Playwright atual espera `https://localhost:5173`. Ajustar configuracao conscientemente em CI, sem desabilitar seguranca de producao. A rota do Coach e `/app/#/coach`. Nao executar `scripts/deploy.sh`.

## 8. Formato de acompanhamento

Para cada ID: `TODO | IN_PROGRESS | DONE | BLOCKED | NOT_APPLICABLE` + arquivos modificados + teste/evidencia + risco residual. DONE exige aceite demonstrado. NOT_APPLICABLE exige justificativa de produto. Se um componente depender de asset, revisao fisica, ambiente ou permissao indisponivel, registrar BLOCKED com proxima acao concreta e continuar itens independentes. Nao interromper a cada decisao pequena; nao esconder bloqueios nem declarar validacao nao realizada.


## 9. Acompanhamento desta entrega

Consulte [o estado por ID](STATUS-IMPLEMENTACAO.md) e o [relatório de testes](RELATORIO-LOCAL.md).
