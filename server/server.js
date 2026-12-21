require('dotenv').config();

const cors = require('cors');
const express = require('express');
const authRoutes = require('./authRoutes');
const glucoseRoutes = require('./glucoseRoutes');
const reportRoutes = require('./reportRoutes');

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/glucose', glucoseRoutes);
app.use('/api/reports', reportRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is healthy'
  });
});

app.listen(port, () => {
  console.log(`Sweety API server is running on port ${port}`);
});
