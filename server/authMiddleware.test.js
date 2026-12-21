const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const authenticateToken = require('./authMiddleware');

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

async function withSecret(secret, callback) {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;

  try {
    await callback();
  } finally {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  }
}

test('middleware rejects a missing token', () => {
  const response = createResponse();
  let nextCalled = false;

  authenticateToken({ headers: {} }, response, () => {
    nextCalled = true;
  });

  assert.equal(response.statusCode, 401);
  assert.equal(nextCalled, false);
});

test('middleware rejects invalid bearer tokens', async () => {
  await withSecret(crypto.randomBytes(32).toString('hex'), async () => {
    const response = createResponse();
    let nextCalled = false;

    authenticateToken({
      headers: { authorization: 'Bearer invalid-token' }
    }, response, () => {
      nextCalled = true;
    });

    assert.equal(response.statusCode, 401);
    assert.equal(nextCalled, false);
  });
});

test('middleware verifies the token and attaches the user ID', async () => {
  const secret = crypto.randomBytes(32).toString('hex');

  await withSecret(secret, async () => {
    const token = jwt.sign({ userId: 23 }, secret);
    const response = createResponse();
    const req = { headers: { authorization: `Bearer ${token}` } };
    let nextCalled = false;

    authenticateToken(req, response, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.userId, 23);
  });
});
