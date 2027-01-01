import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {compileModel,sampleModel} from '../../src/model.ts';
const port=Number(process.env.MODELION_CI_PGPORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('MODELION_CI_PGPORT must point to a disposable local database');
const a='71000000-0000-4000-8000-000000000001',b='71000000-0000-4000-8000-000000000002',c='71000000-0000-4000-8000-000000000003';
const missing='71000000-0000-4000-8000-000000000099';

test('real PostgreSQL: generated schemas enforce required FK, one-to-one uniqueness, and join table key',async t=>{
 const pool=new pg.Pool({host:'127.0.0.1',port,database:'modelion',user:'postgres',password:'ci-modelion-only',ssl:false,max:1,connectionTimeoutMillis:5000});
 t.after(async()=>pool.end());
 const db=await pool.connect();
 try{
  await db.query('CREATE SCHEMA modelion_required');
  await db.query('SET search_path TO modelion_required');
  await db.query(compileModel(sampleModel()).sql);
  await db.query('INSERT INTO client(id,raison_sociale) VALUES ($1,$2)',[a,'Alpha']);
  await db.query('INSERT INTO contrat(id,montant,souscription_id) VALUES ($1,$2,$3)',[b,'10.20',a]);
  await assert.rejects(db.query('INSERT INTO contrat(id,montant,souscription_id) VALUES ($1,$2,$3)',[c,'10.20',missing]),{code:'23503'});
  await assert.rejects(db.query('INSERT INTO contrat(id,montant) VALUES ($1,$2)',[c,'10.20']),{code:'23502'});
  await assert.rejects(db.query('DELETE FROM client WHERE id=$1',[a]),{code:'23503'});
  assert.equal((await db.query('SELECT count(*)::int AS n FROM contrat')).rows[0].n,1);
  await db.query('CREATE SCHEMA modelion_unique');
  await db.query('SET search_path TO modelion_unique');
  const unique=sampleModel();unique.associations[0].kind='1:1';unique.associations[0].optional=true;
  await db.query(compileModel(unique).sql);
  await db.query('INSERT INTO client(id,raison_sociale) VALUES ($1,$2)',[a,'Alpha']);
  await db.query('INSERT INTO contrat(id,montant,souscription_id) VALUES ($1,$2,$3)',[b,'5.00',a]);
  await assert.rejects(db.query('INSERT INTO contrat(id,montant,souscription_id) VALUES ($1,$2,$3)',[c,'5.00',a]),{code:'23505'});
  await db.query('INSERT INTO contrat(id,montant) VALUES ($1,$2)',[c,'5.00']);
  await db.query('CREATE SCHEMA modelion_many');
  await db.query('SET search_path TO modelion_many');
  const many=sampleModel();many.associations[0].kind='N:N';
  await db.query(compileModel(many).sql);
  await db.query('INSERT INTO client(id,raison_sociale) VALUES ($1,$2)',[a,'Alpha']);
  await db.query('INSERT INTO contrat(id,montant) VALUES ($1,$2)',[b,'8.00']);
  await db.query('INSERT INTO souscription(client_id,contrat_id) VALUES ($1,$2)',[a,b]);
  await assert.rejects(db.query('INSERT INTO souscription(client_id,contrat_id) VALUES ($1,$2)',[a,b]),{code:'23505'});
  await assert.rejects(db.query('INSERT INTO souscription(client_id,contrat_id) VALUES ($1,$2)',[missing,b]),{code:'23503'});
  await db.query('CREATE SCHEMA modelion_quoted');
  await db.query('SET search_path TO modelion_quoted');
  const quoted=sampleModel();quoted.entities[0].name='select';quoted.associations[0].source='select';
  await db.query(compileModel(quoted).sql);
  await db.query('INSERT INTO "select"(id,raison_sociale) VALUES ($1,$2)',[a,'Alpha']);
  await db.query('INSERT INTO contrat(id,montant,souscription_id) VALUES ($1,$2,$3)',[b,'5.00',a]);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM "select"')).rows[0].n,1);

 }finally{db.release(true);}
});
