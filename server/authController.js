const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('./db');

const SALT_ROUNDS = 10;

async function register(req, res) {
  const { name, email, password } = req.body || {};

  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    name.trim() === '' ||
    email.trim() === '' ||
    password.length === 0
  ) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and password are required.'
    });
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length > 100 || cleanEmail.length > 255) {
    return res.status(400).json({
      success: false,
      message: 'Name must be 100 characters or fewer and email must be 255 characters or fewer.'
    });
  }

  try {
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = $1',
      [cleanEmail]
    );

    if (existingUser.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email is already registered.'
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [cleanName, cleanEmail, passwordHash]
    );

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      user: result.rows[0]
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Email is already registered.'
      });
    }

    console.error(`Registration failed (${error.code || error.name || 'unknown error'}).`);
    return res.status(500).json({
      success: false,
      message: 'Registration failed.'
    });
  }
}

async function login(req, res) {
  const { email, password } = req.body || {};

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    email.trim() === '' ||
    password.length === 0
  ) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.'
    });
  }

  try {
    const result = await pool.query(
      'SELECT id, name, email, password FROM users WHERE LOWER(email) = $1',
      [email.trim().toLowerCase()]
    );
    const userRecord = result.rows[0];

    if (!userRecord || !(await bcrypt.compare(password, userRecord.password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error('Login failed: JWT_SECRET is not configured.');
      return res.status(500).json({
        success: false,
        message: 'Authentication is not configured.'
      });
    }

    const token = jwt.sign(
      { userId: userRecord.id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email
      }
    });
  } catch (error) {
    console.error(`Login failed (${error.code || error.name || 'unknown error'}).`);
    return res.status(500).json({
      success: false,
      message: 'Login failed.'
    });
  }
}

module.exports = { register, login };
