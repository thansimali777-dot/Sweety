const assert = require('node:assert/strict');
const test = require('node:test');
const pool = require('./db');
const {
  getDailyReport,
  getCurrentMonthReport,
  getPreviousMonthReport
} = require('./reportController');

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

function mockReportQueries(readings, summary, queryLog) {
  return async (sql, values) => {
    queryLog.push({ sql, values });
    assert.match(sql, /WHERE user_id = \$1/);
    if (sql.startsWith('SELECT reading_date')) {
      return { rowCount: readings.length, rows: readings };
    }
    return { rowCount: 1, rows: [summary] };
  };
}

const sampleReadings = [
  {
    reading_date: '2026-12-21',
    reading_slot: 'before_breakfast',
    glucose_value: 80
  },
  {
    reading_date: '2026-12-21',
    reading_slot: 'after_breakfast',
    glucose_value: 145
  }
];

const sampleSummary = {
  minimum: 80,
  maximum: 145,
  average: '112.5',
  reading_count: 2
};

const emptySummary = {
  minimum: null,
  maximum: null,
  average: null,
  reading_count: 0
};

test('daily report validates the requested date', async () => {
  let queryCalled = false;

  await withMockedQuery(async () => {
    queryCalled = true;
  }, async () => {
    for (const date of [undefined, '2026-02-30', '12-21-2026', ['2026-12-21']]) {
      const response = createResponse();
      await getDailyReport({ userId: 8, query: { date } }, response);
      assert.equal(response.statusCode, 400);
    }

    assert.equal(queryCalled, false);
  });
});

test('daily report returns rounded statistics and only the requested user’s readings', async () => {
  const queries = [];

  await withMockedQuery(
    mockReportQueries(sampleReadings, sampleSummary, queries),
    async () => {
      const response = createResponse();
      await getDailyReport({
        userId: 8,
        query: { date: '2026-12-21' }
      }, response);

      assert.equal(response.statusCode, 200);
      assert.equal(response.body.average, 112.5);
      assert.equal(response.body.count, 2);
      assert.deepEqual(response.body.readings, sampleReadings);
      assert.deepEqual(queries[0].values, [8, '2026-12-21']);
      assert.match(queries[0].sql, /reading_date = \$2/);
      assert.match(queries[1].sql, /ROUND\(AVG\(glucose_value\)::numeric, 1\)/);
    }
  );
});

test('daily report returns null statistics and no readings when empty', async () => {
  const queries = [];

  await withMockedQuery(
    mockReportQueries([], emptySummary, queries),
    async () => {
      const response = createResponse();
      await getDailyReport({
        userId: 8,
        query: { date: '2026-12-21' }
      }, response);

      assert.deepEqual(
        {
          minimum: response.body.minimum,
          maximum: response.body.maximum,
          average: response.body.average,
          count: response.body.count,
          readings: response.body.readings
        },
        { minimum: null, maximum: null, average: null, count: 0, readings: [] }
      );
      assert.deepEqual(queries[0].values, [8, '2026-12-21']);
    }
  );
});

test('current-month report uses the current month range and user ID', async () => {
  const queries = [];

  await withMockedQuery(
    mockReportQueries(sampleReadings, sampleSummary, queries),
    async () => {
      const response = createResponse();
      await getCurrentMonthReport({ userId: 9 }, response);

      assert.equal(response.statusCode, 200);
      assert.equal(response.body.count, 2);
      assert.match(queries[0].sql, /date_trunc\('month', CURRENT_DATE\)/);
      assert.match(queries[0].sql, /reading_date <= CURRENT_DATE/);
      assert.deepEqual(queries[0].values, [9]);
      assert.deepEqual(queries[1].values, [9]);
    }
  );
});

test('current-month report handles empty results', async () => {
  const queries = [];

  await withMockedQuery(
    mockReportQueries([], emptySummary, queries),
    async () => {
      const response = createResponse();
      await getCurrentMonthReport({ userId: 9 }, response);

      assert.equal(response.body.count, 0);
      assert.equal(response.body.minimum, null);
      assert.equal(response.body.maximum, null);
      assert.equal(response.body.average, null);
      assert.deepEqual(response.body.readings, []);
      assert.deepEqual(queries[0].values, [9]);
    }
  );
});

test('previous-month report uses the complete previous calendar month', async () => {
  const queries = [];

  await withMockedQuery(
    mockReportQueries(sampleReadings, sampleSummary, queries),
    async () => {
      const response = createResponse();
      await getPreviousMonthReport({ userId: 10 }, response);

      assert.equal(response.statusCode, 200);
      assert.equal(response.body.count, 2);
      assert.match(queries[0].sql, /date_trunc\('month', CURRENT_DATE\) - INTERVAL '1 month'/);
      assert.match(queries[0].sql, /reading_date < date_trunc\('month', CURRENT_DATE\)/);
      assert.deepEqual(queries[0].values, [10]);
      assert.deepEqual(queries[1].values, [10]);
    }
  );
});

test('previous-month report handles empty results', async () => {
  const queries = [];

  await withMockedQuery(
    mockReportQueries([], emptySummary, queries),
    async () => {
      const response = createResponse();
      await getPreviousMonthReport({ userId: 10 }, response);

      assert.equal(response.body.count, 0);
      assert.equal(response.body.minimum, null);
      assert.equal(response.body.maximum, null);
      assert.equal(response.body.average, null);
      assert.deepEqual(response.body.readings, []);
      assert.deepEqual(queries[0].values, [10]);
    }
  );
});
