import {compileModel,validateModel} from './model.ts';

/** Read-only checks on a complete relational snapshot. A returned row means a violation.
 * Execute in the same consistent transaction as the application validation.
 * These queries are not database constraints and do not prevent concurrent writes.
 */
export function participationChecks(input:unknown):{association:string;sql:string}[]{
 const model=validateModel(input);
 const compiled=compileModel(model);
 const q=(name:string)=>'"'+name+'"';
 return model.associations.filter(r=>r.sourceRequired).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0).map(r=>{
  const fk=compiled.foreignKeys.find(f=>f.name===r.name+(r.kind==='N:N'?'_source_fk':'_fk'))!;
  const sourceKeys=fk.targetColumns??[fk.targetColumn];
  const foreignKeys=fk.columns??[fk.column];
  const predicate=sourceKeys.map((key,i)=>'s.'+q(key)+' = t.'+q(foreignKeys[i])).join(' AND ');
  return {association:r.name,sql:'SELECT '+sourceKeys.map(key=>'s.'+q(key)).join(', ')+' FROM '+q(r.source)+' AS s WHERE NOT EXISTS (SELECT 1 FROM '+q(fk.table)+' AS t WHERE '+predicate+');'};
 });
}
