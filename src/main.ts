import { initCoachStorage } from './app/coach/store.ts';
import { startMoveMove } from './app/main.ts';

void Promise.race([initCoachStorage(),new Promise<void>(resolve=>setTimeout(resolve,1200))]).finally(startMoveMove);
if('serviceWorker' in navigator)window.addEventListener('load',()=>{void fetch('/offline-manifest.json',{cache:'no-store'}).then(async r=>{if(r.ok&&(r.headers.get('content-type')??'').includes('json'))await navigator.serviceWorker.register('/sw.js');}).catch(()=>{});});

export {};
