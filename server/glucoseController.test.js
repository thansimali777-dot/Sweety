const assert = require('node:assert/strict');
const test = require('node:test');
const pool = require('./db');
const {
  createReading,
  getReadings,
  getReading,
  updateReading,
  deleteReading
} = require('./glucoseController');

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

function validReading() {
  return {
    glucose_value: 110,
    reading_slot: 'before_breakfast',
    reading_date: new Date().toISOString().slice(0, 10)
  };
}

test('create rejects invalid glucose values and future dates before querying', async () => {
  let queryCalled = false;

  await withMockedQuery(async () => {
    queryCalled = true;
  }, async () => {
    const invalidValueResponse = createResponse();
    await createReading({
      userId: 12,
      body: { ...validReading(), glucose_value: 40.5 }
    }, invalidValueResponse);

    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const futureDateResponse = createResponse();
    await createReading({
      userId: 12,
      body: { ...validReading(), reading_date: futureDate }
    }, futureDateResponse);

    const invalidSlotResponse = createResponse();
    await createReading({
      userId: 12,
      body: { ...validReading(), reading_slot: 'at_lunch' }
    }, invalidSlotResponse);

    const invalidDateResponse = createResponse();
    await createReading({
      userId: 12,
      body: { ...validReading(), reading_date: '2026-02-30' }
    }, invalidDateResponse);

    assert.equal(invalidValueResponse.statusCode, 400);
    assert.equal(futureDateResponse.statusCode, 400);
    assert.equal(invalidSlotResponse.statusCode, 400);
    assert.equal(invalidDateResponse.statusCode, 400);
    assert.equal(queryCalled, false);
  });
});

test('create uses the authenticated user ID in parameterized queries', async () => {
  const queries = [];

  await withMockedQuery(async (sql, values) => {
    queries.push({ sql, values });
    if (sql.includes('COUNT(*)')) {
      return { rowCount: 1, rows: [{ reading_count: '3' }] };
    }
    if (sql.startsWith('INSERT')) {
      return {
        rowCount: 1,
        rows: [{ id: 31, glucose_value: 110, reading_slot: 'before_breakfast' }]
      };
    }
    return { rowCount: 0, rows: [] };
  }, async () => {
    const response = createResponse();
    await createReading({ userId: 12, body: validReading() }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(queries.length, 3);
    assert.match(queries[2].sql, /\$1, \$2, \$3, \$4/);
    assert.equal(queries[2].values[0], 12);
  });
});

test('create rejects duplicate readings and the daily limit', async () => {
  await withMockedQuery(async (sql) => {
    if (sql.startsWith('SELECT id')) {
      return { rowCount: 1, rows: [{ id: 31 }] };
    }
    throw new Error('Unexpected query');
  }, async () => {
    const response = createResponse();
    await createReading({ userId: 12, body: validReading() }, response);
    assert.equal(response.statusCode, 409);
  });

  await withMockedQuery(async (sql) => {
    if (sql.includes('COUNT(*)')) {
      return { rowCount: 1, rows: [{ reading_count: '4' }] };
    }
    return { rowCount: 0, rows: [] };
  }, async () => {
    const response = createResponse();
    await createReading({ userId: 12, body: validReading() }, response);
    assert.equal(response.statusCode, 400);
  });
});

test('get readings is scoped to the authenticated user', async () => {
  await withMockedQuery(async (sql, values) => {
    assert.match(sql, /WHERE user_id = \$1/);
    assert.deepEqual(values, [12]);
    return { rowCount: 0, rows: [] };
  }, async () => {
    const response = createResponse();
    await getReadings({ userId: 12 }, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body.readings, []);
  });
});

test('get one reading does not return another user’s record', async () => {
  await withMockedQuery(async (sql, values) => {
    assert.match(sql, /WHERE id = \$1 AND user_id = \$2/);
    assert.deepEqual(values, [31, 12]);
    return { rowCount: 0, rows: [] };
  }, async () => {
    const response = createResponse();
    await getReading({ userId: 12, params: { id: '31' } }, response);
    assert.equal(response.statusCode, 404);
  });
});

test('update scopes ownership and sets updated_at', async () => {
  const queries = [];

  await withMockedQuery(async (sql, values) => {
    queries.push({ sql, values });
    if (sql.includes('WHERE id = $1 AND user_id = $2')) {
      return { rowCount: 1, rows: [{ id: 31 }] };
    }
    if (sql.startsWith('UPDATE')) {
      return { rowCount: 1, rows: [{ id: 31 }] };
    }
    if (sql.includes('COUNT(*)')) {
      return { rowCount: 1, rows: [{ reading_count: '3' }] };
    }
    return { rowCount: 0, rows: [] };
  }, async () => {
    const response = createResponse();
    await updateReading({
      userId: 12,
      params: { id: '31' },
      body: { ...validReading(), glucose_value: 125 }
    }, response);

    const updateQuery = queries.find(({ sql }) => sql.startsWith('UPDATE'));
    assert.equal(response.statusCode, 200);
    assert.match(updateQuery.sql, /updated_at = CURRENT_TIMESTAMP/);
    assert.match(updateQuery.sql, /WHERE id = \$4 AND user_id = \$5/);
    assert.deepEqual(updateQuery.values.slice(3), [31, 12]);
  });
});

test('delete scopes the operation to the authenticated user', async () => {
  await withMockedQuery(async (sql, values) => {
    assert.match(sql, /DELETE FROM glucose_readings WHERE id = \$1 AND user_id = \$2/);
    assert.deepEqual(values, [31, 12]);
    return { rowCount: 0, rows: [] };
  }, async () => {
    const response = createResponse();
    await deleteReading({ userId: 12, params: { id: '31' } }, response);
    assert.equal(response.statusCode, 404);
  });
});
