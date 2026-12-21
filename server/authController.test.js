const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('./db');
const { register, login } = require('./authController');

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

async function withMockedQuery(query, callback) {
  const originalQuery = pool.query;
  pool.query = query;

  try {
    await callback();
  } finally {
    pool.query = originalQuery;
  }
}

test('registration requires name, email, and password', async () => {
  let queryCalled = false;

  await withMockedQuery(async () => {
    queryCalled = true;
  }, async () => {
    const response = createResponse();
    await register({ body: { email: 'user@example.com', password: 'pass' } }, response);

    assert.equal(response.statusCode, 400);
    assert.equal(queryCalled, false);
  });
});

test('registration hashes passwords and excludes them from its response', async () => {
  const password = 'Test-Only-Password';
  const queries = [];

  await withMockedQuery(async (sql, values) => {
    queries.push({ sql, values });
    if (sql.startsWith('SELECT')) {
      return { rowCount: 0, rows: [] };
    }
    return {
      rowCount: 1,
      rows: [{ id: 7, name: 'Test User', email: 'user@example.com', created_at: new Date() }]
    };
  }, async () => {
    const response = createResponse();
    await register({
      body: { name: ' Test User ', email: ' USER@example.com ', password }
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(queries.length, 2);
    assert.match(queries[1].sql, /\$1, \$2, \$3/);
    assert.equal(queries[1].values[0], 'Test User');
    assert.equal(queries[1].values[1], 'user@example.com');
    assert.notEqual(queries[1].values[2], password);
    assert.equal(await bcrypt.compare(password, queries[1].values[2]), true);
    assert.equal(Object.hasOwn(response.body.user, 'password'), false);
    assert.equal(Object.hasOwn(response.body.user, 'passwordHash'), false);
    assert.equal(JSON.stringify(response.body).includes(queries[1].values[2]), false);
  });
});

test('registration returns conflict when the email already exists', async () => {
  await withMockedQuery(async () => ({
    rowCount: 1,
    rows: [{ id: 7 }]
  }), async () => {
    const response = createResponse();
    await register({
      body: { name: 'Test User', email: 'user@example.com', password: 'pass' }
    }, response);

    assert.equal(response.statusCode, 409);
  });
});

test('login compares the password and returns a JWT without a password hash', async () => {
  const password = 'Test-Only-Password';
  const passwordHash = await bcrypt.hash(password, 10);
  const jwtSecret = crypto.randomBytes(32).toString('hex');
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = jwtSecret;

  try {
    await withMockedQuery(async () => ({
      rowCount: 1,
      rows: [{
        id: 7,
        name: 'Test User',
        email: 'user@example.com',
        password: passwordHash
      }]
    }), async () => {
      const response = createResponse();
      await login({
        body: { email: 'USER@example.com', password }
      }, response);

      assert.equal(response.statusCode, 200);
      assert.equal(jwt.verify(response.body.token, jwtSecret).userId, 7);
      assert.equal(Object.hasOwn(response.body.user, 'password'), false);
      assert.equal(Object.hasOwn(response.body.user, 'passwordHash'), false);
      assert.equal(JSON.stringify(response.body).includes(passwordHash), false);
    });
  } finally {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  }
});

test('login rejects an incorrect password', async () => {
  const passwordHash = await bcrypt.hash('correct-password', 10);

  await withMockedQuery(async () => ({
    rowCount: 1,
    rows: [{
      id: 7,
      name: 'Test User',
      email: 'user@example.com',
      password: passwordHash
    }]
  }), async () => {
    const response = createResponse();
    await login({
      body: { email: 'user@example.com', password: 'incorrect-password' }
    }, response);

    assert.equal(response.statusCode, 401);
  });
});
