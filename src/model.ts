export const DATA_TYPES=['uuid','text','integer','boolean','date','decimal'] as const;
export type DataType=typeof DATA_TYPES[number];
export const RELATION_KINDS=['1:N','1:1','N:N'] as const;
export type RelationKind=typeof RELATION_KINDS[number];
export type Attribute={name:string,type:DataType,required:boolean,primary:boolean};
export type Entity={name:string,attributes:Attribute[]};
export type Association={
  name:string;source:string;target:string;kind:RelationKind;
  /** If true, a target may exist without a source; applicable to 1:N and 1:1. */
  optional:boolean;
  /** Minimum participation of the source; enforced by application validation, not initial DDL. */
  sourceRequired?:boolean;
};
export type ConceptualModel={version:1,entities:Entity[],associations:Association[]};
export type Column={
 name:string;type:DataType;sqlType:string;required:boolean;primary:boolean;
 reference?:{table:string,column:string};unique?:boolean;origin:string;
};
export type Table={name:string,columns:Column[]};
export type ForeignKey={name:string,table:string,column:string,targetTable:string,targetColumn:string;columns?:string[];targetColumns?:string[]};
export type Compilation={tables:Table[],foreignKeys:ForeignKey[],sql:string,dictionary:({table:string}&Column)[];participationWarnings?:string[]};
export type ModelIssue={path:string,message:string};

export class ModelValidationError extends Error {
 readonly issues:readonly ModelIssue[];
 constructor(issues:ModelIssue[]){super('Modèle invalide');this.name='ModelValidationError';this.issues=issues;}
}

const sqlTypes:Record<DataType,string>={
 uuid:'uuid',text:'text',integer:'integer',boolean:'boolean',date:'date',decimal:'numeric(18,2)'
};
const ident=(v:unknown):v is string=>typeof v==='string'&&/^[a-z][a-z0-9_]{0,62}(?![\s\S])/.test(v);
// PostgreSQL reserves these implicit system-column names even when quoted.
const systemColumns=new Set(['tableoid','xmin','cmin','xmax','cmax','ctid']);
const object=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const oneOf=<T extends string>(values:readonly T[],value:unknown):value is T=>typeof value==='string'&&values.includes(value as T);
const q=(v:string)=>'"'+v+'"';
const cmp=(a:string,b:string)=>a<b?-1:a>b?1:0;

/** Validate imported JSON, not only TypeScript callers. No partial SQL is emitted on error. */
export function validateModel(input:unknown):ConceptualModel {
 const issues:ModelIssue[]=[];
 const issue=(path:string,message:string)=>issues.push({path,message});
 if(!object(input)||input.version!==1||!Array.isArray(input.entities)||!Array.isArray(input.associations)){
   throw new ModelValidationError([{path:'model',message:'Format de modèle invalide (version 1, entities, associations).'}]);
 }
 if(input.entities.length<1||input.entities.length>100)issue('entities','Définissez entre 1 et 100 entités.');
 if(input.associations.length>200)issue('associations','Maximum 200 associations.');
 if(issues.length)throw new ModelValidationError(issues);
 const entities=new Map<string,Entity>();
 for(const [i,e] of input.entities.entries()){
  const path='entities['+i+']';
  if(!object(e)||!ident(e.name)||!Array.isArray(e.attributes)||e.attributes.length<1||e.attributes.length>100){
   issue(path,'Entité : identifiant SQL en minuscules (63 caractères max.) et 1 à 100 attributs requis.');continue;
  }
  if(entities.has(e.name)){issue(path+'.name','Nom d’entité déjà utilisé.');continue;}
  const names=new Set<string>(),attributes:Attribute[]=[];
  for(const [j,a] of e.attributes.entries()){
   const p=path+'.attributes['+j+']';
   if(!object(a)||!ident(a.name)||!oneOf(DATA_TYPES,a.type)||typeof a.required!=='boolean'||typeof a.primary!=='boolean'){
    issue(p,'Attribut invalide : identifiant, type, caractère obligatoire et clé primaire requis.');continue;
   }
   if(systemColumns.has(a.name)){issue(p+'.name','Nom de colonne système réservé par PostgreSQL.');continue;}
   if(names.has(a.name)){issue(p+'.name','Nom d’attribut déjà utilisé.');continue;}
   names.add(a.name);
   if(a.primary&&!a.required)issue(p+'.required','La clé primaire doit être obligatoire.');
   attributes.push({name:a.name,type:a.type,required:a.required,primary:a.primary});
  }
  if(attributes.filter(a=>a.primary).length<1)issue(path+'.attributes','Au moins une clé primaire obligatoire par entité.');
  entities.set(e.name,{name:e.name,attributes});
 }
 const relations:Association[]=[],relationNames=new Set<string>();
 for(const [i,r] of input.associations.entries()){
  const path='associations['+i+']';
  if(!object(r)||!ident(r.name)||!ident(r.source)||!ident(r.target)||!oneOf(RELATION_KINDS,r.kind)||typeof r.optional!=='boolean'){
   issue(path,'Association invalide : nom, source, cible, cardinalité et optionalité requis.');continue;
  }
  if(r.sourceRequired!==undefined&&typeof r.sourceRequired!=='boolean'){issue(path+'.sourceRequired','Participation source : booléen requis.');continue;}
  if(relationNames.has(r.name)){issue(path+'.name','Nom d’association déjà utilisé.');continue;}
  relationNames.add(r.name);
  if(!entities.has(r.source)||!entities.has(r.target)){issue(path,'Entité source ou cible inexistante.');continue;}
  if(r.kind==='N:N'&&r.optional){issue(path+'.optional','L’optionalité de la cible ne s’applique pas à une association N:N.');continue;}
  relations.push({name:r.name,source:r.source,target:r.target,kind:r.kind,optional:r.optional,...(r.sourceRequired===undefined?{}:{sourceRequired:r.sourceRequired})});
 }
 if(issues.length)throw new ModelValidationError(issues);
 return {version:1,entities:[...entities.values()],associations:relations};
}

/** MCD -> normalized relational tables, dictionary and initial PostgreSQL DDL. */
export function compileModel(input:unknown):Compilation{
 const model=validateModel(input);
 const issues:ModelIssue[]=[];
 const tables=new Map<string,Table>();
 const foreignKeys:ForeignKey[]=[];
 const compositeUnique:{table:string;columns:string[]}[]=[];
 const attributes=new Map(model.entities.map(e=>[e.name,e.attributes.filter(a=>a.primary)]));
 for(const e of [...model.entities].sort((a,b)=>cmp(a.name,b.name))){
  tables.set(e.name,{name:e.name,columns:e.attributes.map(a=>({...a,sqlType:sqlTypes[a.type],origin:'attribute'}))});
 }
 const addForeign=(table:Table,prefix:string,keys:Attribute[],target:string,required:boolean,pk:boolean,unique:boolean,relation:string,constraint:string)=>{
 const columns=keys.map(k=>prefix+'_'+k.name);
 for(const [i,primary] of keys.entries()){
 const name=columns[i];
  if(!ident(name)||!ident(constraint)||systemColumns.has(name)||table.columns.some(c=>c.name===name)){
   issues.push({path:'associations.'+relation,message:'Nom de colonne ou contrainte généré trop long ou en collision : '+name});return;
  }
  table.columns.push({name,type:primary.type,sqlType:sqlTypes[primary.type],required,primary:pk,unique:unique&&keys.length===1,reference:{table:target,column:primary.name},origin:relation});
 }
 foreignKeys.push({name:constraint,table:table.name,column:columns[0],targetTable:target,targetColumn:keys[0].name,...(keys.length>1?{columns,targetColumns:keys.map(k=>k.name)}:{})});
 if(unique&&keys.length>1) compositeUnique.push({table:table.name,columns});
 };
 for(const r of [...model.associations].sort((a,b)=>cmp(a.name,b.name))){
  const src=attributes.get(r.source)!,dst=attributes.get(r.target)!;
  if(r.kind==='N:N'){
   if(tables.has(r.name)){issues.push({path:'associations.'+r.name,message:'Table de jointure en collision avec une entité.'});continue;}
   const table:Table={name:r.name,columns:[]};tables.set(table.name,table);
   addForeign(table,(r.source===r.target?'source':r.source),src,r.source,true,true,false,r.name,r.name+'_source_fk');
   addForeign(table,(r.source===r.target?'target':r.target),dst,r.target,true,true,false,r.name,r.name+'_target_fk');
  }else{
   addForeign(tables.get(r.target)!,r.name,src,r.source,!r.optional,false,r.kind==='1:1',r.name,r.name+'_fk');
  }
 }
 if(issues.length)throw new ModelValidationError(issues);
 const ordered=[...tables.values()].sort((a,b)=>cmp(a.name,b.name));
 const lines=['BEGIN;',''];
 for(const table of ordered){
  const definitions=table.columns.map(c=>'  '+q(c.name)+' '+c.sqlType+(c.required?' NOT NULL':'')+(c.unique?' UNIQUE':''));
  for(const u of compositeUnique.filter(u=>u.table===table.name))definitions.push('  UNIQUE ('+u.columns.map(q).join(', ')+')');
  definitions.push('  PRIMARY KEY ('+table.columns.filter(c=>c.primary).map(c=>q(c.name)).join(', ')+')');
  lines.push('CREATE TABLE '+q(table.name)+' (\n'+definitions.join(',\n')+'\n);','');
 }
 for(const fk of foreignKeys){
  lines.push('ALTER TABLE '+q(fk.table)+' ADD CONSTRAINT '+q(fk.name)+' FOREIGN KEY ('+(fk.columns??[fk.column]).map(q).join(', ')+') REFERENCES '+q(fk.targetTable)+' ('+(fk.targetColumns??[fk.targetColumn]).map(q).join(', ')+')'+(fk.columns?' MATCH FULL':'')+' ON DELETE RESTRICT;');
 }
 lines.push('','COMMIT;','');
 const participationWarnings=model.associations.filter(r=>r.sourceRequired).map(r=>r.name+': participation source obligatoire à contrôler hors DDL initial.');
 return {tables:ordered,foreignKeys,...(participationWarnings.length?{participationWarnings}:{}),sql:lines.join('\n'),dictionary:ordered.flatMap(t=>t.columns.map(c=>({table:t.name,...c})))};
}

export function sampleModel():ConceptualModel{
 return {version:1,entities:[
  {name:'client',attributes:[{name:'id',type:'uuid',required:true,primary:true},{name:'raison_sociale',type:'text',required:true,primary:false}]},
  {name:'contrat',attributes:[{name:'id',type:'uuid',required:true,primary:true},{name:'montant',type:'decimal',required:true,primary:false},{name:'date_signature',type:'date',required:false,primary:false}]}
 ],associations:[{name:'souscription',source:'client',target:'contrat',kind:'1:N',optional:false}]};
}
