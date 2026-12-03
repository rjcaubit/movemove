# MoveMove Coach - primeira entrega de engenharia

## Base e decisões

Implementado sobre o ZIP fornecido pelo usuário (versão package.json 0.5.0, catálogo 31 exercícios). A interface principal é TS/DOM, Phaser permanece nos jogos e a câmera permanece sob PoseRuntime. O Coach é uma área adicional acessível na Home e em `/app/#/coach`.

A persistência nova utiliza o adaptador síncrono existente `src/app/services/storage.ts` (localStorage no navegador), não IndexedDB. Essa decisão evita migrar os dados da aplicação principal sem testes de regressão completos. Jogos já usam IndexedDB. O backup novo abrange apenas o plano atual e as rotinas do Coach, não os dados de jogos nem o histórico original.

## Aplicação do pacote

1. Crie uma branch de trabalho no repositório original (`git switch -c feature/movemove-coach`).
2. Extraia o ZIP de alterações na raiz do repositório, sobrescrevendo os arquivos listados. Não substitua a árvore inteira; o ZIP é um overlay. Revise `git diff` e `git status`.
3. Use Node >=22.19 (requisito das dependências existentes). Rode `npm ci`, `npm run lint`, `npm run build` e `npm run dev`.
4. Abra `/app/#/coach`, ou use o botão Coach na tela inicial. Não publique em produção até concluir testes e validação.
5. Execute `node --experimental-strip-types --test tests/coach/model.test.mjs` e `npm run e2e -- coach.spec.ts`. Para a suíte completa, `npm run e2e`.

## Entregas e situação

| Frente | Situação nesta entrega |
|---|---|
| Fundação e arquitetura | Módulos novos isolados, integração com hash router e UI original. |
| Onboarding | Objetivo, nível, duração, data inicial, dias disponíveis, equipamentos existentes, baixo impacto e exclusões; confirmação de adulto e ausência de restrição que exija avaliação prévia. |
| Planejamento | Regra determinística, 30 datas locais, revisão e ativação, alternância de treino/descanso, restrições, aquecimento/volta à calma quando disponíveis. |
| Calendário | Status, seleção de dia, detalhes, reagendamento dentro do ciclo quando compatível com dias disponíveis e recuperação. |
| Rotinas | Criar, editar, excluir, reordenar blocos e definir reps, duração e descanso; treino guiado avulso. |
| Biblioteca | 31 exercícios existentes, busca/filtro, instruções, dicas, animação 2D existente, prática individual. |
| Treino | Executor guiado/manual com cronômetro, descanso, registro de repetições e feedback final. Opção câmera via executor existente; integração de resultados com plano. |
| Câmera | Detectores e feedback existentes, sem novo algoritmo nem validação física. Nenhum acesso à câmera no fluxo manual. Não registra esforço ou dor na execução por câmera. |
| Evolução | Adesão e resultados do ciclo ativo, indicação manual/câmera, histórico existente. |
| Progressão | Recomendações conservadoras de manutenção/redução, sem progressão automática. Relato de dor manual bloqueia novos treinos do plano ativo; requer nova avaliação antes de criar outro plano. |
| Backup | Importação validada, exportação e exclusão apenas dos dados do Coach. |
| Avatar anatômico 3D | Pendente. O guia 2D é explicitamente identificado; não é avatar anatômico. |
| PWA/offline, gamificação ampliada | Pendentes. As funcionalidades originais foram mantidas, sem teste E2E completo. |

## Limitações conhecidas e decisões provisórias

- O motor usa as opções e a taxonomia atuais do catálogo (quatro grupos musculares, três tipos de equipamento). Não há cobertura adequada para puxadas, barras, progressões avançadas ou um plano de calistenia completo para especialistas. Os níveis são filtros e parâmetros iniciais, não uma garantia de adequação fisiológica.
- Seleção e tempos são regras de engenharia ilustrativas, sem revisão profissional. Não lançar como prescrição validada. A biblioteca original e seus detectores precisam de auditoria; equipamento e impacto são restrições aproximadas do catálogo. O app não diagnostica, não garante segurança da execução, nem promete emagrecimento localizado.
- A duração é teto estimado de blocos e descansos, não promessa de preencher todo o tempo. O motor limita a quantidade de blocos e pode escolher menos dias do que os disponíveis para recuperação; preparação, calibração e transições reais podem aumentar a sessão. O modo manual depende de confirmação pelo usuário; não mede técnica.
- O plano ativo é único. Substituí-lo exige confirmação, mas o histórico detalhado de ciclos não é preservado; exporte backup antes. Uma sessão parcial fica registrada e não pode ser retomada nesta entrega. Não há checkpoint durante o treino, nem troca de modo durante sessão. Rotinas personalizadas não são vinculadas ao planejamento automático.
- A câmera reaproveita o executor original. As metas por bloco são estimativas e podem ser atingidas ou não; a avaliação não é diagnóstico nem nova nota de qualidade. Os dados manuais não devem receber nota de amplitude (histórico mostra sem medição).
- A funcionalidade de armazenamento original pode usar memória se localStorage estiver indisponível; não há garantia de persistência nesses casos.
- Não há assets novos, backend, autenticação, telemetria, deploy ou mudança de infraestrutura. Não houve análise do Dojo Capi porque o ZIP não foi enviado.

## Testes executados

- `node --experimental-strip-types --test tests/coach/model.test.mjs`: 8/8 passaram. Inclui 2.592 combinações de perfil, duração, nível, equipamento, impacto e disponibilidade, verificando invariantes de datas, duração, recuperação e catálogo. Também valida backup, imutabilidade dos resultados, reagendamento e adaptação do executor de câmera.
- TypeScript: verificação estrita isolada dos novos módulos e suas dependências acessíveis passou. Verificação da integração não reportou erros nos arquivos modificados, mas o projeto completo não pode ser compilado sem dependências.
- `npm ci --offline`: falhou por pacote ausente no cache. Tentativa online não completou dentro do limite. Build, Playwright, renderização em navegador, testes de câmera e testes físicos não executados neste ambiente. Testes E2E novos incluídos, pendentes de execução.

## Próximas entregas necessárias

1. Instalar dependências e executar build, suíte de regressão e E2E; corrigir falhas. Revisar ergonomia mobile/desktop com navegador real.
2. Revisar catálogo e prescrição com profissional de educação física, ampliar taxonomia, exercícios, progressões, equipamentos e rotinas; criar engine de progressão, revisão de planos e histórico de ciclos. Implementar checkpoint, alternância de modo, melhor persistência e segurança de backup.
3. Criar/licenciar avatar 3D anatômico, rig e clips GLB, integrar visualizador Three.js com controles, músculos, erros demonstrados e fallback 2D. Validar todos os movimentos.
4. Auditar avaliadores existentes, implementar confiança/cobertura explícita, calibrar heurísticas e testar com dados anotados e pessoas reais; integrar avaliação pós-treino da câmera.
5. Completar PWA/cache offline, IndexedDB/migrações, acessibilidade, performance, revisão de segurança, gamificação e testes de aceitação. Só então aprovar release de produção.
