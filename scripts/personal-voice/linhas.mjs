// Exporta as frases do modo personal em JSON para o gerador (issue #33):
//   node --experimental-strip-types scripts/personal-voice/linhas.mjs > /tmp/linhas.json
import { allPersonalLines } from '../../src/app/coach/personal-lines.ts';
process.stdout.write(JSON.stringify(allPersonalLines(), null, 0));
