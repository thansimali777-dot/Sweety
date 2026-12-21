CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL CHECK (name <> ''),
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL CHECK (password <> ''),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE glucose_readings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    glucose_value INTEGER NOT NULL CHECK (glucose_value BETWEEN 40 AND 600),
    reading_slot VARCHAR(30) NOT NULL CHECK (
        reading_slot IN (
            'before_breakfast',
            'after_breakfast',
            'before_dinner',
            'after_dinner'
        )
    ),
    reading_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, reading_date, reading_slot)
);

CREATE INDEX idx_glucose_readings_user_id
    ON glucose_readings (user_id);

CREATE INDEX idx_glucose_readings_reading_date
    ON glucose_readings (reading_date);
