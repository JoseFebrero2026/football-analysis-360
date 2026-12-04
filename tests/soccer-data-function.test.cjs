const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { stripTypeScriptTypes } = require('node:module');

const repoFile = path.resolve(__dirname, '../supabase/functions/soccer-data/index.ts');
const sourceFile = fs.existsSync(repoFile) ? repoFile : path.join(__dirname, 'index.ts');
const origin = 'https://josefebrero2026.github.io';
const secret = 'sd_SYNTHETIC_TEST_KEY_DO_NOT_USE';
const userToken = 'SYNTHETIC_USER_TOKEN_DO_NOT_USE';
const envDefaults = {
  SUPABASE_URL: 'https://synthetic-project.supabase.co',
  SUPABASE_ANON_KEY: 'SYNTHETIC_PUBLIC_KEY',
  API_FOOTBALL_ALLOWED_UID: 'synthetic-owner',
  SOCCER_DATA_KEY: secret,
};

function boot({ env = {}, auth, provider } = {}) {
  const values = { ...envDefaults, ...env };
  const calls = [];
  const logs = [];
  let handler;
  const context = {
    Deno: { env: { get: key => values[key] }, serve: fn => { handler = fn; } },
    Response, Request, Headers, URLSearchParams, URL, AbortSignal, AbortController,
    Error, TypeError, SyntaxError, DOMException,
    setTimeout, clearTimeout, TextEncoder,
    console: { error: (...args) => logs.push(args), warn: (...args) => logs.push(args), log: (...args) => logs.push(args) },
    fetch: async (url, options) => {
      calls.push({ url: String(url), options });
      if (String(url).includes('/auth/v1/user')) {
        return auth ? auth(url, options) : Response.json({ id: 'synthetic-owner' });
      }
      assert.match(String(url), /^https:\/\/api\.soccer-data\.co\/v1\/matches/);
      return provider ? provider(url, options) : Response.json({ data: [], meta: { total: 0 } }, { headers: { 'X-Daily-Quota-Remaining': '49' } });
    },
  };
  vm.runInNewContext(stripTypeScriptTypes(fs.readFileSync(sourceFile, 'utf8')), context, { filename: 'soccer-data/index.ts' });
  assert.equal(typeof handler, 'function');
  async function send({ body = { action: 'matches', club: 'goa' }, token = userToken, requestOrigin = origin, method = 'POST' } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (requestOrigin) headers.Origin = requestOrigin;
    const req = new Request('https://synthetic-project.supabase.co/functions/v1/soccer-data', { method, headers, ...(method === 'POST' ? { body: JSON.stringify(body) } : {}) });
    const response = await handler(req);
    const bodyText = await response.text();
    let data;
    try { data = bodyText ? JSON.parse(bodyText) : null; } catch { data = bodyText; }
    return { response, data, bodyText };
  }
  return { send, calls, logs };
}

function assertPrivate(result, logs, extras = []) {
  const text = JSON.stringify({ body: result.data, logs });
  for (const value of [secret, userToken, 'SYNTHETIC_PUBLIC_KEY', ...extras]) assert.equal(text.includes(value), false, 'Response/logs must not contain credentials or raw exception messages');
}

test('authenticated club request preserves contract and never follows redirects with credentials', async () => {
  const app = boot();
  const result = await app.send();
  assert.equal(result.response.status, 200);
  assert.equal(result.data.ok, true);
  assert.equal(result.data.source, 'Soccer Data');
  assert.equal(result.data.remaining, '49');
  assert.deepEqual(result.data.data, []);
  assert.equal(app.calls.length, 2);
  const provider = app.calls[1];
  assert.equal(new URL(provider.url).searchParams.get('team_id'), 'team_fecrpn4bt7zv');
  assert.equal(new Headers(provider.options.headers).get('X-Api-Key'), secret);
  assert.equal(provider.options.redirect, 'error');
  assert.equal(app.calls[0].options.redirect, 'error');
  assertPrivate(result, app.logs);
});

test('missing user session and other user are denied before provider calls', async () => {
  const missing = boot();
  const r1 = await missing.send({ token: '' });
  assert.equal(r1.response.status, 401);
  assert.equal(missing.calls.length, 0);
  const other = boot({ auth: () => Response.json({ id: 'another-owner' }) });
  const r2 = await other.send();
  assert.equal(r2.response.status, 403);
  assert.equal(other.calls.length, 1);
});

test('other browser origin is rejected and preflight makes no upstream call', async () => {
  const app = boot();
  assert.equal((await app.send({ requestOrigin: 'https://unrelated.example' })).response.status, 403);
  assert.equal((await app.send({ method: 'OPTIONS' })).response.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal(app.calls.length, 0);
});

test('invalid request body never reaches the provider', async () => {
  for (const body of [null, {}, { action: 'matches', club: 'unknown' }, { action: 'player-stats', match_id: '../not-a-match' }]) {
    const app = boot();
    const result = await app.send({ body });
    assert.equal(result.response.status, 400);
    assert.equal(app.calls.length, 1);
  }
});

test('public key map is supported and malformed configuration has a private diagnostic', async () => {
  const valid = boot({ env: { SUPABASE_ANON_KEY: undefined, SUPABASE_PUBLISHABLE_KEYS: '{"default":"SYNTHETIC_PUBLIC_KEY"}' } });
  assert.equal((await valid.send()).data.ok, true);
  const invalid = boot({ env: { SUPABASE_ANON_KEY: undefined, SUPABASE_PUBLISHABLE_KEYS: 'RAW_CONFIGURATION_MUST_STAY_PRIVATE' } });
  const result = await invalid.send();
  assert.equal(result.data.ok, false);
  assert.ok(result.data.code);
  assert.ok(result.data.stage);
  assert.equal(invalid.calls.length, 0);
  assertPrivate(result, invalid.logs, ['RAW_CONFIGURATION_MUST_STAY_PRIVATE']);
});

test('Auth timeout is differentiated from a provider timeout without exposing exception contents', async () => {
  const raw = 'PRIVATE_EXCEPTION_WITH_' + secret + '_' + userToken;
  const makeError = () => Object.assign(new Error(raw), { name: 'TimeoutError' });
  const auth = boot({ auth: () => { throw makeError(); } });
  const a = await auth.send();
  const provider = boot({ provider: () => { throw makeError(); } });
  const b = await provider.send();
  for (const [result, app] of [[a, auth], [b, provider]]) {
    assert.equal(result.data.ok, false);
    assert.ok(result.data.code);
    assert.ok(result.data.stage);
    assert.notEqual(result.data.error, 'No se pudo completar la consulta');
    assertPrivate(result, app.logs, [raw]);
  }
  assert.notEqual(a.data.code, b.data.code);
  assert.notEqual(a.data.stage, b.data.stage);
  assert.equal(a.data.kind, 'timeout');
  assert.equal(b.data.kind, 'timeout');
  assert.equal(auth.calls.length, 1);
  assert.equal(provider.calls.length, 2);
});

test('Auth response parse failure is safely distinguished from transport failure', async () => {
  const app = boot({ auth: () => new Response('PRIVATE_AUTH_BODY_' + userToken, { status: 200 }) });
  const result = await app.send();
  assert.equal(result.data.ok, false);
  assert.ok(result.data.code);
  assert.ok(result.data.stage);
  assert.equal(result.data.kind, 'invalid_json');
  assert.equal(app.calls.length, 1);
  assertPrivate(result, app.logs, ['PRIVATE_AUTH_BODY_']);
});

test('secret outer whitespace is normalized; internal newline is rejected before provider call', async () => {
  const clean = boot({ env: { SOCCER_DATA_KEY: '\n  ' + secret + '  \r\n' } });
  assert.equal((await clean.send()).data.ok, true);
  assert.equal(new Headers(clean.calls[1].options.headers).get('X-Api-Key'), secret);
  const bad = boot({ env: { SOCCER_DATA_KEY: 'sd_TEST\nPRIVATE_KEY_TAIL' } });
  const result = await bad.send();
  assert.equal(result.data.ok, false);
  assert.equal(bad.calls.length, 1);
  assertPrivate(result, bad.logs, ['PRIVATE_KEY_TAIL', 'sd_TEST']);
});

test('provider network/header/redirect exception reports only allowlisted diagnostic fields', async () => {
  const raw = 'private network detail ' + secret;
  const app = boot({ provider: () => { throw new TypeError(raw); } });
  const result = await app.send();
  assert.equal(result.data.ok, false);
  assert.ok(result.data.code);
  assert.ok(result.data.stage);
  assert.equal(result.data.kind, 'type_error');
  assertPrivate(result, app.logs, [raw]);
});

test('known provider rejections and remaining quota preserve their public error contract', async () => {
  for (const status of [401, 403, 404, 429]) {
    const app = boot({ provider: () => Response.json({ error: 'PRIVATE_PROVIDER_BODY_' + secret }, { status, headers: { 'X-Daily-Quota-Remaining': '3' } }) });
    const result = await app.send();
    assert.equal(result.data.ok, false);
    assert.equal(result.data.provider_status, status);
    assert.equal(result.data.remaining, '3');
    assertPrivate(result, app.logs, ['PRIVATE_PROVIDER_BODY_']);
  }
});

test('provider invalid response has a bounded public message and no raw body', async () => {
  const app = boot({ provider: () => new Response('PRIVATE_PROVIDER_BODY_' + secret, { status: 200 }) });
  const result = await app.send();
  assert.equal(result.data.ok, false);
  assertPrivate(result, app.logs, ['PRIVATE_PROVIDER_BODY_']);
});

test('repeat request throttle prevents a second provider call', async () => {
  const app = boot();
  assert.equal((await app.send()).data.ok, true);
  const again = await app.send();
  assert.equal(again.data.ok, false);
  assert.match(again.data.error, /siete segundos/);
  assert.equal(app.calls.filter(c => !c.url.includes('/auth/v1/user')).length, 1);
});
