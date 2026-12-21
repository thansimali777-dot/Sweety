const pool = require('./db');

const allowedSlots = [
  'before_breakfast',
  'after_breakfast',
  'before_dinner',
  'after_dinner'
];

function validateReading(reading) {
  if (
    !reading ||
    typeof reading !== 'object' ||
    !Number.isInteger(reading.glucose_value) ||
    reading.glucose_value < 40 ||
    reading.glucose_value > 600
  ) {
    return 'Glucose value must be an integer between 40 and 600.';
  }

  if (typeof reading.reading_slot !== 'string' || !allowedSlots.includes(reading.reading_slot)) {
    return 'Reading slot is invalid.';
  }

  if (
    typeof reading.reading_date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(reading.reading_date)
  ) {
    return 'Reading date must be a valid date in YYYY-MM-DD format.';
  }

  const parsedDate = new Date(`${reading.reading_date}T00:00:00.000Z`);
  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== reading.reading_date
  ) {
    return 'Reading date must be a valid date in YYYY-MM-DD format.';
  }

  if (reading.reading_date > new Date().toISOString().slice(0, 10)) {
    return 'Reading date cannot be in the future.';
  }

  return null;
}

function validReadingId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function sendDatabaseError(res, action, error) {
  console.error(`${action} failed (${error.code || error.name || 'unknown error'}).`);
  return res.status(500).json({
    success: false,
    message: `${action} failed.`
  });
}

function isDuplicateError(error) {
  return error.code === '23505';
}

async function createReading(req, res) {
  const validationError = validateReading(req.body);
  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  const { glucose_value, reading_slot, reading_date } = req.body;

  try {
    const duplicate = await pool.query(
      `SELECT id
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2 AND reading_slot = $3`,
      [req.userId, reading_date, reading_slot]
    );

    if (duplicate.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message: 'A reading already exists for this date and slot.'
      });
    }

    const dailyCount = await pool.query(
      `SELECT COUNT(*) AS reading_count
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2`,
      [req.userId, reading_date]
    );

    if (Number(dailyCount.rows[0].reading_count) >= 4) {
      return res.status(400).json({
        success: false,
        message: 'A maximum of four readings is allowed per day.'
      });
    }

    const result = await pool.query(
      `INSERT INTO glucose_readings (user_id, glucose_value, reading_slot, reading_date)
       VALUES ($1, $2, $3, $4)
       RETURNING id, glucose_value, reading_slot, reading_date, created_at, updated_at`,
      [req.userId, glucose_value, reading_slot, reading_date]
    );

    return res.status(201).json({
      success: true,
      message: 'Reading created successfully.',
      reading: result.rows[0]
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        success: false,
        message: 'A reading already exists for this date and slot.'
      });
    }

    return sendDatabaseError(res, 'Creating reading', error);
  }
}

async function getReadings(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, glucose_value, reading_slot, reading_date, created_at, updated_at
       FROM glucose_readings
       WHERE user_id = $1
       ORDER BY reading_date DESC, created_at DESC`,
      [req.userId]
    );

    return res.json({
      success: true,
      readings: result.rows
    });
  } catch (error) {
    return sendDatabaseError(res, 'Getting readings', error);
  }
}

async function getReading(req, res) {
  const id = validReadingId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      success: false,
      message: 'Reading ID must be a positive integer.'
    });
  }

  try {
    const result = await pool.query(
      `SELECT id, glucose_value, reading_slot, reading_date, created_at, updated_at
       FROM glucose_readings
       WHERE id = $1 AND user_id = $2`,
      [id, req.userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Reading not found.'
      });
    }

    return res.json({
      success: true,
      reading: result.rows[0]
    });
  } catch (error) {
    return sendDatabaseError(res, 'Getting reading', error);
  }
}

async function updateReading(req, res) {
  const id = validReadingId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      success: false,
      message: 'Reading ID must be a positive integer.'
    });
  }

  const validationError = validateReading(req.body);
  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  const { glucose_value, reading_slot, reading_date } = req.body;

  try {
    const ownedReading = await pool.query(
      'SELECT id FROM glucose_readings WHERE id = $1 AND user_id = $2',
      [id, req.userId]
    );

    if (ownedReading.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Reading not found.'
      });
    }

    const duplicate = await pool.query(
      `SELECT id
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2 AND reading_slot = $3 AND id <> $4`,
      [req.userId, reading_date, reading_slot, id]
    );

    if (duplicate.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message: 'A reading already exists for this date and slot.'
      });
    }

    const dailyCount = await pool.query(
      `SELECT COUNT(*) AS reading_count
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2 AND id <> $3`,
      [req.userId, reading_date, id]
    );

    if (Number(dailyCount.rows[0].reading_count) >= 4) {
      return res.status(400).json({
        success: false,
        message: 'A maximum of four readings is allowed per day.'
      });
    }

    const result = await pool.query(
      `UPDATE glucose_readings
       SET glucose_value = $1,
           reading_slot = $2,
           reading_date = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND user_id = $5
       RETURNING id, glucose_value, reading_slot, reading_date, created_at, updated_at`,
      [glucose_value, reading_slot, reading_date, id, req.userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Reading not found.'
      });
    }

    return res.json({
      success: true,
      message: 'Reading updated successfully.',
      reading: result.rows[0]
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        success: false,
        message: 'A reading already exists for this date and slot.'
      });
    }

    return sendDatabaseError(res, 'Updating reading', error);
  }
}

async function deleteReading(req, res) {
  const id = validReadingId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      success: false,
      message: 'Reading ID must be a positive integer.'
    });
  }

  try {
    const result = await pool.query(
      'DELETE FROM glucose_readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Reading not found.'
      });
    }

    return res.json({
      success: true,
      message: 'Reading deleted successfully.'
    });
  } catch (error) {
    return sendDatabaseError(res, 'Deleting reading', error);
  }
}

module.exports = {
  createReading,
  getReadings,
  getReading,
  updateReading,
  deleteReading
};
