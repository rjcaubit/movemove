import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG as LEGACY } from '../../src/app/services/catalog.ts';
import { CATALOG, cameraReady } from '../../src/app/coach/catalog.ts';
import { DEFAULT_PROFILE, GOALS, LEVELS, generatePlan, eligible, duration, validPlan, validProfile, offsetDate, localDate, reschedule, advice, toWorkout } from '../../src/app/coach/model.ts';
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

test('generated plan repeats series on main blocks and keeps the time budget',()=>{
  for(const level of ['beginner','basic','intermediate','advanced']){
    const expected=level==='beginner'||level==='basic'?2:3;
    const plan=generatePlan({...base,level});
    const routine=plan.days.find(d=>d.routine).routine;
    const main=routine.sets.filter(s=>!['rotacao-tronco','alongamento-lateral'].includes(s.exerciseId));
    assert.ok(main.length>0);
    assert.ok(main.every(s=>s.series===expected),level);
    assert.ok(duration(routine)<=base.minutes*60);
    const single={...routine,sets:routine.sets.map(s=>({...s,series:undefined}))};
    assert.ok(duration(routine)>duration(single));
  }
  assert.equal(duration({id:'x',title:'x',rest:30,sets:[{exerciseId:'agachamento',seconds:20,series:3}]}),20*3+30*2);
});
