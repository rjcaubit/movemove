"""Gera o pacote de voz do modo personal (issue #33) com o Higgs Audio v3 (MLX, local).

Uso, com o ambiente do estúdio Higgs (videos-youtube/tools/higgs-estudio/.venv):

    node --experimental-strip-types scripts/personal-voice/linhas.mjs > /tmp/linhas.json
    .venv/bin/python scripts/personal-voice/gerar.py feminina /tmp/linhas.json
    .venv/bin/python scripts/personal-voice/gerar.py masculina /tmp/linhas.json

Incremental: só grava a frase que ainda não existe em public/voice/personal-<voz>/. A voz é fixada pelo
áudio de referência em scripts/personal-voice/vozes.json (take sintético do próprio modelo, sem pessoa real).
Cada frase vira MP3 mono 48 kb/s sem o silêncio das pontas; o index.json mapeia frase → arquivo, como o
pacote da Francisca (`voicePack.ts`). Requer ffmpeg no PATH.

Licença do modelo: pesquisa/não comercial com "Creator Use Grant"; crédito em docs/coach/VOZ-PERSONAL.md.
"""
import hashlib, json, subprocess, sys, tempfile, time
from pathlib import Path

import numpy as np

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
MODELO = "bosonai/higgs-audio-v3-tts-4b"
TRIM = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse"


def normaliza(t):
    return " ".join(t.split())


def arquivo_para(voz, texto):
    return hashlib.sha1(f"higgs3|{voz}|trim1|{texto}".encode()).hexdigest()[:12] + ".mp3"


def main():
    voz, linhas_json = sys.argv[1], Path(sys.argv[2])
    vozes = json.loads((AQUI / "vozes.json").read_text())
    perfil = vozes[voz]
    saida = RAIZ / "public" / "voice" / f"personal-{perfil['id']}"
    saida.mkdir(parents=True, exist_ok=True)
    linhas = sorted({normaliza(t) for t in json.loads(linhas_json.read_text())})
    indice = {t: arquivo_para(voz, t) for t in linhas}
    faltam = [(t, f) for t, f in indice.items() if not (saida / f).exists()]
    print(f"{voz}: {len(linhas)} frases, {len(faltam)} a gerar", flush=True)
    if faltam:
        import mlx.core as mx
        from mlx_audio.tts import load
        from mlx_audio.audio_io import write as audio_write
        t0 = time.time()
        modelo = load(MODELO)
        codigos = modelo.encode_reference_audio(str(AQUI / perfil["referencia"]))
        print(f"modelo e referência em {time.time() - t0:.0f} s", flush=True)
        tmp = Path(tempfile.mkdtemp(prefix="mm-personal-"))
        for n, (texto, f) in enumerate(faltam, 1):
            mx.random.seed(int(perfil.get("semente", 7)))
            partes, sr = [], 24000
            for r in modelo.generate(text=texto, temperature=float(perfil.get("temperatura", 0.7)), top_k=50, max_new_tokens=1024,
                                     ref_audio_codes=codigos, ref_text=perfil["texto"]):
                partes.append(np.array(r.audio, dtype=np.float32).reshape(-1))
                sr = r.sample_rate
            audio = np.concatenate(partes) if partes else np.zeros(1, dtype=np.float32)
            bruto = tmp / (f + ".wav")
            audio_write(str(bruto), audio, sr)
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(bruto), "-af", TRIM, "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k", str(saida / f)], check=True)
            bruto.unlink()
            if n % 10 == 0 or n == len(faltam):
                print(f"  {n}/{len(faltam)} · {time.time() - t0:.0f} s", flush=True)
    # Remove áudios de frases que não existem mais e grava o índice.
    manter = set(indice.values())
    for p in saida.glob("*.mp3"):
        if p.name not in manter:
            p.unlink()
    (saida / "index.json").write_text(json.dumps(indice, ensure_ascii=False, separators=(",", ":")))
    total = sum(p.stat().st_size for p in saida.iterdir())
    print(f"ok · {len(indice)} frases · {total // 1024} KB em {saida}", flush=True)


if __name__ == "__main__":
    main()
