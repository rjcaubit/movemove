# MoveMove Coach como app Android

> Issue #28 (03/12/2026). Plano e passo a passo. Nada disto foi executado ainda.

## Resumo

O MoveMove Coach já é um PWA: `public/manifest.webmanifest` (`display: standalone`, ícones 192 e 512
"maskable"), service worker com cache offline (`src/main.ts`, `src/app/coach/offline-settings.ts`) e site em
HTTPS. Isso é quase todo o trabalho de virar app. O que falta é o empacotamento e a burocracia da loja.

Há dois caminhos, do mais simples ao mais completo. A recomendação é começar pelo primeiro e só ir ao segundo se
faltar algo nativo.

| | TWA (Trusted Web Activity) | Capacitor |
|---|---|---|
| O que é | APK que abre o site publicado dentro do Chrome, sem barra de endereço | `dist/` embutido no APK, rodando numa WebView |
| Esforço inicial | Uma tarde | Alguns dias (projeto Android, build, testes na WebView) |
| Atualização | Automática: cada deploy do site atualiza o app | Novo build e nova versão na loja a cada mudança |
| Offline | Pelo service worker (precisa abrir uma vez com rede) | Desde a instalação |
| Nativo | Só o que a web oferece | Plugins: tela acesa, vibração, notificações de lembrete, compartilhar |
| Depende de | Chrome (ou navegador compatível) instalado | Nada além do Android |
| Referência interna | — | Capikid App (`@capacitor/*` 8, pasta `android/`, `build-release.sh`) |

## Etapa 1: TWA

### Caminho rápido: PWABuilder (sem instalar nada)

O [PWABuilder](https://www.pwabuilder.com) (Microsoft, gratuito) lê o manifesto e o service worker a partir da
URL `https://move.mundocapi.com/app/`, aponta o que falta e gera o pacote Android: `.aab` para a loja, `.apk`
para teste, keystore e `assetlinks.json`. Baixar o zip, guardar o keystore e as senhas como descrito abaixo e
seguir em "Digital Asset Links". Serviços como Lovable e Vercel não empacotam app; Median.co (pago) envolve o
site numa WebView com plugins nativos, alternativa à etapa 2 sem manter projeto Android.

### Caminho local: Bubblewrap

Pré-requisitos: Node, e o Bubblewrap baixa JDK 17 e Android SDK na primeira execução (pergunta antes).

```bash
npm i -g @bubblewrap/cli
mkdir -p ~/Dev/movemove-android && cd ~/Dev/movemove-android   # fora do repositório
bubblewrap init --manifest https://move.mundocapi.com/manifest.webmanifest
```

O `init` pergunta nome, ícone, cor, `applicationId` (sugestão: `com.mundocapi.movemove`) e cria a chave de
assinatura (keystore). Depois:

```bash
bubblewrap build     # gera app-release-signed.apk, app-release-bundle.aab e assetlinks.json
bubblewrap install   # instala no celular ligado por USB com depuração ativa
```

### Digital Asset Links (obrigatório)

Sem isso o app abre com a barra de endereço do Chrome. O `build` gera um `assetlinks.json` com a impressão
digital SHA-256 da chave. Ele precisa ser servido em `https://move.mundocapi.com/.well-known/assetlinks.json`:

1. Copiar para `public/.well-known/assetlinks.json` neste repositório (o Vite copia `public/` inteiro para o
   `dist/`, pastas com ponto incluídas).
2. `npm run build && scripts/deploy.sh` (com o "vai" do usuário).
3. Conferir: `curl -s https://move.mundocapi.com/.well-known/assetlinks.json` deve devolver o JSON com
   `content-type: application/json`. Se o nginx devolver 404 ou outro tipo, ajustar o `nginx.conf` do container.

O arquivo contém só o `applicationId` e a impressão digital pública da chave; pode ficar no repositório público.

### O que fica fora do repositório

- O **keystore** e as senhas dele. Guardar em `~/Dev-arquivo-segredos/movemove-android/` (regra do workspace) e
  fazer backup: perder a chave impede atualizar o app na Play Store para sempre. `.gitignore` já ignora
  `*.keystore` e `*.jks`.
- O projeto gerado pelo Bubblewrap (`~/Dev/movemove-android`): é descartável, só o `twa-manifest.json` vale
  guardar junto do keystore para regenerar.

### Checagens no celular

- Treino com câmera: enquadramento, boneco verde, plim. O modelo roda em WASM/WebGL; em celular fraco a taxa de
  quadros cai. Anotar o aparelho e o resultado em `docs/coach/RELATORIO-LOCAL.md`.
- Som: os toques e a voz só saem depois do primeiro toque na tela, igual à web. Testar com o aparelho fora do
  modo silencioso.
- Voz: os MP3 pré-gerados tocam igual. A voz reserva do navegador depende do motor de TTS do Android.
- Orientação: retrato e paisagem (o layout palco × cards).
- Offline: abrir uma vez com rede, desligar a rede, abrir de novo.
- Dados: ficam no localStorage do Chrome do aparelho. Trocar de celular perde o histórico, como na web.
  Limpar os dados do Chrome também apaga o treino: avisar na loja e na tela de dados.

## Etapa 2: Capacitor (só se a TWA não bastar)

Motivos para ir: manter a tela acesa durante o treino, vibrar na repetição, lembrete diário por notificação,
funcionar sem Chrome. Roteiro, espelhando o Capikid App:

```bash
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap init "MoveMove Coach" com.mundocapi.movemove --web-dir dist
npx cap add android
npm run build && npx cap sync android
npx cap open android   # Android Studio
```

Pontos a tratar:

- Entradas do Vite: hoje `vite.config.ts` gera o site em `/` e o Coach em `app/index.html`; na WebView o
  `dist/` é servido da raiz, então o app deve abrir em `app/index.html` (ou o Coach vira a entrada única).
  Conferir os caminhos absolutos (`/icons/`, `/voice/`, `/fonts/`, modelo e WASM da pose).
- CSP: `default-src 'self'` precisa aceitar a origem da WebView (`https://localhost` no Capacitor).
- Permissão de câmera: declarar no `AndroidManifest.xml` e tratar o pedido de permissão na WebView
  (`onPermissionRequest`); o Capacitor tem plugin para isso.
- Service worker é dispensável (os arquivos já estão no APK); desligar para não duplicar cache.
- A pasta `android/` entra no repositório (sem o keystore); `build-release.sh` do Capikid serve de modelo.

## Etapa 3: Play Store

- Conta Google Play Console (taxa única).
- Ficha: nome, descrição curta e longa em pt-BR, ícone 512, imagem de destaque 1024×500, pelo menos duas
  capturas de tela de celular (reaproveitar as da landing).
- Política de privacidade publicada numa URL (sugestão: página na landing). Como não há backend nem conta, o
  texto é curto: dados só no aparelho, câmera processada localmente, nada enviado.
- Formulário de segurança de dados: "não coleta dados".
- Enviar o `.aab` (não o `.apk`), primeiro em teste interno, depois produção.
- Revisão da Google leva de horas a alguns dias.

## Fora do escopo por enquanto

- iOS: a TWA não existe no iPhone; o caminho é o PWA pelo Safari ("Adicionar à Tela de Início") ou Capacitor
  com conta Apple Developer (anual).
- Conta de usuário e sincronização entre aparelhos: depende de backend, que o projeto ainda não tem.
