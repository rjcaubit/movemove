# Voz do personal (issue #33)

> 04/12/2026. Fonte das frases: `src/app/coach/personal-lines.ts`. Player e preferência: `src/app/coach/personal.ts`.
> Gerador: `scripts/personal-voice/gerar.py`. Pacotes: `public/voice/personal-f/` e `public/voice/personal-m/`.

## O que a pessoa ouve

Configurações → Personal → Desligado / Voz feminina / Voz masculina (`mm2.coach.personal`). Ligado:

| Momento | Frase |
|---|---|
| Início de cada série | nome do exercício; na 1ª série, a posição certa do padrão (`PERSONAL_POSTURE`: pernas, empurrar, puxar, quadril, core, condicionamento, mobilidade); na última, "Última série." |
| Esperando o enquadramento | "Entre no quadro para começar." e, a cada 4 s, a dica curta do problema (`PERSONAL_FRAMING`) |
| Contagem | "Três. Dois. Um. Vai!" (os bipes continuam) |
| Repetição rasa (câmera) | a dica ao vivo do detector (`form-cues.ts`), no máximo a cada 4 s |
| Meta de reps batida (câmera) | "Meta atingida. Mandou bem!" |
| Isométrico | "Metade.", "Faltam dez segundos.", "Últimos cinco." conforme a duração |
| Fim de série / bloco | "Série feita. Descansa." / "Bloco concluído." e "Descanso." |
| Descanso acabando | "Prepare-se para a próxima." (5 s antes) |
| Pausa, refazer | "Pausado.", "De novo." |
| Fim | "Treino concluído. Mandou muito bem!" ou, com dor, "Treino encerrado. Cuide-se." |

As frases entram numa fila (`PersonalSpeaker`): cada uma espera a anterior; contagem, "Vai!" e fins de série
interrompem o que estiver tocando. Frase sem MP3 pronto (ainda baixando, offline na primeira vez) sai na voz
local do navegador, para nunca ficar em silêncio. Desligado, o treino fala como antes (`Voz local`, voz do navegador).

## Como as vozes foram feitas

Modelo **Higgs Audio v3 TTS 4B** (Boson AI, `bosonai/higgs-audio-v3-tts-4b`) rodando local em MLX, pelo mesmo
ambiente do estúdio em `videos-youtube/tools/higgs-estudio` (`.venv`, `mlx-audio`). O modelo local não tem vozes
prontas: cada semente sorteia um timbre. Procedimento:

1. Gerar a frase de apresentação com várias sementes e medir o tom (f0 mediano por autocorrelação): sementes 1, 2,
   3, 5, 13 deram 235–259 Hz (femininas); com a tag `<|prosody:pitch_low|>`, 6, 7, 9, 12, 17 deram 93–113 Hz
   (masculinas).
2. Fixar uma de cada como **referência de clone**: `scripts/personal-voice/ref/feminina.wav` (semente 1) e
   `ref/masculina.wav` (semente 7, pitch_low). São áudios sintéticos do próprio modelo, sem pessoa real. Os
   metadados (semente, temperatura, texto da referência) estão em `scripts/personal-voice/vozes.json`.
3. Gerar cada frase com `ref_audio_codes` da referência, semente fixa, temperatura 0,7; cortar o silêncio das
   pontas e salvar MP3 mono 48 kb/s. O `index.json` mapeia frase → arquivo (sha1 de `higgs3|<voz>|trim1|<frase>`),
   no mesmo formato do pacote da Francisca, por isso o `VoicePack` serve aos dois.

Custo: ~6 s por frase (RTF ≈ 3–4 num Mac M-series), 228 frases ≈ 25 min por voz. O gerador é incremental: só
grava o que falta e apaga o que saiu da lista.

```bash
node --experimental-strip-types scripts/personal-voice/linhas.mjs > /tmp/linhas.json
VENV=~/Dev/videos-youtube/tools/higgs-estudio/.venv
$VENV/bin/python scripts/personal-voice/gerar.py feminina /tmp/linhas.json
$VENV/bin/python scripts/personal-voice/gerar.py masculina /tmp/linhas.json
```

Para trocar uma voz: gerar takes novos no estúdio, copiar o wav escolhido para `ref/`, atualizar `vozes.json`
e apagar a pasta do pacote (o hash não inclui a referência).

## Licença e crédito

Higgs Audio v3 é liberado para pesquisa e uso não comercial, com "Creator Use Grant" para conteúdo publicado
desde que creditado. A tela de Configurações diz "Vozes sintéticas geradas com Higgs Audio (Boson AI)". Se o
MoveMove passar a ser comercial, trocar o pacote por uma voz com licença comercial (edge-tts, como a Francisca,
ou uma API paga) regenerando com o mesmo gerador: as frases e o índice não mudam.

## Offline

Os pacotes não entram no cache essencial (`coach-offline.mjs` ignora `/voice/`); o `VoicePack` baixa cada frase
na primeira vez e guarda em memória na sessão. Incluir os pacotes nos "Recursos offline" é o próximo passo se a
voz for usada sem rede.
