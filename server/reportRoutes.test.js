const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');
const test = require('node:test');
const reportRoutes = require('./reportRoutes');

let server;
let baseUrl;

test.before(async () => {
  const app = express();
  app.use('/api/reports', reportRoutes);
  server = app.listen(0);
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) {
    server.close();
    await once(server, 'close');
  }
});

for (const path of [
  '/api/reports/daily?date=2026-12-21',
  '/api/reports/current-month',
  '/api/reports/previous-month'
]) {
  test(`${path} requires authentication`, async () => {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 401);
  });
}
