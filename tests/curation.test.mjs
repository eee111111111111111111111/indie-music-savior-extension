import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../worker/extension.mjs';
import { requestCuration } from '../extension/ai-curation.mjs';
import { curationPath, curationPositions, curationProtocol, draftCurationInput } from '../shared/curation.mjs';

const mood = '下雨的夜晚想先安靜一下，再慢慢打起精神';
const songs = ['low', 'medium', 'high'].map((energy, index) => ({
  id: `song-${index}`, artist: '本機演出者', title: '本機曲名',
  spotify_track_id: '平台曲目代號', mood: ['dreamy'], genre: ['indie pop'], scene: ['night'], energy
}));
const input = draftCurationInput({ mood, flow: 'rise' }, songs);
const text = {
  opening: '先用低能量的夢幻情緒留出空間，貼近雨夜想安靜一下的情境。',
  transition: '中段的能量稍微提高，讓整張歌單逐步從沉靜轉向明亮。',
  ending: '把較高的能量留在最後，收尾呼應慢慢打起精神的期待。'
};
const origin = `chrome-extension://${'a'.repeat(32)}`;
const allow = { limit: async () => ({ success: true }) };
const deny = { limit: async () => ({ success: false }) };
const env = {
  ENABLE_EXTENSION_CURATOR: 'true',
  AI_PROVIDER: 'groq',
  GROQ_API_KEY: 'test-key',
  CURATION_IP_LIMITER: allow,
  CURATION_GLOBAL_LIMITER: allow
};
const host = 'https://indie-music-savior-extension.a33024503.workers.dev';
const call = (payload = input, headers = {}, extra = {}) => new Request(host + curationPath, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-indie-curation': curationProtocol, origin, ...headers },
  body: JSON.stringify(payload),
  ...extra
});

test('browser sends only ordered editorial tags and requests a matching optional origin on demand', async () => {
  const manifest = JSON.parse(await readFile(new URL('../extension/manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.version, '0.6.1');
  assert.deepEqual(manifest.optional_host_permissions, [host + '/*', 'http://127.0.0.1/*']);
  assert.deepEqual(curationPositions(8), [1, 4, 8]);
  assert.deepEqual(Object.keys(input.tracks[0]), ['moods', 'genres', 'scenes', 'energy']);
  assert.deepEqual(input.tracks.map(track => track.energy), ['low', 'medium', 'high']);
  let permissionChecked = false;
  const result = await requestCuration('local', input, {
    permissions: { request: async value => {
      assert.deepEqual(value, { origins: ['http://127.0.0.1/*'] });
      permissionChecked = true;
      return true;
    } },
    fetcher: async (url, options) => {
      assert.ok(permissionChecked);
      assert.equal(url, 'http://127.0.0.1:8787' + curationPath);
      assert.equal(options.credentials, 'omit');
      assert.equal(options.headers['X-Indie-Curation'], curationProtocol);
      assert.deepEqual(JSON.parse(options.body), input);
      return Response.json({ ok: true, source: 'ai', provider: 'groq', text });
    }
  });
  assert.deepEqual(result, { provider: 'groq', text });
  let sent = false;
  await assert.rejects(requestCuration('cloud', input, {
    permissions: { request: async () => false },
    fetcher: async () => { sent = true; }
  }), /未授予/);
  assert.equal(sent, false);
});

test('extension deployment targets its own Worker and serves only the curation API', async () => {
  const config = JSON.parse(await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  const workflow = await readFile(new URL('../.github/workflows/deploy-curator.yml', import.meta.url), 'utf8');
  assert.equal(config.name, 'indie-music-savior-extension');
  assert.equal(config.main, 'worker/extension.mjs');
  assert.ok(workflow.includes(new URL(host).origin));
  assert.match(workflow, /wrangler deploy --secrets-file/);
  assert.equal((await worker.fetch(new Request(host + '/status'), env)).status, 404);
  assert.equal((await worker.fetch(new Request(host + '/recommend'), env)).status, 404);
  assert.equal((await worker.fetch(new Request(host + curationPath), env)).status, 405);
});

test('curation route builds one Groq request with sanitized tags, ordered positions and context', async t => {
  const reordered = [input.tracks[2], input.tracks[0], input.tracks[1]];
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/responses');
    assert.equal(options.headers.Authorization, 'Bearer test-key');
    const request = JSON.parse(options.body);
    assert.match(request.input[0].content, /繁體中文/);
    const data = JSON.parse(request.input[1].content);
    assert.deepEqual(data, {
      mood, flow: 'rise', stagePositions: { opening: 1, transition: 2, ending: 3 },
      tracks: reordered.map((tags, index) => ({ position: index + 1, ...tags }))
    });
    assert.deepEqual(request.text.format.schema.required, ['opening', 'transition', 'ending']);
    assert.equal(request.text.format.strict, true);
    return Response.json({ output: [{ content: [{ type: 'output_text', text: JSON.stringify(text) }] }] });
  });
  const response = await worker.fetch(call({
    ...input, tracks: reordered.map(tags => ({ ...tags, title: '本機曲名', artist: '本機演出者', spotify_id: 'x', scenes: ['night', '無效'] }))
  }), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  assert.deepEqual(await response.json(), { ok: true, source: 'ai', provider: 'groq', text });
  assert.equal(mock.mock.callCount(), 1);
});

test('invalid, oversized, disabled and rate-limited requests do not invoke the model', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => { throw new Error('unexpected provider call'); });
  const preflight = await worker.fetch(new Request(host + curationPath, { method: 'OPTIONS', headers: { origin } }), env);
  assert.equal(preflight.status, 204);
  assert.match(preflight.headers.get('access-control-allow-headers'), /X-Indie-Curation/);
  assert.equal((await worker.fetch(call(input, { origin: 'https://example.invalid' }), env)).status, 403);
  assert.equal((await worker.fetch(call(input, { 'x-indie-curation': '' }), env)).status, 400);
  assert.equal((await worker.fetch(call({ ...input, tracks: input.tracks.slice(1) }), env)).status, 400);
  assert.equal((await worker.fetch(call({ ...input, padding: '字'.repeat(2000) }), env)).status, 413);
  assert.equal((await worker.fetch(call(), { ...env, ENABLE_EXTENSION_CURATOR: 'false' })).status, 503);
  assert.equal((await worker.fetch(call(), { ...env, GROQ_API_KEY: '' })).status, 503);
  for (const key of ['CURATION_IP_LIMITER', 'CURATION_GLOBAL_LIMITER']) {
    const throttled = await worker.fetch(call(), { ...env, [key]: deny });
    assert.equal(throttled.status, 429);
    assert.equal(throttled.headers.get('retry-after'), '60');
  }
  assert.equal(mock.mock.callCount(), 0);
});

test('missing stages never become AI output and cloud errors remain distinct from offline text', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({
    output: [{ content: [{ type: 'output_text', text: JSON.stringify({ opening: text.opening }) }] }]
  }));
  const response = await worker.fetch(call(), env);
  assert.equal(response.status, 502);
  assert.equal(mock.mock.callCount(), 1);
  for (const [status, message] of [[404, /尚未啟用/], [429, /上限/], [502, /暫時無法生成/], [200, /不完整/]]) {
    await assert.rejects(requestCuration('cloud', input, {
      permissions: { request: async () => true },
      fetcher: async () => Response.json({ ok: true, source: 'rules', text }, { status })
    }), message);
  }
});
