import { getPoseRuntime } from '../../pose/runtime.ts';
import { CameraView } from '../ui/cameraView.ts';
import { DETECTORS,HOLD_DETECTORS } from '../../game/systems/exerciseRepDetectors.ts';
import { detectIssueFor } from '../../pose/bodyFraming.ts';
import { assessFrame } from './assessment.ts';
import { h } from '../ui/dom.ts';
import type { CoachExercise } from './catalog.ts';
export interface LiveMetrics { reps:number; holdSeconds:number; confidence:number; coverage:number; amplitude?:number }
export function liveCamera(ex:CoachExercise,active:()=>boolean,update:(m:LiveMetrics)=>void){
 const runtime=getPoseRuntime();const view=new CameraView('coach-camera');view.setFit('contain');const hint=h('p',{role:'status'},'Preparando câmera…');const el=h('div',{class:'coach-stack'},view.el,hint);let disposed=false,unsub:()=>void=()=>{};let last=0,stableAt=0,count=0,holdMs=0,n=0,confidence=0,coverage=0,amp=0,ampN=0;let lastGood=false;
 const rep=ex.tipo==='reps'?DETECTORS[ex.detector]?.():undefined,hold=ex.tipo==='tempo'?HOLD_DETECTORS[ex.detector]?.():undefined;const detector=rep??hold;
 const emit=()=>update({reps:count,holdSeconds:Math.floor(holdMs/1000),confidence:n?confidence/n:0,coverage:n?coverage/n:0,...(ampN?{amplitude:amp/ampN}:{})});
 if(!detector){hint.textContent='Detector indisponível. Use o registro manual.';return{el,destroy:()=>view.destroy()};}
 const stop=()=>{if(disposed)return;disposed=true;unsub();view.destroy();runtime.stop();};
 unsub=runtime.onFrame(f=>{if(disposed)return;view.setFrame(f);const dt=last?Math.min(150,Math.max(0,f.timestamp-last)):0;last=f.timestamp;const issue=detectIssueFor(ex.camera==='lateral'?'floor':'standing',f,view.visibleRect());const a=assessFrame(f,detector.focusJoints);const usable=!issue&&a.usable;
  if(!usable){stableAt=0;if(lastGood)detector.reset();lastGood=false;hint.textContent='Ajuste enquadramento e iluminação; avaliação indisponível.';view.setStyle({color:'#f0b26b'});if(active()){n++;confidence+=a.confidence;coverage+=a.coverage;emit();}return;}
  if(!stableAt)stableAt=f.timestamp;if(f.timestamp-stableAt<700){hint.textContent='Mantenha a posição para calibrar.';return;}lastGood=true;view.setStyle({color:'#52ceaa'});if(!active()){detector.reset();hint.textContent='Enquadramento pronto. Inicie o cronômetro.';return;}
  n++;confidence+=a.confidence;coverage+=a.coverage;if(rep&&rep.process(f)){count++;amp+=rep.lastAmplitude;ampN++;hint.textContent=rep.lastAmplitude>=.75?`Repetição ${count} detectada.`:'Movimento detectado; amplitude estimada menor. Ajuste apenas se confortável.';}
  if(hold){if(hold.process(f)){holdMs+=dt;amp+=hold.liveAmplitude;ampN++;hint.textContent=`Sustentação observada: ${Math.floor(holdMs/1000)} s`;}else hint.textContent='Posição-alvo ainda não identificada.';}
  emit();
 });
 void runtime.ensureStarted(undefined,{wide:true,portrait:window.innerHeight>window.innerWidth}).then(()=>{if(disposed)return;view.attach(runtime.video.srcObject as MediaStream|null);view.setMirrored(runtime.detector.activeCamera()?.front??true);hint.textContent='Posicione o corpo inteiro na imagem.';}).catch(()=>{if(!disposed)hint.textContent='Câmera indisponível. Você pode desligá-la e continuar manualmente.';});
 return{el,destroy:stop};
}
