# MoveMove Coach — versão consolidada para homologação

Este pacote contém o projeto completo baseado no ZIP enviado, incluindo a entrega 01 e os novos módulos. Não é necessário sobrepor o ZIP anterior. Não foi publicado em produção. O projeto é gratuito, sem conta e local-first.

## Executar

Use Node.js 22.19+ (ou versão LTS compatível com as dependências do projeto). Na pasta movemove-coach:

```sh
npm ci
npm run test:coach
npm run lint
npm run build
npm run preview
```

Abra o endereço informado pelo Vite, normalmente `http://localhost:5173/app/#/coach` (ou HTTPS se configurado). A câmera precisa de localhost ou HTTPS. Para desenvolver: `npm run dev`. Se mkcert causar erro, verifique a instalação e certificados locais. Não rode scripts/deploy.sh para testar. Para E2E: `npx playwright install chromium` e `npm run e2e -- coach.spec.ts`.

## O que foi integrado

- Perfil sem login, objetivo principal/secundário, dias, duração, equipamentos, baixo impacto, exercícios excluídos, nível geral e individual; revisão antes da ativação.
- Plano determinístico de 30 dias, recuperação entre sessões, divisão automática/corpo inteiro/superior-inferior, calendário, reagendamento, pausa, rotinas e substituição por rotina compatível.
- 41 exercícios: 31 do MoveMove e 10 novos no catálogo do Coach. Os novos não possuem detector próprio; alguns ficam apenas na prática/rotinas manuais por segurança. Exercícios avançados não entram automaticamente no plano.
- Biblioteca pesquisável, filtros, favoritos, famílias de progressões, presets e editor de blocos, exportação/importação de rotina.
- Avatar WebGL procedural com geometria tridimensional articulada, sombreamento, rotação, zoom, velocidade, destaques de regiões corporais, visualizações padrão e demonstração de amplitude reduzida para agachamento/flexões. Fallback para Canvas 2D/SVG. Integrado à biblioteca e ao executor. Não é um modelo GLB com musculatura anatômica detalhada; as poses reaproveitam keyframes 2D com profundidade estimada.
- Executor com cronômetro, registro manual de repetições, voz opcional, descanso, indicação do próximo exercício, câmera opcional por bloco usando o PoseRuntime existente, fallback manual, interrupção por dor, resultado por bloco e checkpoint local de sessões programadas.
- Motor existente de câmera reaproveitado: contagem, amplitude e sustentação, calibração, visibilidade de articulações, cobertura/confiança e feedback. Não grava vídeo. Os valores são estimativas e não medem segurança clínica.
- Motor adaptativo preliminar: sugere redução de volume após dificuldade; pequena progressão após duas sessões confortáveis; aplicação mediante aprovação, sem modificar sessões concluídas; bloqueio de progressão após dor.
- Histórico de ciclos, métricas, recordes de repetições, conquistas básicas, medidas opcionais, backup JSON/CSV, exportação de plano sem perfil, dados locais com réplica IndexedDB. A camada localStorage existente continua sendo a interface síncrona; não é uma migração exclusiva para IndexedDB.
- Manifest PWA standalone, service worker, geração de manifesto de cache no build e headers de revalidação. O download de recursos é feito na instalação do SW; aguarde sua ativação e valide offline após o primeiro carregamento completo. Sem backend novo.
- Jogos e desafios do projeto original foram mantidos, mas regressão completa não foi executada.

## Verificação realizada

15 testes automatizados passaram, com 2.592 combinações de perfil e testes de catálogo, coordenadas das animações, regras de adaptação, backup, arquivo de ciclos, visibilidade e restrições. Não há dependência npm nova. Os testes de navegador incluídos não foram executados: a rede npm e a navegação Chromium estavam bloqueadas no ambiente. O build integral, câmera real e desempenho WebGL/SW não foram homologados. A inspeção de TypeScript do projeto com tipos implícitos desativados não retornou erros nos novos módulos, mas retornou erros nas dependências indisponíveis e suas referências, portanto não equivale a lint completo.

## Checklist de homologação (uma rodada, antes de publicar)

1. `npm ci`, `npm run test:coach`, `npm run lint`, `npm run build` e E2E.
2. Criar perfis iniciante e avançado; selecionar dias, duração e equipamentos distintos; conferir calendário, edição e troca de rotina.
3. Executar rotina manual, reiniciar a página durante sessão, retomar e salvar; verificar que os blocos não duplicam.
4. Abrir biblioteca e testar 3D, fallback sem WebGL, rotação, velocidade e favoritos.
5. Testar câmera autorizada e negada; alternar câmera/manual no executor; sair e conferir se a câmera fechou. Testar frontal/lateral, oclusão e perda de enquadramento.
6. Registrar dificuldade e dor; conferir sugestões, pausa e ausência de alteração do histórico.
7. Criar novo ciclo, exportar/importar backup, CSV e rotina; verificar dados em IndexedDB e exclusão.
8. Testar preview de produção offline após instalação do SW, atualizar versão e conferir que o histórico foi preservado.
9. Testar jogos e desafios antigos, Chrome/Edge/Firefox/Safari, Android e iOS, acessibilidade e desempenho.
10. Revisão profissional de animações, instruções, volume, recuperação e critérios de correção antes de produção.

## Limitações remanescentes da especificação original

Não classificar como versão final homologada. O escopo funcional amplo está integrado, mas o avatar anatômico artístico detalhado (rig GLB/Blender e músculos específicos) não foi produzido. Comparações de erros não cobrem cada exercício; a animação de amplitude reduzida é ilustrativa. Não foram desenvolvidos detectores novos para barras, remadas e demais 10 exercícios. Não existe avaliação biomecânica completa de todos os erros, simetria, estabilidade e cadência em todas as famílias. Não há validação física dos parâmetros. A avaliação inicial objetiva, PPL equilibrado, progressão individual automática de habilidades, cadência/unilateral/circuitos configuráveis, revisão de novo ciclo por todo o histórico, adaptação granular por exercício, checkpoint da sessão legada, desafios semanais e integração profunda da gamificação, migração exclusiva IndexedDB, gerenciamento granular de downloads PWA, auditoria CSP e homologação de segurança/acessibilidade ainda requerem evolução. Os requisitos de prescrição e segurança devem ser aprovados por profissional qualificado. O nome da entrega indica pacote consolidado de código, não garantia de prontidão para produção.

## Decisões técnicas

Foi preservada a arquitetura TypeScript/Vite/DOM, Phaser e MediaPipe. WebGL nativo foi adotado em vez de Three.js porque o ambiente não permitiu instalar dependências; o renderer tem fallback. As animações novas são procedurais e experimentais. O escopo de prescrição automatizada inicial é adulto. Nenhuma informação pessoal ou credencial adicional foi incluída no pacote. O backup JSON inclui dados pessoais que o usuário registrar; compartilhe apenas os exports sem perfil quando desejar compartilhar rotinas.
