import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eligible} from './eligibility.mjs';
const a='a'.repeat(64);
const valid={tenant:'A',authorizedTenant:'A',policy:'1',activePolicy:'1',artifact:a,qualifiedArtifact:a,contractValid:true,anonymizationVerified:true,independentQualification:true,notRevoked:true};
test('valid synthetic evidence',()=>assert.equal(eligible(valid),true));
for(const [key,value] of Object.entries({authorizedTenant:'B',activePolicy:'2',qualifiedArtifact:'b'.repeat(64),contractValid:false,anonymizationVerified:false,independentQualification:false,notRevoked:false})) test('reject '+key,()=>assert.equal(eligible({...valid,[key]:value}),false));
test('missing evidence',()=>assert.equal(eligible(null),false));
test('truthy string',()=>assert.equal(eligible({...valid,contractValid:'true'}),false));
