# Verificação do MoveMove Coach

## Executar localmente

Na raiz do projeto, use Node.js 22.19+ ou 24 LTS.

```powershell
npm.cmd ci
npm.cmd run setup
npm.cmd run build
npm.cmd run preview
```

Abra `http://localhost:5173/app/#/coach`. O arquivo de modelo acompanha o pacote e o build verifica o SHA-256. Para câmera de outro dispositivo na rede local, use HTTPS com `MOVEMOVE_LOCAL_HTTPS=1`.

## Como repetir a verificação

```powershell
npm.cmd run test:coach
npm.cmd run lint
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run e2e
npm.cmd audit --omit=dev
```

Se o encerramento automático do servidor de teste travar no Windows, mantenha `npm.cmd run preview` em um terminal e execute os testes em outro com `$env:MOVEMOVE_E2E_URL = 'http://localhost:5173'`. O Chromium usado em automação tem câmera simulada. A suíte já traz um arquivo legado com extensão `.spec.ts.skip`, que permanece fora da execução.

## Resultados e limites

- Ambiente Windows, Node 24.22.3 e npm 11.19.1.
- A baseline do pacote passou nos 15 testes de domínio. A suíte ampliada passou em 19 de 19 e manteve as 2.592 combinações de planejamento.
- Após a instalação limpa, a checagem de tipos e o build com Vite 6.4.6 passaram. O preview respondeu HTTP 200. Os 19 recursos essenciais do manifesto estavam disponíveis e o pacote de câmera listava o modelo e as três variantes WASM.
- Chromium do Playwright passou em 19 de 19 cenários em 3,1 minutos, incluindo oito cenários do Coach e os fluxos de jogos, treino e desafio do MoveMove original. Câmera negada foi exercitada tanto no Coach quanto no jogo.
- Avisos conhecidos no build para o tamanho dos bundles lazy de Phaser e do visualizador GLB.
- A auditoria do npm encontrou zero ocorrências no conjunto de dependências de execução. O ajuste compatível de lockfile reduziu os avisos de desenvolvimento de 15 para 5. Os restantes envolvem a cadeia da CLI do Lingui e exigem validação separada de upgrade.
- A branch local `feature/movemove-coach-final` foi configurada. A operação de staging falhou ao criar `.git/index.lock` por permissão do workspace. Nenhum commit ou push foi feito. Nenhum script de produção foi executado.
- O servidor Vite de desenvolvimento esbarrou na resolução do otimizador sob as permissões da sessão. O preview da build é o caminho validado neste ambiente.

## Gates de entrega

| Gate | Situação |
| --- | --- |
| G1 Baseline | Instalação, testes automatizados e build reproduzidos com ressalva de ambiente Git/dev. |
| G2 Produto | Fluxos principais integrados. Avatar anatômico e parte do escopo funcional ainda estão em aberto. |
| G3 Dados | Regressões de checkpoint, backup e exclusão cobertas. Faltam concorrência entre abas, quota e recuperação de todos os estados legados. |
| G4 Privacidade | Câmera local opcional e auditoria de dependências verificadas no ambiente de testes. Auditoria de tráfego e configuração de hosting aguardam homologação. |
| G5 Compatibilidade | Offline do Coach verificado em Chromium. Instalação, troca de versões e dispositivos reais continuam pendentes. |
| G6 Evidência física | Bloqueado por falta de revisão profissional, clipes licenciados e validação de câmera em campo. |
| G7 Entrega | Código e documentação locais com rastreamento por ID. Candidato disponível para testes locais. |

Veja [o rastreamento por ID](STATUS-IMPLEMENTACAO.md), [o changelog](CHANGELOG.md) e [o inventário de assets e homologação](LICENCAS-E-HOMOLOGACAO.md).
