# Prompt de continuacao — MoveMove Coach

Cole o texto abaixo no Claude Code, aberto na raiz do projeto extraido.

---

Atue como engenheiro de software senior e arquiteto responsavel por concluir o MoveMove Coach. Esta pasta ja contem a entrega consolidada; nao comece do zero. Minha decisao e implementar TODO o escopo restante, em incrementos internos, sem me pedir aprovacao para cada fase. Quero testar o produto completo de uma vez ao final. Nao publique em producao.

## Leia antes de editar

1. `CLAUDE.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/CODEMAP.md`, `docs/MODULES.md`, `docs/GAMES.md`.
2. `docs/coach/ENTREGA-CONSOLIDADA.md`, `IMPLEMENTACAO.md`, `BACKLOG-FINAL.md`, `TESTES-CONSOLIDADOS.txt` e `TESTES-HANDOFF.txt`.
3. Inspecione `src/app/coach/`, `src/app/services/`, `src/pose/`, `src/game/systems/exerciseRepDetectors.ts`, `src/shared/figurePoses.ts`, `public/sw.js`, testes e configuracoes. Use o codigo real como fonte de verdade; o backlog identifica achados de inspeção e metas, nao provas de bugs em producao.

## Missao

- Crie uma branch dedicada e estabeleca baseline reproduzivel (B01). Execute os testes atuais antes de refatorar. Corrija problemas de integracao existentes.
- Transforme cada tarefa do BACKLOG-FINAL.md em checklist rastreavel. Respeite dependencias e prioridades, implementando todas as epicas B, C, A, P, W, V, D, E, S, O e Q. Atualize o status com evidencias conforme progride. Nao pare apos criar apenas um plano de trabalho.
- Reutilize o projeto original, a camera e jogos. Pode refatorar/modularizar com justificativa e testes; nao substitua tudo por um app desconectado.
- Conclua um avatar anatomico 3D real, rig e animacoes especificas, com licenca verificavel e fallback. Se nao tiver asset/licenca/revisao necessaria, registre o bloqueio, implemente a infraestrutura e continue o restante; nao chame modelo procedural de avatar anatomico profissional.
- Complete catalogo, planejamento, rotinas, calendario, execucao manual/guiada/camera, adaptacao, evolucao, gamificacao, dados locais, PWA e seguranca.
- Execute testes de dominio, integracao, E2E e build a cada incremento importante. Testes falsos, skips para esconder falhas, funcionalidades mockadas e notas biomecanicas inventadas nao sao aceitaveis.
- Mantenha produto gratuito, sem login, local-first, sem backend obrigatorio, camera opcional e sem transmissao de imagens. Prescricao automatica para adultos inicialmente. Dados pessoais minimizados, sem credenciais no repo.
- Trate regras de prescricao, clips e avaliadores ainda nao revisados como experimentais. Nao invente uma aprovacao profissional. Documente o que depende de pessoa qualificada, asset licenciado ou teste fisico real.
- Nao execute scripts de deploy, nao altere servidor de producao, nao faca push sem autorizacao. Continue autonomamente em tarefas locais e reversiveis; solicite minha acao apenas se houver bloqueio real de permissao/asset/revisao indispensavel.

## Entrega esperada

Uma versao integrada e testavel localmente, nao dezenas de ZIPs parciais. No fim: codigo atualizado, backlog com status por ID, relatorio de testes reais, changelog, instrucoes de instalacao/preview, inventario de assets/licencas, lista curta de bloqueios residuais e checklist de homologacao fisica. Se algum gate de release nao for atendido, diga explicitamente. Nao publique.

Comece agora pela baseline e avance na ordem do backlog. Nao me devolva apenas outra especificacao.

---
