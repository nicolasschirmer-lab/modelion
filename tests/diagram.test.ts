import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleModel} from '../src/model.ts';
import {renameEntity,removeEntity} from '../src/editor.ts';
import {boundedPoint,cardinalities,diagramEdges,diagramSize,moveNode,reconcileLayout,NODE_WIDTH} from '../src/diagram.ts';

test('initial layout nonoverlaps, moves stay bounded and survive synchronization',()=>{
 const m=sampleModel(),layout=reconcileLayout(m);assert.equal(layout.size,2);
 assert.ok(layout.get('contrat')!.x-layout.get('client')!.x>NODE_WIDTH);
 const moved=moveNode(layout,'client',{x:120,y:220});
 assert.deepEqual(reconcileLayout(m,moved).get('client'),{x:120,y:220});
 assert.notDeepEqual(layout.get('client'),moved.get('client'));
 assert.deepEqual(boundedPoint({x:-10,y:Infinity}),{x:36,y:36});
 assert.equal(moveNode(layout,'missing',{x:0,y:0}).size,2);
 assert.ok(diagramSize(moveNode(layout,'client',{x:850,y:700})).width>1000);
});
test('rename preserves position, removal purges positions and new entity gets its own free position',()=>{
 const m=sampleModel(),layout=moveNode(reconcileLayout(m),'client',{x:250,y:500});
 const renamed=renameEntity(m,0,'entreprise');
 const next=reconcileLayout(renamed,layout,{from:'client',to:'entreprise'});
 assert.deepEqual(next.get('entreprise'),{x:250,y:500});assert.ok(!next.has('client'));
 const removed=removeEntity(renamed,1).model;removed.entities.push({name:'agence',attributes:[{name:'id',type:'uuid',required:true,primary:true}]});
 const final=reconcileLayout(removed,next);assert.ok(!final.has('contrat'));assert.deepEqual(final.get('entreprise'),next.get('entreprise'));assert.notDeepEqual(final.get('agence'),final.get('entreprise'));
});
test('cardinality labels reflect current supported 1:N, 1:1, N:N and optional semantics',()=>{
 const r=sampleModel().associations[0];assert.deepEqual(cardinalities(r),{source:'1..1',target:'0..N'});
 r.optional=true;assert.deepEqual(cardinalities(r),{source:'0..1',target:'0..N'});
 r.kind='1:1';assert.deepEqual(cardinalities(r),{source:'0..1',target:'0..1'});
 r.kind='N:N';r.optional=false;assert.deepEqual(cardinalities(r),{source:'0..N',target:'0..N'});
});
test('relations follow entity movement, parallel paths differ and missing endpoints are omitted',()=>{
 const m=sampleModel(),layout=reconcileLayout(m),edge=diagramEdges(m,layout)[0];assert.equal(edge.name,'souscription');
 const moved=moveNode(layout,'client',{x:50,y:240});assert.notEqual(diagramEdges(m,moved)[0].path,edge.path);
 m.associations.push({...m.associations[0],name:'seconde'});
 const edges=diagramEdges(m,moved);assert.equal(edges.length,2);assert.notEqual(edges[0].path,edges[1].path);
 m.associations.push({...m.associations[0],name:'invalide',target:'absent'});
 assert.equal(diagramEdges(m,moved).length,2);
});

test('MOD-010 reflexive loops are visible, distinct and follow movement',()=>{
 const m=sampleModel();m.associations[0].target='client';
 m.associations.push({...m.associations[0],name:'seconde'});
 const layout=reconcileLayout(m),edges=diagramEdges(m,layout);
 assert.equal(edges.length,2);
 assert.match(edges[0].path,/ C /);
 assert.notEqual(edges[0].path,edges[1].path);
 assert.notEqual(diagramEdges(m,moveNode(layout,'client',{x:300,y:400}))[0].path,edges[0].path);
});
test('MOD-010 mandatory source participation changes minimum target cardinality',()=>{
 const r=sampleModel().associations[0];r.sourceRequired=true;
 assert.equal(cardinalities(r).target,'1..N');
 r.kind='1:1';assert.equal(cardinalities(r).target,'1..1');
 r.kind='N:N';assert.equal(cardinalities(r).target,'1..N');
});
