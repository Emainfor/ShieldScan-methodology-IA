import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import worker, { handleMcp } from '../src/worker.mjs';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const card = read('../public/.well-known/mcp/server-card.json');
const post = (body, headers = {}) => handleMcp(new Request('https://x.test/mcp', {
  method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body),
}));
const rpc = async (method, params) => (await post({ jsonrpc: '2.0', id: 1, method, params })).json();

test('la tarjeta declara la misma versión que package.json y un solo endpoint', () => {
  assert.strictEqual(card.version, read('../package.json').version);
  assert.strictEqual(card.serverInfo.version, card.version);
  assert.strictEqual(card.endpoint, card.remotes[0].url);
  assert.strictEqual(card.transport.endpoint, card.remotes[0].url);
});

test('initialize negocia la versión y coincide con la tarjeta', async () => {
  const { result } = await rpc('initialize', { protocolVersion: '2025-06-18' });
  assert.strictEqual(result.protocolVersion, '2025-06-18');
  assert.deepStrictEqual(result.capabilities, card.capabilities);
  assert.strictEqual(result.serverInfo.name, card.name);
  assert.strictEqual((await rpc('initialize', { protocolVersion: '1999-01-01' })).result.protocolVersion, '2025-11-25');
});

test('lista las herramientas y devuelve el cuestionario', async () => {
  const { result } = await rpc('tools/list');
  assert.deepStrictEqual(result.tools.map((t) => t.name), ['obtener_cuestionario', 'calcular_madurez']);
  const q = await rpc('tools/call', { name: 'obtener_cuestionario' });
  assert.strictEqual(JSON.parse(q.result.content[0].text).domains.length, 6);
});

test('calcular_madurez usa el motor de scoring y valida las respuestas', async () => {
  const call = (respuestas) => rpc('tools/call', { name: 'calcular_madurez', arguments: { respuestas } });
  const ok = JSON.parse((await call({ a1: 'partial', a4: 'partial' })).result.content[0].text);
  assert.strictEqual(ok.domains[0].score, 22);
  assert.strictEqual((await call({ zz: 'yes' })).result.isError, true);
  assert.strictEqual((await call({ a1: 'quizás' })).result.isError, true);
  assert.strictEqual((await call(undefined)).result.isError, true);
});

test('errores y notificaciones según el protocolo', async () => {
  assert.strictEqual((await rpc('nada')).error.code, -32601);
  assert.strictEqual((await rpc('tools/call', { name: 'nada' })).error.code, -32602);
  assert.strictEqual((await post('{')).status, 400);
  assert.strictEqual((await post('null')).status, 400);
  assert.strictEqual((await post('x'.repeat(70000))).status, 413);
  assert.strictEqual((await post({ jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
  assert.strictEqual((await post({ jsonrpc: '2.0', id: 1, method: 'ping' }, { 'mcp-protocol-version': 'x' })).status, 400);
  assert.strictEqual((await handleMcp(new Request('https://x.test/mcp'))).status, 405);
});

test('lo que no es /mcp lo sirven los archivos estáticos', async () => {
  const env = { ASSETS: { fetch: async () => new Response('estático') } };
  assert.strictEqual(await (await worker.fetch(new Request('https://x.test/'), env)).text(), 'estático');
});
