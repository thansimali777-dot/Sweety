const pool = require('./db');

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value
  );
}

async function sendReport(req, res, dateCondition, additionalValues = []) {
  const values = [req.userId, ...additionalValues];

  try {
    const readings = await pool.query(
      `SELECT reading_date, reading_slot, glucose_value
       FROM glucose_readings
       WHERE user_id = $1 AND ${dateCondition}
       ORDER BY reading_date ASC, reading_slot ASC`,
      values
    );

    const summary = await pool.query(
      `SELECT MIN(glucose_value) AS minimum,
              MAX(glucose_value) AS maximum,
              ROUND(AVG(glucose_value)::numeric, 1) AS average,
              COUNT(*)::integer AS reading_count
       FROM glucose_readings
       WHERE user_id = $1 AND ${dateCondition}`,
      values
    );

    const totals = summary.rows[0];

    return res.json({
      success: true,
      minimum: totals.minimum === null ? null : Number(totals.minimum),
      maximum: totals.maximum === null ? null : Number(totals.maximum),
      average: totals.average === null ? null : Number(totals.average),
      count: Number(totals.reading_count),
      readings: readings.rows
    });
  } catch (error) {
    console.error(`Generating report failed (${error.code || error.name || 'unknown error'}).`);
    return res.status(500).json({
      success: false,
      message: 'Could not generate report.'
    });
  }
}

async function getDailyReport(req, res) {
  const { date } = req.query || {};

  if (!isValidDate(date)) {
    return res.status(400).json({
      success: false,
      message: 'A valid date in YYYY-MM-DD format is required.'
    });
  }

  return sendReport(req, res, 'reading_date = $2', [date]);
}

async function getCurrentMonthReport(req, res) {
  return sendReport(
    req,
    res,
    `reading_date >= date_trunc('month', CURRENT_DATE)::date
     AND reading_date <= CURRENT_DATE`
  );
}

async function getPreviousMonthReport(req, res) {
  return sendReport(
    req,
    res,
    `reading_date >= (date_trunc('month', CURRENT_DATE) - INTERVAL '1 month')::date
     AND reading_date < date_trunc('month', CURRENT_DATE)::date`
  );
}

module.exports = {
  getDailyReport,
  getCurrentMonthReport,
  getPreviousMonthReport
};
