import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleModel} from '../src/model.ts';
import {participationChecks} from '../src/participation.ts';
test('no mandatory source means no checks',()=>assert.deepEqual(participationChecks(sampleModel()),[]));
test('mandatory source checks missing targets',()=>{
 const m=sampleModel();m.associations[0].sourceRequired=true;
 assert.deepEqual(participationChecks(m),[{association:'souscription',sql:'SELECT s."id" FROM "client" AS s WHERE NOT EXISTS (SELECT 1 FROM "contrat" AS t WHERE s."id" = t."souscription_id");'}]);
});
test('reflexive N:N checks source role and complete composite key',()=>{
 const m=sampleModel();m.entities[0].attributes.push({name:'tenant_id',type:'uuid',required:true,primary:true});
 Object.assign(m.associations[0],{sourceRequired:true,target:'client',kind:'N:N'});
 assert.match(participationChecks(m)[0].sql,/s\."id" = t\."source_id" AND s\."tenant_id" = t\."source_tenant_id"/);
});
test('invalid model fails closed',()=>assert.throws(()=>participationChecks(null)));
