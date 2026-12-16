import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const base = process.env.TEST_API_URL || 'http://127.0.0.1:3001';
async function call(path, method = 'GET', body, token) {
  const response = await fetch(base + '/api' + path, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? body instanceof FormData ? body : JSON.stringify(body) : undefined,
  });
  return { status: response.status, body: await response.json() };
}

test('account, settings, items and image storage', async () => {
  const username = `test_${Date.now()}`;
  const registered = await call('/register', 'POST', { username, password: 'test-password-123', nickname: '测试' });
  assert.equal(registered.status, 200);
  const token = registered.body.data.token;
  assert.ok(token);
  const login = await call('/login', 'POST', { username, password: 'test-password-123' });
  assert.equal(login.status, 200);
  assert.equal((await call('/items')).status, 401);

  assert.equal((await call('/settings', 'PATCH', { themeId: 'blue' }, token)).status, 200);
  const changed = await call('/settings', 'PATCH', { defaultRemindDays: 12 }, token);
  assert.equal(changed.body.data.themeId, 'blue');
  assert.equal(changed.body.data.defaultRemindDays, 12);

  const form = new FormData();
  form.set('file', new Blob([Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' }), 'x.png');
  const uploaded = await call('/files', 'POST', form, token);
  assert.equal(uploaded.status, 200);
  const url = uploaded.body.data.url;
  assert.equal((await fetch(url)).status, 200);

  const item = { name: '牛奶', categoryId: 'dairy', expiryDate: '2030-01-01', remindDays: 7, note: '', photos: [url] };
  assert.equal((await call('/items/test-item', 'PUT', item, token)).status, 200);
  assert.equal((await call('/items', 'GET', undefined, token)).body.data.length, 1);
  assert.equal((await call('/items/test-item', 'GET', undefined, token)).body.data.photos[0], url);
  const another = await call('/register', 'POST', { username: `${username}_other`, password: 'test-password-123', nickname: '二号' });
  const otherToken = another.body.data.token;
  assert.equal((await call('/items/test-item', 'GET', undefined, otherToken)).body.data, null);
  assert.equal((await call('/items/other', 'PUT', item, otherToken)).status, 400);
  assert.equal((await call('/ocr/recognize', 'POST', { photoUrl: url }, otherToken)).status, 404);
  assert.equal((await call('/files/' + url.split('/').at(-1), 'DELETE', undefined, token)).status, 409);
  assert.equal((await call('/items/test-item', 'DELETE', undefined, token)).status, 200);
  assert.equal((await fetch(url)).status, 404);

  if (process.env.OCR_TEST_IMAGE) {
    const image = new FormData();
    image.set('file', new Blob([await readFile(process.env.OCR_TEST_IMAGE)], { type: 'image/png' }), 'sample.png');
    const photo = await call('/files', 'POST', image, token);
    assert.equal(photo.status, 200);
    const recognized = await call('/ocr/recognize', 'POST', { photoUrl: photo.body.data.url }, token);
    assert.equal(recognized.status, 200, recognized.body.message);
    assert.equal(recognized.body.data.name, '纯牛奶');
    assert.equal(recognized.body.data.expiryDate, '2027-01-15');
  }

});
