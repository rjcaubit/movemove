# Assets e homologação física

## Inventário de distribuição

| Grupo | Origem registrada | Evidência nesta entrega |
| --- | --- | --- |
| Código, interface e animações procedurais | MoveMove, arquivos do handoff | Licença do projeto em `LICENSE`, com os direitos reservados indicados pelo autor. |
| Motor Phaser | Dependência npm fixada no lockfile | Consultar `node_modules/phaser/LICENSE.md` após instalar. |
| Three.js e carregador GLB | Dependência npm fixada no lockfile | Licença MIT fornecida em `node_modules/three/LICENSE`. |
| Arquivos WASM e JS do MediaPipe Tasks Vision | Pacote npm `@mediapipe/tasks-vision` | Metadados do pacote registram Apache-2.0. O build copia os arquivos do pacote instalado. |
| Pose Landmarker Lite | Google MediaPipe, modelo float16 versão 1 | URL e SHA-256 registrados em `scripts/pose-assets.mjs`. Confirmar termos específicos do modelo antes de redistribuição. |
| Sprites e efeitos Kenney | Desert Shooter Pack, conforme créditos do README | CC0 nos créditos do projeto. Conferir a autoria de itens sem atribuição explícita por arquivo. |
| MP3 e MIDI de jogos, imagens e voz Francisca | Arquivos fornecidos no handoff | Direitos por arquivo e condições da voz gerada ainda precisam de confirmação. |
| Rig anatômico e clipes de exercício | Sem asset fornecido | Nenhum cadastrado. O app usa a demonstração ilustrativa existente. |

## Integração de rig e clipes

1. Registre autor, origem, versão e licença que permitam o uso e a distribuição. Guarde a evidência junto da revisão.
2. Exporte GLB autocontido em `public/avatars/`. Confirme orientação frontal em +Z, unidade em metros, escala e rig comum. Inclua texturas no GLB.
3. Em `src/app/coach/avatar-assets.ts`, vincule o ID do exercício ao arquivo, ao nome exato do clipe e aos nós dos músculos. Cadastre um clipe de comparação somente após revisão independente.
4. Verifique enquadramento, reprodução, busca, zoom, todas as vistas e fallback sem WebGL. Inspecione contatos com chão, parede e equipamentos, amplitude ilustrada e deformações.

## Checklist de homologação

- [ ] Registrar profissional responsável, data, versão da build, escopo e parecer para prescrição, instruções, animações, recuperações e limites do detector.
- [ ] Usar gravações consentidas e anotadas por exercício. Medir falsos positivos, falsos negativos e comportamento sob enquadramento ruim. Distinguir contagem, cobertura e avaliação de técnica.
- [ ] Testar desktop Chromium, Firefox e Safari, Android e iOS. Registrar dispositivo, sistema, orientação, câmera, iluminação e permissão.
- [ ] Testar início manual, autorização negada, perda de enquadramento, pausa, alternância, fechamento da câmera, retorno do segundo plano e persistência.
- [ ] Instalar a PWA em dispositivos reais e testar sem rede, download parcial, atualização com treino aberto, quota e limpeza de dados.
- [ ] Verificar que os frames permanecem locais pelo painel de rede e que as mídias e vozes têm direitos de distribuição confirmados.
- [ ] Registrar resultados, pendências e o limite de suporte antes de aprovar a publicação.
