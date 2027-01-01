import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileModel,type ConceptualModel} from '../src/model.ts';
import {planParticipation} from '../src/participation-plan.ts';
test('maps composite reflexive many-to-many source role',()=>{const m:ConceptualModel={version:1,entities:[{name:'person',attributes:['id','region'].map(name=>({name,type:'integer',primary:true,required:true}))}],associations:[{name:'relation',source:'person',target:'person',kind:'N:N',optional:false,sourceRequired:true}]};assert.deepEqual(planParticipation(m,compileModel(m).foreignKeys),[{association:'relation',sourceTable:'person',sourceColumns:['id','region'],linkTable:'relation',linkColumns:['source_id','source_region']}]);assert.throws(()=>planParticipation(m,[]),/PARTICIPATION_FK_MISSING/);});
