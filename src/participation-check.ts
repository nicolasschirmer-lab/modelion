import type {ParticipationPlan} from './participation-plan.ts';
const q=(v:string)=>{if(!/^[a-z][a-z0-9_]{0,62}$/.test(v))throw new Error('INVALID_PARTICIPATION_IDENTIFIER');return '"'+v+'"';};
/** Diagnostic query only; not a concurrency-safe database constraint. */
export function participationViolationQuery(plan:ParticipationPlan):string{
 if(!plan.sourceColumns.length||plan.sourceColumns.length!==plan.linkColumns.length)throw new Error('PARTICIPATION_KEY_MISMATCH');
 const match=plan.sourceColumns.map((c,i)=>'l.'+q(plan.linkColumns[i])+' = s.'+q(c)).join(' AND ');
 return 'SELECT '+plan.sourceColumns.map(c=>'s.'+q(c)).join(', ')+' FROM '+q(plan.sourceTable)+' AS s WHERE NOT EXISTS (SELECT 1 FROM '+q(plan.linkTable)+' AS l WHERE '+match+');';
}
