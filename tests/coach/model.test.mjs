import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG as LEGACY } from '../../src/app/services/catalog.ts';
import { CATALOG, cameraReady, getExercise } from '../../src/app/coach/catalog.ts';
import { DEFAULT_PROFILE, GOALS, LEVELS, PRESCRIPTION, generatePlan, eligible, duration, validPlan, validProfile, offsetDate, localDate, reschedule, advice, toWorkout, mainBlocksFor, patternOf, cycleWeek, prescribeSet } from '../../src/app/coach/model.ts';
import { loadCoach, saveCoach, finishCoach, exportCoach, importCoach } from '../../src/app/coach/store.ts';
import { setStorageAdapter } from '../../src/app/services/storage.ts';
import { dayKey } from '../../src/app/services/format.ts';
const start='2027-01-01';
const base={...DEFAULT_PROFILE,start};
test('31 legacy catalog exercises',()=>assert.equal(LEGACY.length,31));
test('deterministic plan and 30 contiguous local dates',()=>{const p=generatePlan(base);assert.deepEqual(p,generatePlan(base));assert.equal(p.days.length,30);assert.equal(p.days[29].date,'2027-01-30');assert.ok(validPlan(p));});
test('constraints across combinations',()=>{
 let n=0;
 for(const goal of Object.keys(GOALS))for(const level of Object.keys(LEVELS))for(const minutes of [5,10,15,20,30,60])for(const weekdays of [[1],[1,3,5],[0,1,2,3,4,5,6]])for(const equipment of [['nenhum'],['tapete'],['cadeira','tapete']])for(const lowImpact of [true,false]){
  const profile={...base,goal,level,minutes,weekdays,equipment,lowImpact};const plan=generatePlan(profile);const ids=new Set(eligible(profile).map(x=>x.id));assert.ok(validPlan(plan));
  for(const [i,d] of plan.days.entries()){if(!d.routine)continue;assert.ok(weekdays.includes(localDate(d.date).getDay()));assert.ok(duration(d.routine)<=minutes*60);assert.ok(d.routine.sets.every(s=>ids.has(s.exerciseId)));assert.ok(!plan.days[i-1]?.routine);}
  n++;
 }
 assert.equal(n,2592);
});
test('reject invalid dates, weekdays, durations, exclusions',()=>{assert.equal(validProfile({...base,start:'2027-02-30'}),false);assert.throws(()=>generatePlan({...base,weekdays:[]}));assert.throws(()=>generatePlan({...base,minutes:2}));assert.throws(()=>generatePlan({...base,excluded:CATALOG.map(e=>e.id)}));assert.equal(offsetDate('2027-01-31',1),'2027-02-01');});
test('camera adapter preserves blocks and rest',()=>{const r=generatePlan(base).days.find(d=>d.routine).routine;r.sets=r.sets.filter(s=>cameraReady(s.exerciseId));const w=toWorkout(r,base);assert.deepEqual(w.blocks.map(b=>b.exerciseId),r.sets.flatMap(s=>Array.from({length:s.series??1},()=>s.exerciseId)));assert.equal(w.restMs,r.rest*1000);assert.equal(w.blocks.reduce((a,b)=>a+b.durationMs,0)+(w.blocks.length-1)*w.restMs,duration(r)*1000);});
test('rescheduling only to eligible unoccupied days with recovery',()=>{const profile={...base,start:offsetDate(dayKey(Date.now()),1),weekdays:[0,1,2,3,4,5,6]};const p=generatePlan(profile);const d=p.days[0];assert.equal(reschedule(p,d.id,p.days[2].date),false);assert.equal(reschedule(p,d.id,p.days[29].date),false);assert.equal(reschedule(p,p.days[28].id,p.days[29].date),true);assert.ok(validPlan(p));});
test('storage, results, backup rejection, restore, no overwrite of completed results',()=>{const memory=new Map();setStorageAdapter({get:k=>memory.get(k)??null,set:(k,v)=>memory.set(k,v),remove:k=>memory.delete(k)});const p=generatePlan(base);const d=p.days.find(d=>d.routine);saveCoach({plan:p,routines:[d.routine]});const result={source:'manual',completed:d.routine.sets.length,total:d.routine.sets.length,reps:10,seconds:30,pain:false,at:1};finishCoach(p.id,d.id,result);assert.equal(loadCoach().plan.days.find(x=>x.id===d.id).status,'completed');finishCoach(p.id,d.id,{...result,reps:99});assert.equal(loadCoach().plan.days.find(x=>x.id===d.id).result.reps,10);const backup=exportCoach();assert.throws(()=>importCoach('{"version":1,"plan":{},"routines":[]}'));assert.equal(exportCoach(),backup);saveCoach({plan:null,routines:[]});importCoach(backup);assert.equal(exportCoach(),backup);});
test('pain prevents favorable recommendation',()=>assert.match(advice({pain:true}),/Interrompa/));

test('completed session survives retirement of an exercise from the catalog', () => {
    const plan = generatePlan(base);
    const day = plan.days.find(day => day.routine);
    const retired = 'retired-exercise';
    day.routine.sets[0].exerciseId = retired;
    assert.equal(validPlan(plan), false);
    day.status = 'completed';
    const total = day.routine.sets.length;
    day.result = { source:'manual', completed:total, total, reps:10, seconds:30, at:1 };
    day.exerciseNames = { [retired]:'Historical name' };
    assert.equal(validPlan(plan), true);
});

test('malformed optional backup fields do not overwrite the local data', () => {
    const before = exportCoach();
    const original = JSON.parse(before);
    assert.throws(() => importCoach(JSON.stringify({ ...original, favorites:[{ id:'agachamento' }] })));
    assert.throws(() => importCoach(JSON.stringify({ ...original, unexpected:true })));
    assert.equal(exportCoach(), before);
});

test('prescription follows the research ranges: patterns, rest, weekly ramp and block count',()=>{
  // 20 min, iniciante absoluto: 4 blocos principais, 2 séries nas semanas 1–2 e 3 a partir da 3ª, descanso 60 s.
  const plan=generatePlan(base);
  const sessions=plan.days.filter(d=>d.routine);
  const first=sessions[0].routine;
  const mainOf=r=>r.sets.filter(s=>!['rotacao-tronco','alongamento-lateral'].includes(s.exerciseId));
  assert.equal(first.rest,PRESCRIPTION.beginner.rest);
  assert.equal(mainOf(first).length,mainBlocksFor(20));
  const patterns=mainOf(first).map(s=>patternOf(getExercise(s.exerciseId)));
  for(const pattern of ['pernas','empurrar','core'])assert.ok(patterns.includes(pattern),pattern);
  assert.equal(new Set(mainOf(first).map(s=>s.exerciseId)).size,mainOf(first).length);
  assert.ok(mainOf(first).every(s=>s.series===2));
  const week3=sessions.find(d=>cycleWeek(plan.days.indexOf(d))===2).routine;
  assert.ok(mainOf(week3).every(s=>s.series===3));
  // Rampa: a última semana usa o topo da faixa, a primeira o piso; o bloco de pernas cresce.
  const legsAt=r=>mainOf(r).find(s=>patternOf(getExercise(s.exerciseId))==='pernas');
  const last=sessions.at(-1).routine;
  assert.ok(legsAt(first)&&legsAt(last));
  assert.equal(legsAt(first).reps,PRESCRIPTION.beginner.reps.pernas[0]);
  assert.equal(legsAt(last).reps,PRESCRIPTION.beginner.reps.pernas[1]);
  // Teto de segundos (issue #32): 8 × 2 s × 1,6 + 5 s → 35 s; isométrico usa a faixa de sustentação.
  assert.deepEqual(prescribeSet(getExercise('agachamento'),'beginner',0,2),{exerciseId:'agachamento',seconds:35,reps:8,series:2});
  assert.deepEqual(prescribeSet(getExercise('prancha'),'intermediate',3,3),{exerciseId:'prancha',seconds:45,series:3});
  assert.deepEqual(prescribeSet(getExercise('flexao'),'advanced',0,4),{exerciseId:'flexao',seconds:30,reps:8,series:4}); // avançado: fator 1,3
  // Descanso por nível (issue #32): 45 / 60 / 60 / 90 s.
  assert.deepEqual(['beginner','basic','intermediate','advanced'].map(l=>PRESCRIPTION[l].rest),[45,60,60,90]);
  // Treinos A e B alternam a escolha dentro do padrão, sem repetir exercício na sessão.
  const second=sessions[1].routine;
  assert.notDeepEqual(mainOf(first).map(s=>s.exerciseId),mainOf(second).map(s=>s.exerciseId));
  // Sessão curta corta séries antes do descanso; sessão longa mantém o descanso prescrito.
  const short=generatePlan({...base,level:'advanced',minutes:10}).days.find(d=>d.routine).routine;
  assert.ok(short.rest>=45&&duration(short)<=600);
  const long=generatePlan({...base,level:'advanced',minutes:45}).days.find(d=>d.routine).routine;
  assert.equal(long.rest,PRESCRIPTION.advanced.rest);
  assert.ok(mainOf(long).every(s=>s.series===4));
  assert.ok(mainOf(long).length>=5);
});

test('generated plan repeats series on main blocks and keeps the time budget',()=>{
  for(const level of ['beginner','basic','intermediate','advanced']){
    const expected=PRESCRIPTION[level].series;
    // Com 45 min as séries prescritas cabem inteiras; em sessões curtas o orçamento pode cortá-las.
    const plan=generatePlan({...base,level,minutes:45});
    const routine=plan.days.find(d=>d.routine).routine;
    const main=routine.sets.filter(s=>!['rotacao-tronco','alongamento-lateral'].includes(s.exerciseId));
    assert.ok(main.length>0);
    assert.ok(main.every(s=>s.series===expected),level);
    assert.ok(duration(routine)<=45*60);
    const single={...routine,sets:routine.sets.map(s=>({...s,series:undefined}))};
    assert.ok(duration(routine)>duration(single));
  }
  assert.equal(duration({id:'x',title:'x',rest:30,sets:[{exerciseId:'agachamento',seconds:20,series:3}]}),20*3+30*2);
});
