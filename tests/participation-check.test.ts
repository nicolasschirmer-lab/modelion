import {test} from 'node:test';
import assert from 'node:assert/strict';
import {participationViolationQuery} from '../src/participation-check.ts';
test('diagnostic checks every component and distinguishes reflexive roles',()=>{const p={association:'relation',sourceTable:'person',sourceColumns:['id','region'],linkTable:'relation',linkColumns:['source_id','source_region']};assert.equal(participationViolationQuery(p),'SELECT s."id", s."region" FROM "person" AS s WHERE NOT EXISTS (SELECT 1 FROM "relation" AS l WHERE l."source_id" = s."id" AND l."source_region" = s."region");');assert.throws(()=>participationViolationQuery({...p,linkColumns:['source_id']}));assert.throws(()=>participationViolationQuery({...p,sourceTable:'bad;sql'}));});
