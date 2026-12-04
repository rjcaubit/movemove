import { getPoseRuntime } from '../../pose/runtime.ts';
import { PoseDetector } from '../../pose/poseDetector.ts';
import { CameraView, type FitMode } from '../ui/cameraView.ts';
import { DETECTORS,HOLD_DETECTORS } from '../../game/systems/exerciseRepDetectors.ts';
import { detectIssueFor, type FramingIssue } from '../../pose/bodyFraming.ts';
import { assessFrame } from './assessment.ts';
import { formCue } from './form-cues.ts';
import { gestureBeep, repBeep, shallowBeep } from './beeps.ts';
import { HandDwell, placeTarget, type DwellTarget } from './hand-dwell.ts';
import { angleBadges } from './joint-angles.ts';
import { loadPrefs, savePrefs } from '../services/prefs.ts';
import { estimateEnabled } from './camera-prefs.ts';
import { cameraName } from '../services/cameraName.ts';
import { h } from '../ui/dom.ts';
import { COACH_ANIMATIONS, type CoachExercise } from './catalog.ts';
import { FIG } from '../../shared/figurePoses.ts';
import { KP, type PoseFrame } from '../../pose/types.ts';
/**
 * `live`: quão perto da posição/amplitude alvo o corpo está neste instante (0–1; 0 quando o quadro não serve).
 * `score`: acerto acumulado — repetições completas (amplitude ≥ 0,75) sobre contadas, ou tempo em posição sobre tempo avaliado.
 */
export interface LiveMetrics { reps:number; holdSeconds:number; confidence:number; coverage:number; amplitude?:number; live?:number; score?:number }
/** Eventos discretos (para o laboratório de detectores): repetição contada, sustentação observada ou mudança de estado. */
export type LiveEvent = { kind:'rep'; count:number; amplitude:number } | { kind:'hold'; seconds:number } | { kind:'status'; text:string } | { kind:'ready' }
 /** Câmera não abriu (permissão, aparelho ocupado): quem espera o enquadramento pode seguir sem ela. */
 | { kind:'failed' }
 /** Corpo enquadrado e calibrado (esqueleto verde) / enquadramento perdido (issue #31). */
 | { kind:'framed' } | { kind:'unframed' }
 /** Para a voz do modo personal (issue #33): problema de enquadramento (no máximo a cada 4 s) e repetição rasa com a dica do detector. */
 | { kind:'issue'; issue:FramingIssue } | { kind:'shallow'; cue:string };
export interface LiveCameraHandle { el:HTMLElement; destroy:()=>void; /** Quantas câmeras o aparelho tem (0 se não der para listar). */ cameraCount:()=>Promise<number>; /** Troca para a câmera seguinte e guarda a escolha; devolve o nome dela, ou null se só há uma. */ nextCamera:()=>Promise<string|null>; /** Silhueta-guia sobre o vídeo enquanto o treino espera o enquadramento (issue #35), com o aviso desenhado no quadro. */ setGuide:(on:boolean,label?:string)=>void; /** Sobreposição do laboratório (issue #41): boneco de referência alinhado ao corpo, articulações do detector destacadas, quadro congelado. */ setOverlay:(o:Partial<LabOverlay>)=>void }
export interface LabOverlay { ghost:boolean; focus:boolean; frozen:boolean }
/** Controle por gesto (issues #29 e #31): um alvo no vídeo; `label` diz o que a mão parada nele fará agora (null esconde o alvo); `toggle` executa. */
export interface GestureControl { target:DwellTarget; label:()=>string|null; toggle:()=>void }
/** Esqueleto (issue #24): branco enquanto procura ou calibra, verde quando o corpo está enquadrado e a avaliação roda; verde-limão quando estima com o corpo parcial (issue #27). */
const SKELETON_SEARCH='#f4eee7',SKELETON_READY='#5fe08f',SKELETON_PARTIAL='#c9e265';
/** O que fazer para o enquadramento servir, por problema detectado (a imagem é espelhada, então "centralize" em vez de esquerda/direita). */
const FRAMING_HINT:Record<NonNullable<FramingIssue>,string>={noBody:'Posicione o corpo inteiro na imagem.',tooFar:'Chegue mais perto da câmera.',tooClose:'Afaste-se um pouco da câmera.',headCut:'A cabeça saiu da imagem: abaixe a câmera ou afaste-se.',hipCut:'O quadril saiu da imagem: afaste-se ou incline a câmera.',feetCut:'Os pés saíram da imagem: afaste-se ou incline a câmera para baixo.',offLeft:'Centralize o corpo na imagem.',offRight:'Centralize o corpo na imagem.'};
export const framingHint=(issue:FramingIssue):string=>issue?FRAMING_HINT[issue]:'Articulações do movimento pouco visíveis: melhore a luz ou o ângulo.';
/** Diz o motivo da falha, para a pessoa saber o que fazer (liberar permissão, fechar outro app) em vez de só "indisponível". */
export function cameraFailure(err:unknown):string{
 const name=err instanceof DOMException?err.name:'';
 if(name==='NotAllowedError'||name==='SecurityError')return 'Permissão da câmera negada. Libere a câmera para este site no navegador ou continue manualmente.';
 if(name==='NotFoundError'||name==='OverconstrainedError')return 'Nenhuma câmera encontrada neste aparelho. Continue manualmente.';
 if(name==='NotReadableError'||name==='AbortError')return 'A câmera está em uso por outro aplicativo. Feche-o e ligue de novo, ou continue manualmente.';
 return 'Câmera indisponível. Você pode desligá-la e continuar manualmente.';
}
/** Abertura máxima (4:3, zoom mínimo) na orientação atual da tela, na câmera escolhida nas preferências ou na frontal. */
const portraitNow=()=>window.innerHeight>window.innerWidth;
const camOpts=(deviceId?:string)=>({wide:true,portrait:portraitNow(),deviceId:deviceId||undefined});
const cameraCount=()=>PoseDetector.listCameras().then(list=>list.length).catch(()=>0);
export function liveCamera(ex:CoachExercise,active:()=>boolean,update:(m:LiveMetrics)=>void,fit:FitMode='contain',onEvent?:(e:LiveEvent)=>void,controls:GestureControl[]=[]):LiveCameraHandle{
 const runtime=getPoseRuntime();const view=new CameraView('coach-camera');view.setFit(fit);view.setStyle({color:SKELETON_SEARCH});const hint=h('p',{role:'status',class:'coach-live-hint'},'Preparando câmera…');const status=(text:string)=>{if(hint.textContent!==text){hint.textContent=text;onEvent?.({kind:'status',text});}};const el=h('div',{class:'coach-live'},view.el,hint);let disposed=false,unsub:()=>void=()=>{};let last=0,stableAt=0,count=0,good=0,holdMs=0,activeMs=0,n=0,confidence=0,coverage=0,amp=0,ampN=0;let lastGood=false;
 const rep=ex.tipo==='reps'?DETECTORS[ex.detector]?.():undefined,hold=ex.tipo==='tempo'?HOLD_DETECTORS[ex.detector]?.():undefined;const detector=rep??hold;
 const score=()=>rep?(count?{score:good/count}:{}):(activeMs?{score:Math.min(1,holdMs/activeMs)}:{});
 const emit=(live=0)=>update({reps:count,holdSeconds:Math.floor(holdMs/1000),confidence:n?confidence/n:0,coverage:n?coverage/n:0,...(ampN?{amplitude:amp/ampN}:{}),live,...score()});
 if(!detector){hint.textContent='Detector indisponível. Use o registro manual.';return{el,destroy:()=>view.destroy(),cameraCount:async()=>0,nextCamera:async()=>null,setGuide:()=>{},setOverlay:()=>{}};}
 /** Sobreposição do laboratório (issue #41): o boneco de referência (keyframes do exercício) é escalado pela altura em pé da pessoa e ancorado nos pés e no quadril, com âncora suavizada para não tremer; só aparece com nariz, quadril e tornozelos visíveis (movimentos em pé). */
 let overlay:LabOverlay={ghost:false,focus:false,frozen:false};const anim=ex.poseKeyframes?COACH_ANIMATIONS[ex.poseKeyframes]:undefined;let figBox:{cx:number;top:number}|null=null;let anchor:{x:number;feet:number;height:number}|null=null;let ghostStart=0;
 const figureBox=()=>{if(figBox||!anim)return figBox;let x0=Infinity,x1=-Infinity,top=Infinity;for(let t=0;t<5000;t+=125){const sk=anim(t);top=Math.min(top,sk.head.y-14);x0=Math.min(x0,sk.head.x-14);x1=Math.max(x1,sk.head.x+14);for(const l of[...sk.near,...sk.far])for(const p of l){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);}}figBox={cx:(x0+x1)/2,top};return figBox;};
 const vis=(f:PoseFrame,i:number)=>{const k=f.keypoints[i];return k&&(k.visibility??1)>=.5?k:null;};
 const ghostFrame=(f:PoseFrame)=>{if(!overlay.ghost||!anim){view.setGhost(null);return;}const box=figureBox()!;const nose=vis(f,KP.NOSE),la=vis(f,KP.LEFT_ANKLE),ra=vis(f,KP.RIGHT_ANKLE),lh=vis(f,KP.LEFT_HIP),rh=vis(f,KP.RIGHT_HIP);
  if(nose&&la&&ra&&lh&&rh){const feet=(la.y+ra.y)/2,x=(lh.x+rh.x)/2,height=feet-nose.y+.04;if(!anchor){anchor={x,feet,height};ghostStart=f.timestamp;}else{anchor.x+=(x-anchor.x)*.05;anchor.feet+=(feet-anchor.feet)*.05;anchor.height=Math.max(anchor.height*.995,height);}}
  if(!anchor){view.setGhost(null);return;}const sk=anim(f.timestamp-ghostStart);const sc=anchor.height/(FIG.GROUND-box.top),ar=view.aspect();const M=(p:{x:number;y:number})=>({x:anchor!.x+(p.x-box.cx)*sc/ar,y:anchor!.feet-(FIG.GROUND-p.y)*sc});
  view.setGhost({head:M(sk.head),r:14*sc,near:sk.near.map(l=>l.map(M)),far:sk.far.map(l=>l.map(M))});};
 /** Articulações lidas em destaque e ângulo em etiqueta (issues #41 e #42): verde dentro da faixa, laranja fora. */
 const focusStyle=(color:string,f:PoseFrame)=>view.setStyle(overlay.focus?{color,highlight:{joints:detector!.focusJoints,color:detector!.liveAmplitude>=.75?SKELETON_READY:'#ff6a3d'},badges:angleBadges(f,detector!.focusJoints,view.aspect())}:{color});
 /** Rotação do aparelho (issue #30): a câmera reabre na orientação nova; um só pedido por vez, compartilhado com "Trocar câmera". */
 const orientation=typeof matchMedia==='function'?matchMedia('(orientation: portrait)'):null;let portraitOpen=portraitNow(),orientTimer:number|undefined,switching=false;
 const onOrientation=()=>{if(orientTimer!==undefined)window.clearTimeout(orientTimer);orientTimer=window.setTimeout(()=>{orientTimer=undefined;if(disposed||switching||!runtime.isRunning||portraitNow()===portraitOpen)return;void reopen(runtime.detector.activeCamera()?.deviceId||loadPrefs().cameraId,'Ajustando a câmera à orientação…');},400);};
 orientation?.addEventListener('change',onOrientation);
 const stop=()=>{if(disposed)return;disposed=true;unsub();orientation?.removeEventListener('change',onOrientation);if(orientTimer!==undefined)window.clearTimeout(orientTimer);if(hotspotTimer!==undefined)window.clearInterval(hotspotTimer);view.destroy();runtime.stop();};
 const attach=()=>{view.attach(runtime.video.srcObject as MediaStream|null);view.setMirrored(runtime.detector.activeCamera()?.front??true);};
 /** Reabre a câmera `deviceId` na orientação atual, religa o vídeo e zera a calibração. */
 async function reopen(deviceId:string,message:string):Promise<boolean>{
  switching=true;status(message);
  try{await runtime.switchCamera(camOpts(deviceId));if(disposed)return false;portraitOpen=portraitNow();attach();stableAt=0;unframe();detector!.reset();anchor=null;for(const g of gestures)g.dwell.reset();return true;}
  catch(err){if(!disposed)status(cameraFailure(err));return false;}
  finally{switching=false;}
 }
 /** Estimativa de movimento (issue #27): com a opção ligada, basta as articulações do movimento estarem visíveis; o enquadramento de corpo inteiro vira só um aviso. */
 const estimate=estimateEnabled();
 /** Gesto de pausa (issue #29): roda antes das checagens de enquadramento, porque a pessoa pausada pode estar fora da posição. */
 const gestures=controls.map(control=>({control,dwell:new HandDwell(),progress:0}));let issueAt=-Infinity;
 /** Os alvos aparecem mesmo sem corpo no quadro (sem corpo não chegam quadros de pose), e o rótulo acompanha o botão. */
 const syncHotspots=()=>{view.setHotspots(gestures.flatMap(g=>{const label=g.control.label();if(!label){g.dwell.reset();g.progress=0;return[];}return[{...placeTarget(g.control.target,view.aspect()),progress:g.progress,label}];}));};
 const hotspotTimer=gestures.length?window.setInterval(()=>{if(!disposed)syncHotspots();},250):undefined;
 const gesture=(f:PoseFrame)=>{if(!gestures.length)return;let fired:GestureControl|null=null;for(const g of gestures){if(!g.control.label())continue;const d=g.dwell.update(f,view.isMirrored,view.aspect(),f.timestamp);g.progress=d.progress;if(d.fired&&!fired){fired=g.control;g.progress=0;}}syncHotspots();if(fired){gestureBeep();fired.toggle();}};
 /** Enquadramento (issue #31): avisa quem espera o boneco verde para começar, e quando ele se perde. */
 const frame=()=>{if(!lastGood){lastGood=true;onEvent?.({kind:'framed'});}};
 const unframe=()=>{if(lastGood){lastGood=false;onEvent?.({kind:'unframed'});}};
 unsub=runtime.onFrame(f=>{if(disposed||overlay.frozen)return;view.setFrame(f);ghostFrame(f);gesture(f);const dt=last?Math.min(150,Math.max(0,f.timestamp-last)):0;last=f.timestamp;const issue=detectIssueFor(ex.camera==='lateral'?'floor':'standing',f,view.visibleRect());const a=assessFrame(f,detector.focusJoints);const partial=estimate&&!!issue&&a.usable;const usable=partial||(!issue&&a.usable);
  if(!usable){stableAt=0;if(lastGood)detector.reset();unframe();status(estimate&&issue?`${framingHint(issue)} Estimativa precisa ver as articulações do movimento.`:framingHint(issue));view.setStyle({color:SKELETON_SEARCH});if(f.timestamp-issueAt>=4000){issueAt=f.timestamp;onEvent?.({kind:'issue',issue});}if(active()){n++;confidence+=a.confidence;coverage+=a.coverage;emit();}return;}
  if(!stableAt)stableAt=f.timestamp;if(f.timestamp-stableAt<700){status('Mantenha a posição para calibrar.');view.setStyle({color:SKELETON_SEARCH});return;}frame();view.setStyle({color:partial?SKELETON_PARTIAL:SKELETON_READY});if(!active()){detector.reset();status(partial?'Estimando com o corpo parcial. Inicie o cronômetro.':'Enquadramento pronto. Inicie o cronômetro.');return;}
  n++;confidence+=a.confidence;coverage+=a.coverage;if(rep&&rep.process(f)){count++;const full=rep.lastAmplitude>=.75;if(full){good++;repBeep();}else{shallowBeep();onEvent?.({kind:'shallow',cue:formCue(ex.detector).live});}amp+=rep.lastAmplitude;ampN++;onEvent?.({kind:'rep',count,amplitude:rep.lastAmplitude});status(full?`Repetição ${count} detectada.`:`Repetição ${count} contada, mais rasa. ${formCue(ex.detector).live} Só se for confortável.`);}
  if(hold){activeMs+=dt;if(hold.process(f)){const before=Math.floor(holdMs/1000);holdMs+=dt;amp+=hold.liveAmplitude;ampN++;const now=Math.floor(holdMs/1000);if(now!==before)onEvent?.({kind:'hold',seconds:now});status(`Sustentação observada: ${now} s`);}else status(`Posição-alvo ainda não identificada. ${formCue(ex.detector).live}`);}
  emit(detector.liveAmplitude);focusStyle(partial?SKELETON_PARTIAL:SKELETON_READY,f);
 });
 void runtime.ensureStarted(undefined,camOpts(loadPrefs().cameraId)).then(()=>{if(disposed)return;attach();status('Posicione o corpo inteiro na imagem.');onEvent?.({kind:'ready'});}).catch((err:unknown)=>{if(disposed)return;status(cameraFailure(err));onEvent?.({kind:'failed'});});
 /** Troca de câmera (issue #25): a seguinte da lista do aparelho; a escolha vale também para os jogos. */
 async function nextCamera():Promise<string|null>{
  const cams=await PoseDetector.listCameras().catch(()=>[] as MediaDeviceInfo[]);if(disposed||cams.length<2)return null;
  if(switching)return null;const activeId=runtime.detector.activeCamera()?.deviceId??'';const i=(Math.max(0,cams.findIndex(c=>c.deviceId===activeId))+1)%cams.length;const pick=cams[i];const {name,hint:tip}=cameraName(pick.label,i);
  if(!await reopen(pick.deviceId,`Trocando para ${name}…`))return null;
  savePrefs({cameraId:pick.deviceId});status(tip?`${name}: ${tip.toLocaleLowerCase('pt-BR')}.`:`${name} ligada.`);return name;
 }
 return{el,destroy:stop,cameraCount,nextCamera,setGuide:(on,label)=>view.setGuide(on,label),setOverlay:o=>{overlay={...overlay,...o};if(!overlay.ghost){view.setGhost(null);anchor=null;}}};
}
