const assert = require('node:assert/strict');
const { test } = require('node:test');

const origin = 'https://guild.example.test';
const admin = 'teacher-one@example.test';
const second = 'teacher-two@example.test';
const projectId = 'teacher-test-project';
const names = {
  TEACHER_ORIGIN: origin,
  TEACHER_SESSION_SECRET: 'local-test-session-signing-material-only',
  TEACHER_FIREBASE_PROJECT_ID: projectId,
  TEACHER_FIREBASE_API_KEY: 'test-browser-api-key',
  TEACHER_FIREBASE_APP_ID: 'test-web-app-id',
  TEACHER_ADMIN_EMAILS: `${admin},${second}`,
  TEACHER_GITHUB_TOKEN: 'test-github-credential',
};
const get = name => names[name];
const future = import('../netlify/functions/teacher.mjs');
const target = action => `${origin}/api/teacher/${action}`;
const upstreamNever = () => assert.fail('The request must not reach GitHub');
const cookieValue = (response, key) => response.headers.getSetCookie().find(cookie => cookie.startsWith(`${key}=`))?.split(';')[0];
const jwtFixture = import('jose').then(async jose => {
  const { privateKey, publicKey } = await jose.generateKeyPair('RS256', { extractable: true });
  const jwk = await jose.exportJWK(publicKey);
  return { privateKey, SignJWT: jose.SignJWT, keys: jose.createLocalJWKSet({ keys: [{ ...jwk, kid: 'firebase-fixture' }] }) };
});

async function login(email, verified, { project = projectId, provider = 'google.com', expires = '5m' } = {}) {
  const { handleTeacher } = await future;
  const { privateKey, SignJWT, keys } = await jwtFixture;
  const token = await new SignJWT({ email, email_verified: verified, firebase: { sign_in_provider: provider }, auth_time: Math.floor(Date.now() / 1000) })
    .setProtectedHeader({ alg: 'RS256', kid: 'firebase-fixture' })
    .setIssuer(`https://securetoken.google.com/${project}`).setAudience(project).setSubject('firebase-user-id')
    .setIssuedAt().setExpirationTime(expires).sign(privateKey);
  const request = new Request(target('login'), { method: 'POST', headers: { Origin: origin, Authorization: `Bearer ${token}` } });
  const result = await handleTeacher(request, get, upstreamNever, keys);
  return { token, session: cookieValue(result, 'teacher_firebase_session'), response: result };
}

test('同分頁回呼核對瀏覽器、state 和管理員身分，再建立老師工作階段', async () => {
  const { handleTeacher } = await future;
  const { keys } = await jwtFixture;
  const { token } = await login(admin, true);
  const start = new Request(target('start'), { method: 'POST', headers: { Origin: origin } });
  const started = await handleTeacher(start, get, async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.continueUri, target('callback'));
    assert.equal(body.authFlowType, 'CODE_FLOW');
    return Response.json({ authUri: 'https://accounts.google.com/o/oauth2/auth?state=expected', sessionId: 'fixture-session' });
  });
  assert.equal(started.status, 303);
  const flow = cookieValue(started, 'teacher_google_flow');
  const callback = (state, cookie) => new Request(target('callback') + '?code=fixture&state=' + state, { headers: { Cookie: cookie } });
  for (const req of [callback('wrong', flow), callback('expected', ''), callback('expected', flow + 'x')]) {
    const rejected = await handleTeacher(req, get, upstreamNever, keys);
    assert.equal(rejected.headers.get('Location'), '/?teacherError=expired#teacher-tools');
    assert.equal(cookieValue(rejected, 'teacher_firebase_session'), undefined);
  }
  const cancelled = new Request(target('callback') + '?error=access_denied&state=expected', { headers: { Cookie: flow } });
  const cancelResponse = await handleTeacher(cancelled, get, upstreamNever, keys);
  assert.equal(cancelResponse.headers.get('Location'), '/?teacherError=cancelled#teacher-tools');
  assert.match(cancelResponse.headers.getSetCookie()[0], /Max-Age=0/);
  const accepted = await handleTeacher(callback('expected', flow), get, async (_url, options) => {
    assert.equal(JSON.parse(options.body).sessionId, 'fixture-session');
    assert.equal(JSON.parse(options.body).requestUri, target('callback') + '?code=fixture&state=expected');
    return Response.json({ idToken: token });
  }, keys);
  assert.equal(accepted.headers.get('Location'), '/#teacher-tools');
  const cookie = cookieValue(accepted, 'teacher_firebase_session');
  assert.ok(cookie);
  const session = await handleTeacher(new Request(target('session'), { headers: { Cookie: cookie } }), get);
  assert.equal((await session.json()).signedIn, true);
});

test('Firebase 驗證正確專案、Google 提供者、期限與兩位管理員', async () => {
  const { handleTeacher } = await future;
  for (const email of [admin, second]) {
    const { session, response } = await login(email, true);
    assert.equal(response.status, 200);
    assert.match(response.headers.getSetCookie()[0], /HttpOnly; SameSite=Lax; Max-Age=\d+; Secure/);
    const request = new Request(target('session'), { headers: { Cookie: session } });
    assert.equal((await (await handleTeacher(request, get, upstreamNever)).json()).signedIn, true);
    const revoked = name => name === 'TEACHER_ADMIN_EMAILS' ? 'someone-else@example.test' : get(name);
    assert.equal((await (await handleTeacher(request, revoked, upstreamNever)).json()).signedIn, false);
  }
  for (const [email, verified, options] of [[admin, false], ['unlisted@example.test', true], [admin, true, { provider: 'password' }],
    [admin, true, { project: 'another-test-project' }], [admin, true, { expires: '1s ago' }]]) {
    const { session, response } = await login(email, verified, options);
    assert.equal(response.status, 403);
    assert.equal(session, undefined);
  }
});

test('公開登入設定不含密鑰，未登入、偽造 Cookie 與跨來源寫入皆遭拒絕', async () => {
  const { handleTeacher } = await future;
  const sessionStatus = await handleTeacher(new Request(target('session')), get, upstreamNever);
  assert.deepEqual(await sessionStatus.json(), { signedIn: false,
    firebase: { projectId, apiKey: names.TEACHER_FIREBASE_API_KEY, appId: names.TEACHER_FIREBASE_APP_ID, authDomain: `${projectId}.firebaseapp.com` } });
  for (const method of ['GET', 'POST', 'DELETE']) {
    const bad = new Request(target('materials'), { method, headers: { Cookie: 'teacher_firebase_session=bogus.signature', Origin: origin } });
    assert.equal((await handleTeacher(bad, get, upstreamNever)).status, 401);
  }
  const { session } = await login(admin, true);
  const otherOrigin = new Request(target('materials'), { method: 'POST', headers: { Cookie: session, Origin: 'https://other.example.test' } });
  assert.equal((await handleTeacher(otherOrigin, get, upstreamNever)).status, 403);
  const logout = new Request(target('logout'), { method: 'POST', headers: { Cookie: session, Origin: origin } });
  assert.match((await handleTeacher(logout, get, upstreamNever)).headers.getSetCookie()[0], /teacher_firebase_session=;.*Max-Age=0/);
});

test('上傳只寫固定素材目錄，更新與刪除保留 SHA 檢查', async () => {
  const { handleTeacher } = await future;
  const { session } = await login(admin, true);
  const headers = { Origin: origin, Cookie: session, 'Content-Type': 'application/json' };
  const fileName = '素材 #1.sb3';
  const sha = 'a'.repeat(40);
  const write = (method, body) => new Request(target('materials'), { method, headers, body: JSON.stringify(body) });
  for (const name of ['../index.html', '.gitkeep']) {
    assert.equal((await handleTeacher(write('POST', { name, content: 'YQ==' }), get, upstreamNever)).status, 400);
  }
  const calls = [];
  const fetcher = async (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer test-github-credential');
    assert.match(url, /\/assets\/uploads\//);
    assert.ok(url.includes(encodeURIComponent(fileName)));
    calls.push(options.method || 'GET');
    if (!options.method) return Response.json({ type: 'file', sha });
    assert.equal(JSON.parse(options.body).sha, sha);
    assert.equal(JSON.parse(options.body).branch, 'main');
    return Response.json({});
  };
  assert.deepEqual(await (await handleTeacher(write('POST', { name: fileName, content: 'YQ==' }), get, fetcher)).json(), { message: '已更新' });
  assert.equal((await handleTeacher(write('DELETE', { name: fileName, sha }), get, fetcher)).status, 200);
  assert.deepEqual(calls, ['GET', 'PUT', 'DELETE']);
});
