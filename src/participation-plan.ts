import type {ConceptualModel,ForeignKey} from './model.ts';
export type ParticipationPlan={association:string;sourceTable:string;sourceColumns:string[];linkTable:string;linkColumns:string[]};
/** Planning only: no SQL enforcement is claimed by this function. */
export function planParticipation(model:ConceptualModel,foreignKeys:readonly ForeignKey[]):ParticipationPlan[]{
 return model.associations.filter(r=>r.sourceRequired).map(r=>{
 const name=r.name+(r.kind==='N:N'?'_source_fk':'_fk');
 const table=r.kind==='N:N'?r.name:r.target;
 const fk=foreignKeys.find(f=>f.name===name&&f.table===table&&f.targetTable===r.source);
 if(!fk)throw new Error('PARTICIPATION_FK_MISSING:'+r.name);
 const sourceColumns=[...(fk.targetColumns??[fk.targetColumn])],linkColumns=[...(fk.columns??[fk.column])];
 if(!sourceColumns.length||sourceColumns.length!==linkColumns.length)throw new Error('PARTICIPATION_KEY_MISMATCH:'+r.name);
 return {association:r.name,sourceTable:r.source,sourceColumns,linkTable:table,linkColumns};
 });
}
