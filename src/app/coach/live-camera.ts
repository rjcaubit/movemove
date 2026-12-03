import { getPoseRuntime } from '../../pose/runtime.ts';
import { CameraView, type FitMode } from '../ui/cameraView.ts';
import { DETECTORS,HOLD_DETECTORS } from '../../game/systems/exerciseRepDetectors.ts';
import { detectIssueFor } from '../../pose/bodyFraming.ts';
import { assessFrame } from './assessment.ts';
import { h } from '../ui/dom.ts';
import type { CoachExercise } from './catalog.ts';
/**
 * `live`: quão perto da posição/amplitude alvo o corpo está neste instante (0–1; 0 quando o quadro não serve).
 * `score`: acerto acumulado — repetições completas (amplitude ≥ 0,75) sobre contadas, ou tempo em posição sobre tempo avaliado.
 */
export interface LiveMetrics { reps:number; holdSeconds:number; confidence:number; coverage:number; amplitude?:number; live?:number; score?:number }
/** Eventos discretos (para o laboratório de detectores): repetição contada, sustentação observada ou mudança de estado. */
export type LiveEvent = { kind:'rep'; count:number; amplitude:number } | { kind:'hold'; seconds:number } | { kind:'status'; text:string } | { kind:'ready' };
/** Esqueleto: osso claro quando o enquadramento serve, âmbar quando precisa de ajuste. */
const SKELETON_OK='#f4eee7',SKELETON_WARN='#f3b542';
/** Diz o motivo da falha, para a pessoa saber o que fazer (liberar permissão, fechar outro app) em vez de só "indisponível". */
export function cameraFailure(err:unknown):string{
 const name=err instanceof DOMException?err.name:'';
 if(name==='NotAllowedError'||name==='SecurityError')return 'Permissão da câmera negada. Libere a câmera para este site no navegador ou continue manualmente.';
 if(name==='NotFoundError'||name==='OverconstrainedError')return 'Nenhuma câmera encontrada neste aparelho. Continue manualmente.';
 if(name==='NotReadableError'||name==='AbortError')return 'A câmera está em uso por outro aplicativo. Feche-o e ligue de novo, ou continue manualmente.';
 return 'Câmera indisponível. Você pode desligá-la e continuar manualmente.';
}
export function liveCamera(ex:CoachExercise,active:()=>boolean,update:(m:LiveMetrics)=>void,fit:FitMode='contain',onEvent?:(e:LiveEvent)=>void){
 const runtime=getPoseRuntime();const view=new CameraView('coach-camera');view.setFit(fit);view.setStyle({color:SKELETON_OK});const hint=h('p',{role:'status',class:'coach-live-hint'},'Preparando câmera…');const status=(text:string)=>{if(hint.textContent!==text){hint.textContent=text;onEvent?.({kind:'status',text});}};const el=h('div',{class:'coach-live'},view.el,hint);let disposed=false,unsub:()=>void=()=>{};let last=0,stableAt=0,count=0,good=0,holdMs=0,activeMs=0,n=0,confidence=0,coverage=0,amp=0,ampN=0;let lastGood=false;
 const rep=ex.tipo==='reps'?DETECTORS[ex.detector]?.():undefined,hold=ex.tipo==='tempo'?HOLD_DETECTORS[ex.detector]?.():undefined;const detector=rep??hold;
 const score=()=>rep?(count?{score:good/count}:{}):(activeMs?{score:Math.min(1,holdMs/activeMs)}:{});
 const emit=(live=0)=>update({reps:count,holdSeconds:Math.floor(holdMs/1000),confidence:n?confidence/n:0,coverage:n?coverage/n:0,...(ampN?{amplitude:amp/ampN}:{}),live,...score()});
 if(!detector){hint.textContent='Detector indisponível. Use o registro manual.';return{el,destroy:()=>view.destroy()};}
 const stop=()=>{if(disposed)return;disposed=true;unsub();view.destroy();runtime.stop();};
 unsub=runtime.onFrame(f=>{if(disposed)return;view.setFrame(f);const dt=last?Math.min(150,Math.max(0,f.timestamp-last)):0;last=f.timestamp;const issue=detectIssueFor(ex.camera==='lateral'?'floor':'standing',f,view.visibleRect());const a=assessFrame(f,detector.focusJoints);const usable=!issue&&a.usable;
  if(!usable){stableAt=0;if(lastGood)detector.reset();lastGood=false;status('Ajuste enquadramento e iluminação; avaliação indisponível.');view.setStyle({color:SKELETON_WARN});if(active()){n++;confidence+=a.confidence;coverage+=a.coverage;emit();}return;}
  if(!stableAt)stableAt=f.timestamp;if(f.timestamp-stableAt<700){status('Mantenha a posição para calibrar.');return;}lastGood=true;view.setStyle({color:SKELETON_OK});if(!active()){detector.reset();status('Enquadramento pronto. Inicie o cronômetro.');return;}
  n++;confidence+=a.confidence;coverage+=a.coverage;if(rep&&rep.process(f)){count++;if(rep.lastAmplitude>=.75)good++;amp+=rep.lastAmplitude;ampN++;onEvent?.({kind:'rep',count,amplitude:rep.lastAmplitude});status(rep.lastAmplitude>=.75?`Repetição ${count} detectada.`:'Movimento detectado; amplitude estimada menor. Ajuste apenas se confortável.');}
  if(hold){activeMs+=dt;if(hold.process(f)){const before=Math.floor(holdMs/1000);holdMs+=dt;amp+=hold.liveAmplitude;ampN++;const now=Math.floor(holdMs/1000);if(now!==before)onEvent?.({kind:'hold',seconds:now});status(`Sustentação observada: ${now} s`);}else status('Posição-alvo ainda não identificada.');}
  emit(detector.liveAmplitude);
 });
 void runtime.ensureStarted(undefined,{wide:true,portrait:window.innerHeight>window.innerWidth}).then(()=>{if(disposed)return;view.attach(runtime.video.srcObject as MediaStream|null);view.setMirrored(runtime.detector.activeCamera()?.front??true);status('Posicione o corpo inteiro na imagem.');onEvent?.({kind:'ready'});}).catch((err:unknown)=>{if(!disposed)status(cameraFailure(err));});
 return{el,destroy:stop};
}
