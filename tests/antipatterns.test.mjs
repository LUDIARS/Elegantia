import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadConfig} from '../dist/src/runtime/config.js';
import {loadCatalog} from '../dist/src/catalog/load.js';
import {loadAntipatternCatalog} from '../dist/src/catalog/antipatterns.js';
import {connectDatabase} from '../dist/src/db/connect.js';
import {AntipatternStore} from '../dist/src/db/antipatterns.js';
import {createApp} from '../dist/src/http/app.js';
import {isLoopbackRequest} from '../dist/src/runtime/loopback-request.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const migration = fileURLToPath(new URL('../migrations/001_results.sql', import.meta.url));
const card = {sourceRef:'genius:card:42', title:'Synchronous lookup per request', summary:'Handler waits on another service',
  detect:['await fetch inside a request handler'], fix:'Cache and refresh in the background', tags:['latency'],
  augur:{metric:'api_latency', threshold:1000, unit:'ms', percentile:95, scope:'*'}};
const loopback = {incoming:{socket:{remoteAddress:'127.0.0.1'}}};

async function fixture(run) {
  const dir = await mkdtemp(join(tmpdir(), 'el-antipattern-')); let database;
  try {
    const config = await loadConfig(root, {ELEGANTIA_PUBLIC_URL:'https://el.example.test'});
    database = await connectDatabase(join(dir, 'antipatterns.sqlite'), migration);
    const store = new AntipatternStore(database.db, () => new Date('2026-10-17T00:00:00Z'));
    const app = createApp({config, catalog: await loadCatalog(root + '/data/catalog.json'), repository:{}, reviews:{},
      antipatternCatalog: await loadAntipatternCatalog(root + '/data/antipatterns.json'), antipatterns: store,
      logger:{write() {}}, ping: async () => {}});
    const local = 'http://127.0.0.1:' + config.port + '/api/antipatterns';
    const post = (body, env = loopback, headers = {}) => app.request(local, {method:'POST',
      headers:{host:'127.0.0.1:' + config.port, 'content-type':'application/json', ...headers}, body: JSON.stringify(body)}, env);
    await run({app, config, store, local, post});
  } finally {if (database) await database.close(); await rm(dir, {recursive:true, force:true});}
}

test('catalog antipatterns AP01-AP03 carry detect, fix and augur from OKF', async () => {
  const catalog = await loadAntipatternCatalog(root + '/data/antipatterns.json');
  assert.deepEqual(catalog.entries.map(entry => entry.item.id), ['AP01', 'AP02', 'AP03']);
  const [ap01, ap02, ap03] = catalog.entries.map(entry => entry.item);
  assert.deepEqual(ap01.augur, {metric:'api_latency', threshold:1000, unit:'ms', percentile:95, scope:'*'});
  assert.deepEqual(ap02.augur, ap01.augur);
  assert.equal(ap03.augur, null);
  for (const item of [ap01, ap02, ap03]) {
    assert.equal(item.source, 'catalog'); assert.equal(item.sourceRef, null);
    assert.ok(item.detect.length > 0); assert.ok(item.fix.length > 0);
  }
});

test('POST registers once per sourceRef and GET merges catalog and Genius entries', async () => {
  await fixture(async ({app, post}) => {
    const first = await post(card);
    assert.equal(first.status, 201);
    const id = 'AP-G-' + createHash('sha256').update(card.sourceRef).digest('hex').slice(0, 12);
    assert.deepEqual(await first.json(), {id, created:true});
    const again = await post({...card, title:'Changed title'});
    assert.equal(again.status, 200);
    assert.deepEqual(await again.json(), {id, created:false});
    const list = await app.request('https://el.example.test/api/antipatterns', {headers:{host:'el.example.test'}});
    assert.equal(list.status, 200);
    const {items} = await list.json();
    assert.deepEqual(items.map(item => item.id), ['AP01', 'AP02', 'AP03', id]);
    const genius = items[3];
    assert.equal(genius.source, 'genius'); assert.equal(genius.sourceRef, card.sourceRef);
    assert.equal(genius.title, card.title); assert.equal(genius.revision, 1);
    assert.equal(genius.createdAt, '2026-10-17T00:00:00.000Z');
    assert.equal('tags' in genius, false);
  });
});

test('POST rejects non-loopback callers with 403 and invalid bodies with 400', async () => {
  await fixture(async ({app, store, post}) => {
    assert.equal((await post(card, {incoming:{socket:{remoteAddress:'192.168.1.10'}}})).status, 403);
    assert.equal((await post(card, {})).status, 403);
    assert.equal((await post(card, loopback, {'cf-connecting-ip':'203.0.113.1'})).status, 403);
    const tunnel = await app.request('https://el.example.test/api/antipatterns', {method:'POST',
      headers:{host:'el.example.test', 'content-type':'application/json'}, body: JSON.stringify(card)}, loopback);
    assert.equal(tunnel.status, 403);
    assert.equal((await post({...card, sourceRef:'other:1'})).status, 400);
    assert.equal((await post({...card, detect:[]})).status, 400);
    assert.equal((await post({...card, augur:{metric:'api_latency'}})).status, 400);
    assert.equal(store.list().length, 0);
  });
});

test('Genius registrations survive reopen through migration 003', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'el-antipattern-reopen-')); let database;
  try {
    const path = join(dir, 'antipatterns.sqlite');
    database = await connectDatabase(path, migration);
    assert.equal(new AntipatternStore(database.db, () => new Date()).register(card).created, true);
    await database.close(); database = undefined;
    database = await connectDatabase(path, migration);
    const store = new AntipatternStore(database.db, () => new Date());
    assert.equal(store.register(card).created, false);
    assert.deepEqual(store.list().map(item => item.sourceRef), [card.sourceRef]);
  } finally {if (database) await database.close(); await rm(dir, {recursive:true, force:true});}
});

test('loopback check needs a loopback socket, a local Host and no proxy headers', () => {
  const request = (remoteAddress, headers) => ({remoteAddress, header: name => headers[name]});
  assert.equal(isLoopbackRequest(17860, request('127.0.0.1', {host:'127.0.0.1:17860'})), true);
  assert.equal(isLoopbackRequest(17860, request('::1', {host:'localhost:17860'})), true);
  assert.equal(isLoopbackRequest(17860, request('10.0.0.2', {host:'127.0.0.1:17860'})), false);
  assert.equal(isLoopbackRequest(17860, request('127.0.0.1', {host:'el.example.test'})), false);
  assert.equal(isLoopbackRequest(17860, request('127.0.0.1', {host:'127.0.0.1:17860', 'x-forwarded-for':'1.2.3.4'})), false);
  assert.equal(isLoopbackRequest(17860, request('127.0.0.1', {host:'127.0.0.1:17860', origin:'https://el.example.test'})), false);
});
