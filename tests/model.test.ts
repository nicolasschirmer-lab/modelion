import test from 'node:test';
import assert from 'node:assert/strict';
import {compileModel, sampleModel, ModelValidationError} from '../src/model.ts';
import type {ConceptualModel} from '../src/model.ts';

test('1:N transforms to required relational FK, dictionary and non-destructive PostgreSQL DDL',()=>{
 const model=sampleModel(),r=compileModel(model);
 const fk=r.tables.find(t=>t.name==='contrat')!.columns.find(c=>c.name==='souscription_id');
 assert.deepEqual(fk,{name:'souscription_id',type:'uuid',sqlType:'uuid',required:true,primary:false,unique:false,reference:{table:'client',column:'id'},origin:'souscription'});
 assert.match(r.sql,/FOREIGN KEY \("souscription_id"\) REFERENCES "client" \("id"\) ON DELETE RESTRICT/);
 assert.match(r.sql,/"montant" numeric\(18,2\) NOT NULL/);
 assert.ok(r.sql.startsWith('BEGIN;'));
 assert.ok(r.sql.endsWith('COMMIT;\n'));
 assert.ok(!/\bDROP\b|\bTRUNCATE\b|\bDELETE FROM\b/.test(r.sql));
 assert.equal(r.dictionary.length,6);
 assert.equal(compileModel(model).sql,r.sql);
});

test('optional 1:N and 1:1 derive nullable and unique target FK respectively',()=>{
 const m=sampleModel();m.associations[0].optional=true;
 let c=compileModel(m).tables.find(t=>t.name==='contrat')!.columns.at(-1)!;
 assert.equal(c.required,false);assert.equal(c.unique,false);
 m.associations[0].kind='1:1';
 c=compileModel(m).tables.find(t=>t.name==='contrat')!.columns.at(-1)!;
 assert.equal(c.required,false);assert.equal(c.unique,true);
 assert.match(compileModel(m).sql,/"souscription_id" uuid UNIQUE/);
});

test('N:N derives a join table with composite primary key and two foreign keys',()=>{
 const m=sampleModel();m.associations[0].kind='N:N';
 const r=compileModel(m),table=r.tables.find(t=>t.name==='souscription')!;
 assert.deepEqual(table.columns.map(c=>[c.name,c.primary,c.required]),[['client_id',true,true],['contrat_id',true,true]]);
 assert.match(r.sql,/PRIMARY KEY \("client_id", "contrat_id"\)/);
 assert.equal(r.foreignKeys.length,2);
});

test('invalid input, duplicate names, unknown relation endpoints and invalid cardinality fail closed',()=>{
 const cases:((m:ConceptualModel)=>void)[]=[
  m=>m.entities.push(m.entities[0]),
  m=>m.entities[0].attributes.push(m.entities[0].attributes[0]),
  m=>m.entities[0].attributes[0].primary=false,
  m=>m.entities[0].attributes[0].required=false,
  m=>m.associations[0].target='unknown',
  m=>{m.associations[0].kind='N:N';m.associations[0].optional=true;},
  m=>{m.entities[0].name='bad;drop table';},
  m=>{m.entities[0].attributes[0].type='bad' as never;}
 ];
 for(const mutate of cases){const m=sampleModel();mutate(m);assert.throws(()=>compileModel(m),ModelValidationError);}
 for(const raw of [null,{},[],{version:2,entities:[],associations:[]}])assert.throws(()=>compileModel(raw),ModelValidationError);
});

test('generated FK and join-table collisions and oversized generated names are denied',()=>{
 const m=sampleModel();
 m.entities[1].attributes.push({name:'souscription_id',type:'uuid',primary:false,required:true});
 assert.throws(()=>compileModel(m),ModelValidationError);
 const n=sampleModel();n.associations[0].kind='N:N';n.associations[0].name='client';
 assert.throws(()=>compileModel(n),ModelValidationError);
 const l=sampleModel();l.associations[0].name='a'.repeat(63);
 assert.throws(()=>compileModel(l),ModelValidationError);
});

test('reserved SQL identifiers in validated model are quoted, not injected',()=>{
 const m=sampleModel();m.entities[0].name='select';m.associations[0].source='select';
 const r=compileModel(m);assert.match(r.sql,/CREATE TABLE "select"/);assert.match(r.sql,/REFERENCES "select"/);
});

test('PostgreSQL implicit system columns and trailing line terminators are rejected',()=>{
 for(const bad of ['ctid','tableoid','xmin','cmin','xmax','cmax','id\n','id\r','id\u2028']){
  const m=sampleModel();m.entities[0].attributes[0].name=bad;
  assert.throws(()=>compileModel(m),ModelValidationError,bad);
 }
 const m=sampleModel();m.entities[0].name='client\n';m.associations[0].source='client\n';
 assert.throws(()=>compileModel(m),ModelValidationError);
});

test('dictionary preserves conceptual attribute and association provenance',()=>{
 const m=sampleModel();m.associations[0].kind='1:1';
 const d=compileModel(m).dictionary;
 assert.equal(d.find(c=>c.table==='client'&&c.name==='raison_sociale')?.origin,'attribute');
 const fk=d.find(c=>c.name==='souscription_id');
 assert.equal(fk?.origin,'souscription');assert.equal(fk?.unique,true);
});

test('MOD-010 composite FK references the entire key with MATCH FULL',()=>{
 const m=sampleModel();m.entities[0].attributes.push({name:'tenant_id',type:'uuid',required:true,primary:true});
 m.associations[0].optional=true;m.associations[0].kind='1:1';
 const r=compileModel(m);
 assert.match(r.sql,/PRIMARY KEY \("id", "tenant_id"\)/);
 assert.match(r.sql,/UNIQUE \("souscription_id", "souscription_tenant_id"\)/);
 assert.match(r.sql,/FOREIGN KEY \("souscription_id", "souscription_tenant_id"\) REFERENCES "client" \("id", "tenant_id"\) MATCH FULL/);
 assert.equal(r.foreignKeys.length,1);
});
test('MOD-010 reflexive associations support each cardinality',()=>{
 for(const kind of ['1:N','1:1','N:N'] as const){
  const m=sampleModel();m.associations[0].target='client';m.associations[0].kind=kind;
  const r=compileModel(m);
  assert.equal(r.foreignKeys.length,kind==='N:N'?2:1);
  assert.ok(r.foreignKeys.every(f=>f.targetTable==='client'));
  if(kind==='N:N')assert.deepEqual(r.tables.find(t=>t.name==='souscription')!.columns.map(c=>c.name),['source_id','target_id']);
 }
});
test('MOD-010 source participation is preserved and warns about unenforced DDL',()=>{
 const m=sampleModel();m.associations[0].sourceRequired=true;
 assert.equal(compileModel(m).participationWarnings?.length,1);
 assert.equal(compileModel(sampleModel()).participationWarnings,undefined);
 m.associations[0].sourceRequired='bad' as never;
 assert.throws(()=>compileModel(m),ModelValidationError);
});
