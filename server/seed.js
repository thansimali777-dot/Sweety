require('dotenv').config();

const bcrypt = require('bcrypt');
const pool = require('./db');

const demoUser = {
  name: 'Sweety Demo',
  email: 'sweety.demo@example.test',
  password: 'SweetyDemo2026!'
};

const sampleReadings = [
  { glucose_value: 105, reading_slot: 'before_breakfast', period: 'current' },
  { glucose_value: 142, reading_slot: 'after_breakfast', period: 'current' },
  { glucose_value: 116, reading_slot: 'before_dinner', period: 'current' },
  { glucose_value: 131, reading_slot: 'after_dinner', period: 'current' },
  { glucose_value: 101, reading_slot: 'before_breakfast', period: 'previous' },
  { glucose_value: 138, reading_slot: 'after_breakfast', period: 'previous' },
  { glucose_value: 112, reading_slot: 'before_dinner', period: 'previous' },
  { glucose_value: 127, reading_slot: 'after_dinner', period: 'previous' }
];

async function seedDatabase() {
  const passwordHash = await bcrypt.hash(demoUser.password, 10);
  const userResult = await pool.query(
    `INSERT INTO users (name, email, password)
     VALUES ($1, $2, $3)
     ON CONFLICT (email)
     DO UPDATE SET name = EXCLUDED.name, password = EXCLUDED.password
     RETURNING id`,
    [demoUser.name, demoUser.email, passwordHash]
  );
  const userId = userResult.rows[0].id;

  const dateResult = await pool.query(
    `SELECT CURRENT_DATE::text AS current_date,
            (date_trunc('month', CURRENT_DATE)::date - 1)::text AS previous_month_date`
  );
  const { current_date, previous_month_date } = dateResult.rows[0];
  let insertedReadings = 0;

  for (const reading of sampleReadings) {
    const readingDate = reading.period === 'current'
      ? current_date
      : previous_month_date;

    const result = await pool.query(
      `INSERT INTO glucose_readings (user_id, glucose_value, reading_slot, reading_date)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, reading_date, reading_slot) DO NOTHING`,
      [userId, reading.glucose_value, reading.reading_slot, readingDate]
    );

    insertedReadings += result.rowCount;
  }

  console.log('Database seed completed successfully.');
  console.log(`Added ${insertedReadings} new sample readings.`);
  console.log(`Demo email: ${demoUser.email}`);
  console.log(`Demo password: ${demoUser.password}`);
}

seedDatabase()
  .catch((error) => {
    console.error('Database seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
