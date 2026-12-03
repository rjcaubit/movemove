import type { PoseFrame } from '../../pose/types.ts';
export interface Assessment {confidence:number;coverage:number;usable:boolean}
/** Observable landmark coverage, not a clinical or biomechanical score. */
export function assessFrame(frame:PoseFrame,joints:readonly number[]):Assessment {
 const unique=[...new Set(joints)].filter(i=>Number.isInteger(i)&&i>=0&&i<33);if(!unique.length)return {confidence:0,coverage:0,usable:false};
 const scores=unique.map(i=>{const p=frame.keypoints[i];return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1?Math.max(0,Math.min(1,p.visibility??frame.confidence)):0;});
 const confidence=scores.reduce((a,b)=>a+b,0)/scores.length,coverage=scores.filter(x=>x>=.65).length/scores.length;
 return {confidence,coverage,usable:confidence>=.65&&coverage>=.75};
}
