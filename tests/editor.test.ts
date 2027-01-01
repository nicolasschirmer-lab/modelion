import test from 'node:test';
import assert from 'node:assert/strict';
import {renameEntity,removeEntity} from '../src/editor.ts';
import {sampleModel,compileModel,ModelValidationError} from '../src/model.ts';

test('duplicate rename is rejected atomically without hijacking associations',()=>{
 const model=sampleModel(),before=structuredClone(model);
 assert.throws(()=>renameEntity(model,0,'contrat'),/déjà utilisé/);
 assert.deepEqual(model,before);
 const changed=renameEntity(model,1,'dossier');
 assert.deepEqual(model,before);
 assert.equal(changed.associations[0].source,'client');
 assert.equal(changed.associations[0].target,'dossier');
 assert.match(compileModel(changed).sql,/CREATE TABLE "dossier"/);
});
test('temporary invalid names preserve association identity and block SQL',()=>{
 const model=sampleModel();
 const invalid=renameEntity(model,0,'bad name');
 assert.equal(invalid.associations[0].source,'bad name');
 assert.throws(()=>compileModel(invalid),ModelValidationError);
 const repaired=renameEntity(invalid,0,'entreprise');
 assert.equal(repaired.associations[0].source,'entreprise');
 assert.match(compileModel(repaired).sql,/REFERENCES "entreprise"/);
});
test('entity removal returns the exact count of linked associations and keeps others',()=>{
 const model=sampleModel();
 model.entities.push({name:'agence',attributes:[{name:'id',type:'uuid',required:true,primary:true}]});
 model.associations.push({name:'rattachement',source:'agence',target:'contrat',kind:'1:N',optional:true});
 const result=removeEntity(model,0);
 assert.equal(result.removedAssociations,1);
 assert.equal(result.model.associations[0].name,'rattachement');
 assert.equal(model.associations.length,2);
 assert.doesNotThrow(()=>compileModel(result.model));
});
