import { getExercise } from './catalog.ts';
import { readJSON, writeJSON } from '../services/storage.ts';
import { validDate, validPlan, validRoutine, type Plan, type Routine, type Result } from './model.ts';
import { proposeAdaptation, type Adaptation } from './adaptive.ts';
const KEY='mm2.coach';
export interface CoachStore { plan:Plan|null; routines:Routine[]; archives?:Plan[]; favorites?:string[]; paused?:boolean; proposals?:Adaptation[]; metrics?:{date:string;weight?:number;waist?:number}[]; }
function normalize(d:CoachStore):CoachStore{return {plan:validPlan(d?.plan)?d.plan:null,routines:Array.isArray(d?.routines)?d.routines.filter((routine: Routine) => validRoutine(routine)):[],archives:Array.isArray(d?.archives)?d.archives.filter(validPlan):[],favorites:Array.isArray(d?.favorites)?d.favorites.filter(x=>typeof x==='string'):[],paused:d?.paused===true,proposals:Array.isArray(d?.proposals)?d.proposals.filter(x=>x&&typeof x.dayId==='string'&&typeof x.reason==='string'&&validRoutine(x.routine)):[],metrics:Array.isArray(d?.metrics)?d.metrics.filter(m=>m&&typeof m.date==='string'&&(m.weight===undefined||Number.isFinite(m.weight)&&m.weight>0)&&(m.waist===undefined||Number.isFinite(m.waist)&&m.waist>0)):[]};}

interface SavedCoach { revision: number; writer: string; data: CoachStore }

let db: IDBDatabase | null = null;
let writes = 0;
let writer = '';

function snapshot(value: unknown): SavedCoach | null {
    if (!value || typeof value !== 'object') return null;
    const saved = value as SavedCoach;
    if (Number.isSafeInteger(saved.revision) && saved.revision >= 0 && typeof saved.writer === 'string' && saved.data) {
        return { revision: saved.revision, writer: saved.writer, data: normalize(saved.data) };
    }
    if (Array.isArray((value as CoachStore).routines) && Object.hasOwn(value, 'plan')) {
        return { revision: 0, writer: '', data: normalize(value as CoachStore) };
    }
    return null;
}

function localSnapshot(): SavedCoach | null {
    return snapshot(readJSON<unknown>(KEY, 2, null)) ?? snapshot(readJSON<unknown>(KEY, 1, null));
}

function newer(a: SavedCoach, b: SavedCoach): boolean {
    return a.revision > b.revision || (a.revision === b.revision && a.writer > b.writer);
}

function reconcile(candidate: SavedCoach | null): Promise<void> {
    if (!db) return Promise.resolve();
    return new Promise((resolve, reject) => {
        const transaction = db!.transaction('coach', 'readwrite');
        const store = transaction.objectStore('coach');
        const request = store.get('state');
        let selected = candidate;
        request.onsuccess = () => {
            const previous = snapshot(request.result);
            if (previous && (!candidate || newer(previous, candidate))) selected = previous;
            if (selected) store.put(selected, 'state');
        };
        transaction.onabort = () => reject(transaction.error ?? new Error('Armazenamento local indisponível.'));
        transaction.oncomplete = () => {
            const local = localSnapshot();
            if (selected && (!local || !newer(local, selected))) writeJSON(KEY, 2, selected);
            resolve();
        };
    });
}

export function loadCoach(): CoachStore {
    return localSnapshot()?.data ?? normalize({ plan: null, routines: [] });
}

export function saveCoach(data: CoachStore): Promise<void> {
    writes++;
    writer ||= globalThis.crypto.randomUUID();
    const local = localSnapshot();
    const saved = { revision: Math.max(Date.now(), (local?.revision ?? 0) + 1), writer, data: normalize(data) };
    writeJSON(KEY, 2, saved);
    return reconcile(saved).catch(() => { /* Keep the local copy if IndexedDB cannot commit. */ });
}

export async function initCoachStorage(): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    const before = writes;
    try {
        db = await new Promise<IDBDatabase | null>(resolve => {
            const request = indexedDB.open('movemove-coach', 1);
            let blocked = false;
            request.onupgradeneeded = () => request.result.createObjectStore('coach');
            request.onerror = () => resolve(null);
            request.onblocked = () => { blocked = true; resolve(null); };
            request.onsuccess = () => {
                if (blocked) request.result.close();
                else resolve(request.result);
            };
        });
        if (!db) return;
        db.onversionchange = () => { db?.close(); db = null; };
        const local = localSnapshot();
        if (writes === before) {
            // Prefer the v1 local copy when both replicas predate revision tracking.
            await reconcile(local);
        } else if (local) {
            await reconcile(local);
        }
    } catch { /* Continue with the synchronous local copy. */ }
}

export function activatePlan(plan: Plan): void {
    const data = loadCoach();
    const archives = [...(data.archives ?? []), ...(data.plan ? [data.plan] : [])];
    const id = archives.some(previous => previous.id === plan.id) ? crypto.randomUUID() : plan.id;
    const days = plan.days.map((day, index) => ({ ...day, id: id + '-day-' + (index + 1) }));
    void saveCoach({ ...data, plan: { ...plan, id, days }, archives, paused: false, proposals: [] });
}
export function finishCoach(planId:string,dayId:string,result:Result):void{const d=loadCoach();const day=d.plan?.id===planId?d.plan.days.find(x=>x.id===dayId):undefined;if(!day||day.status!=='planned')return;day.result=result;day.exerciseNames=Object.fromEntries(day.routine!.sets.map(set=>[set.exerciseId,getExercise(set.exerciseId)?.nome??set.exerciseId]));day.status=result.completed===result.total&&!result.pain?'completed':'partial';if(result.pain){d.paused=true;d.proposals=[];}else d.proposals=proposeAdaptation(d.plan!,day);saveCoach(d);}
export function applyProposals():boolean{const d=loadCoach();if(!d.plan||d.paused||d.plan.days.some(x=>x.result?.pain))return false;for(const proposal of d.proposals??[]){const day=d.plan.days.find(x=>x.id===proposal.dayId);if(day?.status==='planned')day.routine=proposal.routine;}if(!validPlan(d.plan))return false;d.proposals=[];saveCoach(d);return true;}
export function exportCoach():string{return JSON.stringify({version:1,...loadCoach()},null,2);}
export function importCoach(raw: string): void {
    if (new TextEncoder().encode(raw).length > 5_000_000) throw new Error('Backup muito grande.');
    const data = JSON.parse(raw) as CoachStore & { version: number };
    const allowed = new Set(['version', 'plan', 'routines', 'archives', 'favorites', 'paused', 'proposals', 'metrics']);
    if (!data || typeof data !== 'object' || data.version !== 1 || Object.keys(data).some(key => !allowed.has(key)) ||
        (data.plan !== null && !validPlan(data.plan)) ||
        !Array.isArray(data.routines) || data.routines.length > 100 ||
        !data.routines.every(routine => validRoutine(routine)) ||
        new Set(data.routines.map(routine => routine.id)).size !== data.routines.length ||
        (data.archives !== undefined && (!Array.isArray(data.archives) || data.archives.length > 100 || !data.archives.every(validPlan))) ||
        (data.paused !== undefined && typeof data.paused !== 'boolean') ||
        (data.favorites !== undefined && (!Array.isArray(data.favorites) || data.favorites.length > 200 ||
            !data.favorites.every(id => typeof id === 'string' && id.length <= 100))) ||
        (data.metrics !== undefined && (!Array.isArray(data.metrics) || data.metrics.length > 1000 ||
            !data.metrics.every(metric => metric && validDate(metric.date) &&
                [metric.weight, metric.waist].every(value => value === undefined || Number.isFinite(value) && value > 0)))) ||
        (data.proposals !== undefined && (!Array.isArray(data.proposals) || data.proposals.length > 2 ||
            !data.proposals.every(proposal => proposal && typeof proposal.reason === 'string' && proposal.reason.length <= 200 &&
                validRoutine(proposal.routine) && data.plan?.days.some(day => day.id === proposal.dayId && day.status === 'planned'))))) {
        throw new Error('Backup inválido.');
    }
    const plans = [...(data.archives ?? []), ...(data.plan ? [data.plan] : [])];
    if (new Set(plans.map(plan => plan.id)).size !== plans.length) throw new Error('O backup contém ciclos repetidos.');
    void saveCoach(data);
}

export function updateCoachFeedback(planId:string,dayId:string,effort:NonNullable<Result['effort']>,pain:boolean):boolean{const d=loadCoach();const day=d.plan?.id===planId?d.plan.days.find(x=>x.id===dayId):undefined;if(!day?.result)return false;day.result.effort=effort;day.result.pain=day.result.pain||pain;if(day.result.pain){day.status='partial';d.paused=true;d.proposals=[];}else d.proposals=proposeAdaptation(d.plan!,day);saveCoach(d);return true;}
