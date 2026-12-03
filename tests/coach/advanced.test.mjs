import test from 'node:test';import assert from 'node:assert/strict';
import { CATALOG,COACH_ANIMATIONS,getExercise,isReferenceExercise,cameraReady,CAMERA_SUPPORT } from '../../src/app/coach/catalog.ts';
import { FIG, GUIDE_PROPS, LIBRARY_GUIDE_ANIMATIONS } from '../../src/shared/figurePoses.ts';
import { DEFAULT_PROFILE,generatePlan,duration,validPlan,eligible,toWorkout,isLowImpact } from '../../src/app/coach/model.ts';
import { proposeAdaptation } from '../../src/app/coach/adaptive.ts';
import { assessFrame } from '../../src/app/coach/assessment.ts';
import { activatePlan,loadCoach,saveCoach,finishCoach,applyProposals,updateCoachFeedback,exportCoach,importCoach } from '../../src/app/coach/store.ts';
import { setStorageAdapter } from '../../src/app/services/storage.ts';
import { availablePresets,relations,progression } from '../../src/app/coach/school.ts';
const profile={...DEFAULT_PROFILE,start:'2027-01-01',weekdays:[1,3,5],equipment:['tapete','parede','barra']};
function result(day,effort='easy',pain=false){return {source:'manual',completed:day.routine.sets.length,total:day.routine.sets.length,reps:10,seconds:30,effort,pain,at:Date.now()};}
function memory(){const m=new Map();setStorageAdapter({get:k=>m.get(k)??null,set:(k,v)=>m.set(k,v),remove:k=>m.delete(k)});}
test('catalog uses unique IDs and registered demos have valid coordinates', () => {
    assert.equal(new Set(CATALOG.map(exercise => exercise.id)).size, CATALOG.length);
    const animated = CATALOG.filter(exercise => exercise.poseKeyframes);
    assert.ok(animated.length >= 40);
    for (const exercise of animated) {
        const animate = COACH_ANIMATIONS[exercise.poseKeyframes];
        assert.equal(typeof animate, 'function');
        for (let t = 0; t < 4000; t += 200) {
            const pose = animate(t);
            assert.ok(pose.near.length > 2, exercise.id);
            for (const point of [pose.head, ...pose.near.flat(), ...pose.far.flat(), ...pose.joints, ...(pose.props ?? []).flat()]) {
                assert.ok([point.x, point.y].every(Number.isFinite), exercise.id);
            }
        }
    }
});

test('new library exercises have a category, stay out of plans and only get a camera through the support map', () => {
    const referenceExercises = CATALOG.filter(exercise => isReferenceExercise(exercise.id));
    assert.equal(referenceExercises.filter(exercise => exercise.nivel === 'intermediario').length, 56);
    assert.equal(referenceExercises.filter(exercise => ['avancado', 'especialista'].includes(exercise.nivel)).length, 60);
    for (const exercise of referenceExercises) {
        assert.equal(getExercise(exercise.id), exercise);
        assert.ok(exercise.instrucao && exercise.categorias.length > 0, exercise.id);
        assert.ok(exercise.practiceOnly, exercise.id);
        assert.equal(cameraReady(exercise.id), exercise.id in CAMERA_SUPPORT, exercise.id);
    }
    assert.ok(referenceExercises.filter(exercise => cameraReady(exercise.id)).length >= 60);
    assert.equal(isLowImpact('afundo-com-salto'), false);
    assert.equal(isLowImpact('afundo-reverso'), true);
});

test('every added library exercise has its own working demonstration', () => {
    const exercises = CATALOG.filter(exercise => isReferenceExercise(exercise.id));
    const tracks = new Set();
    for (const exercise of exercises) {
        assert.equal(exercise.poseKeyframes, exercise.id);
        const animate = COACH_ANIMATIONS[exercise.poseKeyframes];
        assert.equal(typeof animate, 'function', exercise.id);
        const poses = [0, 223, 643, 1137, 1849, 2713, 3959].map(time => animate(time));
        const visiblePose = pose => JSON.stringify([pose.head, pose.near, pose.far]);
        assert.ok(poses.slice(1).some(pose => visiblePose(pose) !== visiblePose(poses[0])), exercise.id);
        const track = JSON.stringify(poses);
        assert.ok(!tracks.has(track), exercise.id);
        tracks.add(track);
        if (!['nenhum', 'tapete'].includes(exercise.equipamento)) {
            assert.ok(poses.every(pose => pose.props?.length || GUIDE_PROPS[exercise.poseKeyframes]?.length), exercise.id);
        }
    }
    assert.equal(tracks.size, 116);
});

test('ten intermediate demos change pose and connect to the catalog', () => {
    const batch = {
        'supino-halteres': 1500, 'terra-romeno': 1700, 'elevacao-frontal': 1400, 'agachamento-frontal-halteres': 1600,
        'agachamento-parcial': 1100, 'prancha-alta': 1250, 'hollow-hold': 1250, 'ponte-gluteo-parcial': 1250,
        'cachorro-olhando-para-baixo': 1600, 'coice-gluteo': 1050,
    };
    for (const [id, time] of Object.entries(batch)) {
        const exercise = getExercise(id);
        assert.equal(exercise.nivel, 'intermediario');
        assert.equal(exercise.poseKeyframes, id);
        assert.equal(COACH_ANIMATIONS[id], LIBRARY_GUIDE_ANIMATIONS[id]);
        const animate = COACH_ANIMATIONS[id];
        assert.notDeepEqual(animate(0), animate(time), id);
    }
});

test('loaded and floor demos preserve bench, wrist and foot support', () => {
    const press = COACH_ANIMATIONS['supino-halteres'];
    assert.ok(GUIDE_PROPS['supino-halteres'].length > 0);
    assert.ok(press(0).near[1][2].y < press(1500).near[1][2].y);
    for (const time of [0, 750, 1500]) {
        const pose = press(time);
        const grip = pose.near[1][2];
        assert.deepEqual(pose.props[0], [{ x: grip.x - 11, y: grip.y }, { x: grip.x + 11, y: grip.y }]);
        assert.equal(pose.near[2].at(-1).y, FIG.GROUND);
    }
    for (const id of ['agachamento-frontal-halteres', 'agachamento-parcial', 'terra-romeno', 'ponte-gluteo-parcial']) {
        const animate = COACH_ANIMATIONS[id];
        const start = animate(0).near[2].at(-1);
        const finish = animate(1100).near[2].at(-1);
        assert.equal(start.y, FIG.GROUND, id);
        assert.equal(finish.y, FIG.GROUND, id);
        assert.ok(Math.abs(start.x - finish.x) < 0.05, id);
    }
    const plank = COACH_ANIMATIONS['prancha-alta'](1500);
    assert.ok(Math.abs(plank.near[1][0].x - plank.near[1][2].x) < 1);
    assert.ok(Math.abs(plank.near[1][2].y - FIG.GROUND) < 2);
    const [hip, knee, ankle] = plank.near[2];
    assert.equal(knee.y, (hip.y + ankle.y) / 2);
    const bridge = COACH_ANIMATIONS['ponte-gluteo-parcial'](1250);
    assert.ok(bridge.near[1].every(point => point.y <= FIG.GROUND));
    assert.equal(bridge.head.y + FIG.HEAD_R, FIG.GROUND);
});
test('manual-only catalog and equipment filters',()=>{assert.equal(cameraReady('barra-fixa'),true);assert.equal(cameraReady('postura-arvore'),false);assert.equal(cameraReady('agachamento'),true);assert.ok(eligible(profile).some(e=>e.id==='flexao-parede'));assert.ok(!eligible({...profile,equipment:[]}).some(e=>e.id==='flexao-parede'));assert.ok(!eligible(profile).some(e=>e.id==='barra-fixa'));assert.throws(()=>toWorkout({id:'x',title:'x',rest:30,sets:[{exerciseId:'postura-arvore',seconds:20}]},profile));});
test('school relations and presets refer to existing exercises',()=>{for(const p of availablePresets())for(const s of p.sets)assert.ok(getExercise(s.exerciseId));assert.ok(relations('barra-fixa').some(x=>x.exercises.some(e=>e.id==='barra-escapular')));});
test('poor visibility and coordinates outside frame are inconclusive',()=>{const keypoints=Array.from({length:33},()=>({x:.5,y:.5,visibility:.9}));const f={keypoints,confidence:.9,timestamp:0};assert.equal(assessFrame(f,[11,12,13,14]).usable,true);keypoints[11].visibility=.1;keypoints[12].x=2;assert.equal(assessFrame(f,[11,12,13,14]).usable,false);assert.equal(assessFrame(f,[]).coverage,0);});
test('adaptive proposals never edit past, require evidence and fit duration',()=>{const p=generatePlan(profile);const [a,b]=p.days.filter(d=>d.routine);a.result=result(a);a.status='completed';assert.deepEqual(proposeAdaptation(p,a),[]);b.result=result(b);b.status='completed';assert.deepEqual(proposeAdaptation(p,b),[]);for(const day of [a,b])day.result.blocks=day.routine.sets.map(set=>({exerciseId:set.exerciseId,reps:100,seconds:0,completed:true}));const snapshot=JSON.stringify(a);const proposals=proposeAdaptation(p,b);assert.ok(proposals.length>0);assert.ok(proposals.every(x=>p.days.find(d=>d.id===x.dayId).date>b.date&&duration(x.routine)<=profile.minutes*60));assert.equal(JSON.stringify(a),snapshot);for(const proposal of proposals){const original=p.days.find(day=>day.id===proposal.dayId).routine;assert.equal(duration(original),duration(proposal.routine));assert.equal(proposal.routine.sets.filter((set,index)=>set.reps!==original.sets[index].reps).length,1);}b.result.pain=true;assert.deepEqual(proposeAdaptation(p,b),[]);});
test('archives and approved proposals survive backup',()=>{memory();const p=generatePlan(profile);activatePlan(p);const [a,b]=loadCoach().plan.days.filter(d=>d.routine);finishCoach(p.id,a.id,result(a,'hard'));assert.ok(loadCoach().proposals.length);const before=JSON.stringify(loadCoach().plan.days.find(d=>d.id===a.id));assert.ok(applyProposals());assert.equal(JSON.stringify(loadCoach().plan.days.find(d=>d.id===a.id)),before);assert.equal(loadCoach().proposals.length,0);finishCoach(p.id,b.id,result(b));assert.ok(updateCoachFeedback(p.id,b.id,'normal',true));assert.equal(loadCoach().paused,true);assert.equal(applyProposals(),false);activatePlan({...generatePlan({...profile,start:'2027-02-01'}),id:'next'});assert.equal(loadCoach().archives.length,1);const backup=exportCoach();saveCoach({plan:null,routines:[]});importCoach(backup);assert.equal(loadCoach().archives.length,1);assert.ok(validPlan(loadCoach().plan));});
test('upper/lower and secondary-goal plan passes constraints',()=>{const p=generatePlan({...profile,split:'upper-lower',secondaryGoals:['mobility']});assert.ok(validPlan(p));assert.ok(p.days.filter(d=>d.routine).every(d=>duration(d.routine)<=profile.minutes*60));});

test('upper and lower split permits only alternating consecutive focused workouts', () => {
    const p = generatePlan({...profile, weekdays:[0,1,2,3,4,5,6], split:'upper-lower'});
    const consecutive = p.days.filter((day, index) => day.routine && p.days[index - 1]?.routine);
    assert.ok(consecutive.length > 0);
    assert.ok(validPlan(p));
    const invalid = structuredClone(p);
    const day = invalid.days.find((day, index) => day.routine && invalid.days[index - 1]?.routine);
    day.routine.focus = invalid.days[invalid.days.indexOf(day) - 1].routine.focus;
    assert.equal(validPlan(invalid), false);
});

test('progression links use known exercises and form no cycles', () => {
    function visit(id, visited = new Set()) {
        assert.ok(getExercise(id));
        assert.ok(!visited.has(id), 'Cycle in progression at ' + id);
        const next = new Set([...visited, id]);
        for (const before of progression[id] ?? []) visit(before, next);
    }
    Object.keys(progression).forEach(id => visit(id));
});

test('chute alterna a perna à frente e a mão oposta, com pé de apoio no chão', () => {
    for (const [time, near] of [[700, true], [2100, false]]) {
        const pose = COACH_ANIMATIONS.crossKick(time);
        const [hip, , forward, toes] = near ? pose.near[2] : pose.far[1];
        const support = near ? pose.far[1][2] : pose.near[2][2];
        const hand = near ? pose.far[0][2] : pose.near[1][2];
        assert.ok(forward.x > hip.x + 70 && forward.y < hip.y);
        assert.ok(support.y > forward.y + 80);
        assert.ok(Math.hypot(hand.x - toes.x, hand.y - toes.y) < 15);
    }
});

test('joelho alto e passada mostram deslocamento à frente na vista de perfil', () => {
    const knee = COACH_ANIMATIONS.highKneeHandsHead(400);
    assert.ok(knee.near[2][1].x > knee.near[2][0].x + 25);
    const march = COACH_ANIMATIONS.coachMarch(475);
    assert.ok(march.near[2][1].x > march.near[2][0].x + 20);
    const lunge = COACH_ANIMATIONS.lungeArmsUp(800);
    assert.ok(lunge.near[2][2].x > lunge.far[1][2].x + 55);
    assert.ok(lunge.near[1][2].y < lunge.near[1][0].y - 50);
});

test('floor presses and chair exercises keep their hands on the same support', () => {
    for (const [name, end, height] of [['pushup',1000,127],['inclinePushup',1000,75],['dip',1000,77],['coachWallPush',1200,-14]]) {
        const first = COACH_ANIMATIONS[name](0).near[1][2];
        const last = COACH_ANIMATIONS[name](end).near[1][2];
        assert.ok(Math.abs(first.y - height) < 1, name);
        assert.ok(Math.hypot(first.x - last.x, first.y - last.y) < 1, name);
    }
});

test('forearm planks align the supporting elbow below the shoulder and wrist on the floor', () => {
    for (const name of ['plank','sidePlank']) {
        const [shoulder, elbow, wrist] = COACH_ANIMATIONS[name](1000).near[1];
        assert.equal(shoulder.x, elbow.x);
        assert.equal(elbow.y, 127);
        assert.equal(wrist.y, elbow.y);
        assert.ok(wrist.x > elbow.x);
    }
});

test('lunge returns to standing and alternates the forward leg', () => {
    const stance = COACH_ANIMATIONS.lunge(0);
    assert.ok(Math.abs(stance.near[2][2].x - stance.far[1][2].x) < 1);
    const right = COACH_ANIMATIONS.lunge(1050);
    const left = COACH_ANIMATIONS.lunge(3150);
    assert.ok(right.near[2][2].x - right.far[1][2].x > 55);
    assert.ok(left.far[1][2].x - left.near[2][2].x > 55);
});

test('dead bug alternates the opposite arm and leg from a stable torso', () => {
    const nearLeg = COACH_ANIMATIONS.coachDeadBug(1000);
    const farLeg = COACH_ANIMATIONS.coachDeadBug(3000);
    assert.deepEqual(nearLeg.near[0], farLeg.near[0]);
    assert.ok(nearLeg.near[2][2].x - nearLeg.far[1][2].x > 30);
    assert.ok(nearLeg.near[1][2].x - nearLeg.far[0][2].x > 40);
    assert.ok(farLeg.far[1][2].x - farLeg.near[2][2].x > 30);
    assert.ok(farLeg.far[0][2].x - farLeg.near[1][2].x > 40);
});

test('bar grip remains fixed throughout a pull-up and the elbows straighten in a scapular pull', () => {
    const idle = COACH_ANIMATIONS.coachPull(0);
    const raised = COACH_ANIMATIONS.coachPull(1500);
    assert.deepEqual(idle.near[2][2], raised.near[2][2]);
    assert.deepEqual(idle.near[3][2], raised.near[3][2]);
    assert.ok(raised.head.y < raised.near[2][2].y);
    const [shoulder, elbow, grip] = COACH_ANIMATIONS.coachScapula(1200).near[2];
    assert.equal(2 * elbow.x, shoulder.x + grip.x);
    assert.equal(2 * elbow.y, shoulder.y + grip.y);
});

test('wide squats maintain foot support, while a side lunge steps to both sides', () => {
    for (const name of ['sumoSquat','squatLateralShift']) {
        for (const t of [0,600,1200,1800]) {
            const p = COACH_ANIMATIONS[name](t);
            assert.equal(p.near[4][2].y,127);
            assert.equal(p.near[5][2].y,127);
            assert.ok(p.near[4][2].x < p.near[5][2].x);
        }
    }
    assert.equal(COACH_ANIMATIONS.lateralLunge(700).near[5][2].x,75);
    assert.equal(COACH_ANIMATIONS.lateralLunge(2100).near[4][2].x,-75);
});

test('elbow-to-knee demos distinguish same-side and opposite-side contact', () => {
    const touches = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 0.01;
    const same = COACH_ANIMATIONS.elbowToKneeSide(600);
    assert.ok(touches(same.near[3][1], same.near[5][1]));
    const opposite = COACH_ANIMATIONS.twistKneePull(600);
    assert.ok(touches(opposite.far[0][1], opposite.near[2][1]));
    const other = COACH_ANIMATIONS.twistKneePull(1800);
    assert.ok(touches(other.near[1][1], other.far[1][1]));
});
