/** Nome amigável pra câmera a partir do label do sistema (usado nos jogos e no Coach). */
export function cameraName(label: string, i: number): { name: string; hint: string } {
  const l = label.toLowerCase();
  const back = /back|rear|traseira|environment|facing back/.test(l);
  const front = /front|frontal|user|facing front|facetime/.test(l);
  const ultra = /ultra|0[.,]5|grande[- ]angular/.test(l);
  const tele = /tele/.test(l);
  let name = back ? 'Traseira' : front ? 'Frontal' : `Câmera ${i + 1}`;
  if (ultra) name += ' ultra-angular';
  else if (tele) name += ' zoom';
  const hint = ultra ? 'Mais aberta: cabe o corpo inteiro mais perto' : back ? 'Você não se vê na tela; siga a voz' : '';
  return { name, hint };
}
