import assert from 'node:assert/strict';
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3104';
// Smoke test of a built instance with bookings closed (BOOKINGS_ENABLED=false, no Stripe keys), as in production today.
for (const path of ['/', '/casa', '/mapa', '/tradicoes', '/sobre-nos', '/reservas', '/termos', '/privacidade']) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
  await response.arrayBuffer();
  console.log('OK', path);
}
for (const [path, target] of [['/onde-estamos', '/mapa'], ['/contactos', '/sobre-nos#contactos'], ['/casas/poente', '/reservas'], ['/index.html', '/']]) {
  const response = await fetch(base + path, { redirect: 'manual' });
  assert.equal(response.status, 301, path); assert.equal(response.headers.get('location'), target, path);
}
assert.equal((await fetch(base + '/nao-existe-auditoria')).status, 404);
const post = (path, body, headers = {}) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
// Closed booking flow: no rooms, prices, checkout, status or result pages.
assert.equal((await fetch(base + '/api/pms/rooms?house=poente')).status, 404);
assert.equal((await post('/api/pms/quote', { stay: {} })).status, 404);
assert.equal((await post('/api/pms/checkout', {})).status, 404);
assert.equal((await fetch(base + '/api/pms/status?id=invalid')).status, 404);
for (const path of ['/reserva/resultado', '/reserva/cancelada']) assert.equal((await fetch(base + path)).status, 404, path);
assert.equal((await post('/api/pms/stripe-webhook', {})).status, 400);
assert.equal((await post('/api/contact', {})).status, 400);
console.log('OK closed booking flow, unsigned webhook, invalid contact');
const admin = await fetch(base + '/admin', { redirect: 'manual' });
assert.equal(admin.status, 302);
assert.equal(admin.headers.get('location'), '/admin/login');
assert.equal(admin.headers.get('cache-control'), 'no-store');
assert.equal((await fetch(base + '/admin/login')).status, 200);
for(const path of ['/admin/recover','/admin/reset-password']) {
  const response=await fetch(base+path);assert.equal(response.status,200);
  assert.equal(response.headers.get('referrer-policy'),'no-referrer');
}
assert.equal((await fetch(base + '/api/admin/configuration')).status, 410);
assert.equal((await post('/api/admin/configuration', {}, { origin: 'https://attacker.example' })).status, 410);
assert.equal((await fetch(base + '/api/admin/operations?view=summary')).status,401);
assert.equal((await post('/api/admin/operations', {}, {origin:'https://attacker.example'})).status,403);
for (const path of ['/admin/history','/admin/sessions','/admin/calendar','/admin/reservations','/admin/finance']) {
  const response = await fetch(base + path, {redirect:'manual'});
  assert.equal(response.status,302); assert.equal(response.headers.get('location'),'/admin/login');
}
for (const path of ['/api/admin/history','/api/admin/sessions']) {
  const response = await fetch(base + path);
  assert.equal(response.status,401); assert.equal(response.headers.get('cache-control'),'no-store');
}
assert.equal((await post('/api/admin/sessions', {id:'test'}, {origin:'https://attacker.example'})).status,403);
console.log('OK admin redirect, login, anonymous API rejection, foreign Origin rejection');
