# Changelog do MoveMove Coach

## Integração local

- Importado o handoff original em TypeScript, mantendo as rotas e jogos Phaser existentes.
- Configurado build e instalação dos arquivos do MediaPipe por scripts portáveis, com verificação do modelo. Os testes de navegador agora usam o preview da build.
- Corrigida a colisão de estilos no calendário e adicionados o atalho para o treino de hoje, busca sem acentos e filtro por objetivo.
- Adicionados dias consecutivos com foco superior/inferior alternado, IDs por ciclo, snapshots históricos e adaptação mediante evidência do movimento.
- Adicionados checkpoint do resumo e de sessões avulsas, reconciliação de armazenamento por revisão, validação de backup e exclusão dos novos registros do Coach.
- Corrigida a ativação do cache offline e separados os downloads opcionais de câmera, voz e jogos.
- Integrado o suporte a GLB, com reprodução, comparação e fallback. O cadastro anatômico aguarda malha, animações, licenças e homologação.

## Revisão das demonstrações

- O guia usa desenho 2D como padrão, com controle de reprodução, velocidade e posição.
- Chute frontal cruzado, joelho alto, marcha controlada e passada com braços ganham vista de perfil para mostrar o deslocamento à frente.

## Interface do Coach

- Nova navegação lateral no desktop e barra inferior no celular. A tela Hoje organiza próxima sessão e progresso, e a biblioteca ganha miniaturas das demonstrações revisadas.
- Calendário com sete colunas, rotinas em cartões e tela de exercício com guia e instruções agrupados.
- Foto original da capa em `public/coach/coach-hero.webp`, gerada com a ferramenta ImageGen integrada e convertida para WebP.

### Prompt da capa

> Photorealistic natural editorial fitness photograph for an independent Brazilian calisthenics training app. Very wide hero composition, landscape 3:2 crop safe for 2:1. One athletic adult Brazilian woman with dark hair tied back, in charcoal t-shirt and black training pants, seen three-quarter from behind, performing an ordinary strict pull-up on a sturdy outdoor bar. Subject and bar principally on the right half, elbow and hands anatomically correct. Left third is deep almost-black spruce negative space with a soft jungle-park bokeh, for dark overlay UI text. In the far background forest-green trees and a restrained warm afternoon highlight through foliage. Premium candid sports photography, cinematic high contrast, calm focused expression if visible, natural skin, subtly grainy, realistic. No logos, text, watermark, interface, framing graphics or additional people.
